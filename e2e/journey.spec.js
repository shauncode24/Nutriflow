// PLAN.md Phases 3 to 5: the whole journey in a real browser.
import { expect, test } from "@playwright/test";

const local = !process.env.E2E_BASE_URL;
const INSIGHTS = {
  insight1: "Good protein at lunch.",
  insight2: "Carbs are high.",
  insight3: "Add vegetables.",
  suggestion1: "Add curd.",
  suggestion2: "Eat fruit.",
  suggestion3: "Drink water.",
  breakfast: "Fine.",
  lunch: "Balanced.",
  dinner: "Light.",
  snacks: "None.",
  nutrientInsights: "Mostly balanced.",
  proteins: "low",
  carbs: "high",
  fats: "medium",
  calories: "medium",
  dietRating: "Yellow",
  processedFoodScore: "Low",
};

// Registers and signs in without the screens, which the first test covers.
async function signIn(page, prefix) {
  const data = { username: `${prefix}${Date.now()}`, pass: "correct-horse-battery" };
  await page.request.post("/api/register", { data });
  await page.request.post("/api/login", { data });
}

const confirmDelete = (page) => page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();

const weekday = (date) => date.toLocaleDateString("en-US", { weekday: "long" });

// Against a deployed app this uses real foods, a real exercise list and real insights.
test("register, plan meals, read insights, plan and log workouts, sign out", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.text().includes("Content Security Policy") && errors.push(message.text()));
  // No key is set locally, so the analysis is stood in for. The rest of the response is real.
  if (local) {
    await page.route("**/api/insights/*", async (route) => {
      const id = route.request().url().split("/").pop();
      const plan = await (await page.request.get(`/api/plans/${id}`)).json();
      await route.fulfill({ json: { plan, insights: INSIGHTS } });
    });
  }

  const username = `journey${Date.now()}`;
  const password = "correct-horse-battery";

  await page.goto("/");
  await page.getByRole("link", { name: "Get Started" }).click();
  await page.getByRole("button", { name: "Sign Up" }).click();
  await page.getByRole("textbox", { name: "USERNAME" }).fill(username);
  await page.getByLabel("PASSWORD", { exact: true }).fill(password);
  await page.getByLabel("CONFIRM PASSWORD").fill(password);
  await page.getByRole("button", { name: "Sign Up" }).click();
  await expect(page.getByText("Account created.")).toBeVisible();
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL(/\/main$/);

  // Create a plan
  await page.getByRole("link", { name: "Diet Plans" }).click();
  await page.getByRole("button", { name: "Add a New Plan" }).click();
  await page.getByRole("textbox", { name: "Plan name" }).fill("My day");
  const lunch = page.getByRole("form", { name: "Lunch" });
  await lunch.getByRole("combobox", { name: "Food" }).fill("dal");
  await lunch.getByRole("listbox").getByRole("option").first().click();
  await lunch.getByRole("button", { name: "Add" }).click();
  await page.getByRole("button", { name: "Save Diet Plan" }).click();
  await expect(page.getByText("My day", { exact: true })).toBeVisible();

  // Edit it
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("textbox", { name: "Plan name" }).fill("My better day");
  await page.getByRole("button", { name: "Save Diet Plan" }).click();
  await expect(page.getByText("My better day")).toBeVisible();

  // View insights, then delete the plan
  await page.getByRole("button", { name: "View Insights" }).click();
  await expect(page.getByText("AI Diet Analysis")).toBeVisible({ timeout: 60000 });
  await page.reload();
  await expect(page.getByText("Recommendations")).toBeVisible({ timeout: 60000 });
  await page.getByRole("link", { name: "Diet Plans" }).click();
  await page.getByRole("button", { name: "Delete My better day" }).click();
  await confirmDelete(page);
  await expect(page.getByText("No meal plans found.")).toBeVisible();

  // Create a workout for yesterday's and today's weekdays
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const days = [weekday(yesterday), weekday(today)];

  await page.getByRole("link", { name: "Workouts" }).click();
  await page.getByRole("button", { name: "Add A New Plan" }).click();
  await page.getByRole("textbox", { name: "Workout name" }).fill("Push");
  for (const day of days) {
    await page.getByRole("button", { name: day, exact: true }).click();
    await page.getByRole("combobox", { name: `Body part for ${day}` }).selectOption("chest");
  }
  let name;
  for (const day of days) {
    await page.locator("#day").selectOption(day);
    await page.locator("#muscle").selectOption("chest");
    const add = page.getByRole("button", { name: /^Add (?!A New)/ }).first();
    name = (await add.getAttribute("aria-label")).slice("Add ".length);
    await add.click();
  }
  for (const sets of await page.getByRole("spinbutton", { name: `Sets for ${name}` }).all()) await sets.fill("1");
  for (const reps of await page.getByRole("spinbutton", { name: /^Reps in set/ }).all()) await reps.fill("8");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("Workout saved.")).toBeVisible();

  // Log two days
  const weight = page.getByRole("spinbutton", { name: "Weight for set 1" });
  const logged = page.getByText("Workout logged.");
  await page.getByRole("link", { name: "Track" }).click();
  await weight.fill("22.5");
  await page.getByRole("button", { name: "Save Workout" }).click();
  await expect(logged).toBeVisible();
  // So the next save's message is told apart from this one.
  await page.getByRole("status").filter({ hasText: "Workout logged." }).getByRole("button", { name: "Dismiss" }).click();
  await page.getByRole("button", { name: "Previous day" }).click();
  await expect(weight).toHaveValue("");
  await weight.fill("20");
  await page.getByRole("button", { name: "Save Workout" }).click();
  await expect(logged).toBeVisible();

  // Edit the workout; the history stays
  await page.getByRole("link", { name: "Workouts" }).click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("textbox", { name: "Workout name" }).fill("Push harder");
  await page.getByRole("button", { name: "Update" }).click();
  await expect(page.getByText("Workout updated.")).toBeVisible();
  await page.getByRole("link", { name: "Track" }).click();
  await expect(weight).toHaveValue("22.5");
  await page.getByRole("button", { name: "Previous day" }).click();
  await expect(weight).toHaveValue("20");

  // Sign out
  await page.getByRole("button", { name: username }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/dietplan");
  await expect(page).toHaveURL(/\/login$/);
  expect(errors).toEqual([]);
});

