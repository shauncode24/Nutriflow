// PLAN.md Phase 4: saving a plan from the editor.
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import DietPlan from "../src/pages/DietPlan";
import { UserContext } from "../src/hooks/useUser";
import { createPlan, fetchPlans } from "../src/api/mealApi";
import { searchFoods } from "../src/api/foodApi";
import { fetchSavedMeals } from "../src/api/savedMealApi";

vi.mock("../src/api/mealApi");
vi.mock("../src/api/foodApi");
vi.mock("../src/api/savedMealApi");

const DAL = {
  id: 7,
  name: "Toor dal",
  servingUnit: "bowl",
  servingGrams: 150,
  serving: { calories: 180, proteins: 9, carbs: 24, fats: 4.5 },
  per100g: { calories: 120, proteins: 6, carbs: 16, fats: 3 },
};
const DRAFT_KEY = "nutriflow.draft.1";

const open = () => {
  fetchPlans.mockResolvedValue([]);
  searchFoods.mockResolvedValue([DAL]);
  render(
    <MemoryRouter>
      <UserContext.Provider value={{ id: 1, name: "asha" }}>
        <DietPlan />
      </UserContext.Provider>
    </MemoryRouter>
  );
  return userEvent.setup();
};

async function addDal(user) {
  await user.click(screen.getByRole("button", { name: "Add a New Plan" }));
  await user.type(screen.getByRole("textbox", { name: "Plan name" }), "Weekday");
  const [lunch] = screen.getAllByRole("combobox", { name: "Food" }).slice(1);
  await user.type(lunch, "dal");
  await user.click(await screen.findByRole("option", { name: "Toor dal" }));
  await user.click(screen.getAllByRole("button", { name: "Add" })[1]);
}

describe("saving a plan", () => {
  it("sends the whole plan once and closes the editor", async () => {
    createPlan.mockResolvedValue({});
    const user = open();
    await addDal(user);
    await user.click(screen.getByRole("button", { name: "Save Diet Plan" }));

    expect(createPlan).toHaveBeenCalledExactlyOnceWith({
      name: "Weekday",
      items: [{ id: undefined, foodId: 7, mealType: "Lunch", quantity: 1, unit: "bowl" }],
    });
    await waitFor(() => expect(screen.queryByRole("textbox", { name: "Plan name" })).toBeNull());
    expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
    expect(fetchPlans).toHaveBeenCalledTimes(2);
  });

  it("keeps what was typed when saving fails", async () => {
    createPlan.mockRejectedValue({ response: { status: 503, data: { error: "Try later." } } });
    const user = open();
    await addDal(user);
    await user.click(screen.getByRole("button", { name: "Save Diet Plan" }));

    expect(await screen.findByText("Try later.")).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Plan name" }).value).toBe("Weekday");
    expect(JSON.parse(localStorage.getItem(DRAFT_KEY)).items).toHaveLength(1);
  });

  it("adds every food of a saved meal as items that can still be changed", async () => {
    const item = { foodId: 7, name: "Toor dal", quantity: 2, unit: "bowl", food: DAL, calories: 360 };
    fetchSavedMeals.mockResolvedValue([{ id: 3, name: "Usual", items: [item, { ...item, quantity: 1 }] }]);
    createPlan.mockResolvedValue({});
    const user = open();
    await user.click(screen.getByRole("button", { name: "Add a New Plan" }));
    await user.type(screen.getByRole("textbox", { name: "Plan name" }), "From a meal");
    await user.selectOptions(await screen.findByRole("combobox", { name: "Saved meal for Lunch" }), "3");
    await user.click(screen.getAllByRole("button", { name: "Add meal" })[1]);
    expect(screen.getAllByRole("button", { name: "✏️" })).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Save Diet Plan" }));

    const sent = { foodId: 7, mealType: "Lunch", unit: "bowl" };
    expect(createPlan.mock.calls[0][0].items).toEqual([
      { ...sent, quantity: 2 },
      { ...sent, quantity: 1 },
    ]);
  });

  it("does not send a plan with no food", async () => {
    const user = open();
    await user.click(screen.getByRole("button", { name: "Add a New Plan" }));
    await user.type(screen.getByRole("textbox", { name: "Plan name" }), "Empty{Enter}");

    expect(screen.getByText("Add at least one food.")).toBeTruthy();
    expect(createPlan).not.toHaveBeenCalled();
  });
});
