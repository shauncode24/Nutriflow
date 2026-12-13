// PLAN.md Phase 3 and 4: the whole journey in a real browser.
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
  await page.getByRole("button", { name: "+ Add a New Plan" }).click();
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
      return [...document.querySelectorAll("nav button, nav a, main, form, input, select")]
        .map((element) => element.getBoundingClientRect())
        .filter((box) => box.width && (box.right > width + 1 || box.left < -1)).length;
    });
    expect(overflow).toBe(0);
  };

  const data = { username: `phone${Date.now()}`, pass: "correct-horse-battery" };
  await page.request.post("/api/register", { data });
  await page.request.post("/api/login", { data });
  for (const path of ["/main", "/dietplan", "/workout"]) {
    await page.goto(path);
    await expect(page.getByRole("button", { name: "Sign out" })).toBeInViewport();
    await fits();
  }
  await page.getByRole("button", { name: "Add A New Plan" }).click();
  await fits();
});