test("the pages fit a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const fits = async () => {
    const overflow = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      return [...document.querySelectorAll("nav button, nav a, main, form, input, select, dialog")]
        .map((element) => element.getBoundingClientRect())
        .filter((box) => box.width && (box.right > width + 1 || box.left < -1)).length;
    });
    expect(overflow).toBe(0);
  };

  await signIn(page, "phone");
  // Something long on every new page, so there is more than an empty form to fit.
  const name = "Grandmothers extraordinarily-long-named festival sweet";
  const food = { name, basis: "serving", calories: 200, proteins: 4, carbs: 30, fats: 7, servingUnit: "piece" };
  const { id } = await (await page.request.post("/api/foods/custom", { data: food })).json();
  const item = { foodId: id, quantity: 1, unit: "piece" };
  await page.request.post("/api/saved-meals", { data: { name, items: [item] } });
  const profile = { sex: "female", age: 30, heightCm: 160, weightKg: 60, activity: "light", goal: "maintain" };
  await page.request.put("/api/profile", { data: profile });
  const today = new Date().toLocaleDateString("en-CA");
  await page.request.post("/api/diary", { data: { date: today, items: [{ ...item, mealType: "Snack" }] } });
  await page.request.post("/api/weights", { data: { date: today, weightKg: 60 } });

  const ready = {
    "/main": "link",
    "/dietplan": "button",
    "/workout": "button",
    "/diary": "Eaten",
    "/progress": "Personal records",
    "/kitchen": "My katori",
    "/profile": "Your daily targets",
  };
  for (const [path, heading] of Object.entries(ready)) {
    await page.goto(path);
    await expect(page.getByRole("button", { name: "More" })).toBeInViewport();
    if (path === "/kitchen") await expect(page.getByText(name).first()).toBeVisible();
    if (!["link", "button"].includes(heading)) await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await fits();
  }
  await page.goto("/workout");
  await page.getByRole("button", { name: "Add A New Plan" }).click();
  await fits();
  await page.getByRole("button", { name: "More" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeInViewport();
  await fits();
});

test("custom food, saved meal, targets, diary, progress and suggestions", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await signIn(page, "daily");

  // Targets
  await page.goto("/profile");
  const profile = page.getByRole("form", { name: "Profile" });
  await profile.getByLabel("Sex").selectOption("female");
  await profile.getByLabel("Activity").selectOption("light");
  await profile.getByLabel("Goal").selectOption("maintain");
  await profile.getByLabel("Age (years)").fill("30");
  await profile.getByLabel("Height (cm)").fill("160");
  await profile.getByLabel("Weight (kg)").fill("60");
  await profile.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("heading", { name: "Your daily targets" })).toBeVisible();

  // A food of one's own, a saved meal holding it, and a bowl size
  await page.getByRole("link", { name: "Kitchen" }).click();
  const details = page.getByRole("form", { name: "Food details" });
  await details.getByLabel("Food name").fill("Zed laddoo");
  await details.getByLabel("Serving name").fill("laddoo");
  await details.getByLabel("Calories (kcal)").fill("180");
  await details.getByLabel("Protein (g)").fill("4");
  await details.getByLabel("Carbs (g)").fill("22");
  await details.getByLabel("Fat (g)").fill("8");
  await details.getByRole("button", { name: "Save food" }).click();
  await expect(page.getByText("Food saved.")).toBeVisible();

  await page.getByLabel("Meal name").fill("Sweet treat");
  const mealFood = page.getByRole("form", { name: "Food for the saved meal" });
  await mealFood.getByRole("combobox", { name: "Food" }).fill("zed laddoo");
  await mealFood.getByRole("option", { name: /Zed laddoo/ }).click();
  await mealFood.getByRole("button", { name: "Add" }).click();
  await page.getByRole("button", { name: "Save meal" }).click();
  await expect(page.getByText("Meal saved.")).toBeVisible();

  await page.getByLabel("One bowl (g)").fill("200");
  await page.getByRole("button", { name: "Save sizes" }).click();
  await expect(page.getByText("Sizes saved.")).toBeVisible();

  // The saved meal goes into a plan in one step
  await page.getByRole("link", { name: "Diet Plans" }).click();
  await page.getByRole("button", { name: "Add a New Plan" }).click();
  await page.getByRole("textbox", { name: "Plan name" }).fill("Treat day");
  const picker = page.getByRole("combobox", { name: "Saved meal for Lunch" });
  await picker.selectOption({ label: "Sweet treat" });
  await picker.locator("..").getByRole("button", { name: "Add meal" }).click();
  await page.getByRole("button", { name: "Save Diet Plan" }).click();
  await expect(page.getByText("Treat day", { exact: true })).toBeVisible();

  // Diary: a food by keyboard alone, the saved meal and the plan
  await page.getByRole("link", { name: "Diary" }).click();
  const add = page.getByRole("form", { name: "Add food" });
  const search = add.getByRole("combobox", { name: "Food" });
  await search.fill("dal");
  await expect(add.getByRole("option").first()).toBeVisible();
  await search.press("ArrowDown");
  await search.press("Enter");
  await search.press("Enter");
  const change = page.getByRole("button", { name: /^Change / });
  await expect(change).toHaveCount(1);
  await page.getByRole("combobox", { name: "Saved meal", exact: true }).selectOption({ label: "Sweet treat" });
  await page.getByRole("button", { name: "Add meal" }).click();
  await expect(change).toHaveCount(2);
  await page.getByRole("combobox", { name: "Plan to copy" }).selectOption({ label: "Treat day" });
  await page.getByRole("button", { name: "Copy plan" }).click();
  await expect(change).toHaveCount(3);
  await expect(page.getByRole("progressbar", { name: "Calories" })).toBeVisible();

  await change.first().click();
  const edit = page.getByRole("form", { name: /^Change / });
  await edit.getByLabel("Quantity").fill("2");
  await edit.getByRole("button", { name: "Update" }).click();
  await expect(edit).toHaveCount(0);
  await page.getByRole("button", { name: "Delete Zed laddoo" }).first().click();
  await expect(change).toHaveCount(2);

  // Complete my plate
  await page.getByLabel("Fill up on").selectOption("iron");
  const suggestions = page.getByRole("list", { name: "Suggested dishes" });
  await suggestions.getByRole("button").first().click();
  await expect(change).toHaveCount(3);

  // Progress
  await page.getByRole("link", { name: "Progress" }).click();
  await page.getByRole("form", { name: "Log weight" }).getByLabel("Weight (kg)").fill("61.5");
  await page.getByRole("button", { name: "Save weight" }).click();
  await expect(page.getByText("Weight saved.")).toBeVisible();
  await expect(page.getByRole("figure", { name: "Weight" }).locator("svg").first()).toBeVisible();
  await expect(page.getByRole("figure", { name: "Calories eaten" }).locator("svg").first()).toBeVisible();

  // Deleting the food leaves the diary's own record of it
  await page.getByRole("link", { name: "Kitchen" }).click();
  await page.getByRole("button", { name: "Delete Zed laddoo" }).click();
  await confirmDelete(page);
  await expect(page.getByText("Food deleted.")).toBeVisible();
  await page.getByRole("link", { name: "Diary" }).click();
  await expect(page.getByText(/Zed laddoo \(/).first()).toBeVisible();
  expect(errors).toEqual([]);
});
