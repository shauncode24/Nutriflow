// PLAN.md Phase 4: editing a saved workout.
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import Workout from "../src/pages/Workout";
import Toaster from "../src/components/ui/Toaster";
import { UserContext } from "../src/hooks/useUser";
import { fetchWorkoutSession, fetchWorkouts, updateWorkout } from "../src/api/workoutApi";

vi.mock("../src/api/workoutApi");

const exercise = (id, name, reps) => ({ id, name, part: "chest", bodyPart: "chest", target: "pectorals", sets: reps.length, reps });

const openSaved = async () => {
  fetchWorkouts.mockResolvedValue([{ session_id: 3, session_name: "Push" }]);
  fetchWorkoutSession.mockResolvedValue({
    workoutId: 3,
    workoutName: "Push",
    selectedDays: ["Monday"],
    selectedMuscles: { Monday: ["chest"] },
    workoutList: { Monday: [exercise(1, "bench press", [8, 8]), exercise(2, "push-up", [20, 15])] },
  });
  render(
    <MemoryRouter>
      <UserContext.Provider value={{ id: 1, name: "asha" }}>
        <Workout />
        <Toaster />
      </UserContext.Provider>
    </MemoryRouter>
  );
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Edit" }));
  await screen.findByRole("button", { name: "Update" });
  return user;
};

describe("editing a workout", () => {
  it("keeps the other exercise's sets when one is removed, and keeps row IDs", async () => {
    updateWorkout.mockResolvedValue({});
    const user = await openSaved();
    await user.click(screen.getByRole("button", { name: "Remove bench press" }));

    const sets = screen.getByRole("spinbutton", { name: "Sets for push-up" });
    await user.clear(sets);
    await user.type(sets, "3");
    await user.click(screen.getByRole("button", { name: "Update" }));

    const [id, payload] = updateWorkout.mock.calls[0];
    expect(id).toBe(3);
    expect(payload.workoutList.Monday).toMatchObject([{ id: 2, name: "push-up", reps: [20, 15, 0] }]);
    expect(await screen.findByText("Workout updated.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Update" })).toBeNull();
  });

  it("keeps the form when saving fails", async () => {
    updateWorkout.mockRejectedValue({ response: { status: 503, data: { error: "Try later." } } });
    const user = await openSaved();
    await user.type(screen.getByRole("textbox", { name: "Workout name" }), " day");
    await user.click(screen.getByRole("button", { name: "Update" }));

    expect(await screen.findByText("Try later.")).toBeTruthy();
    await waitFor(() => expect(screen.getByRole("button", { name: "Update" }).disabled).toBe(false));
    expect(screen.getByRole("textbox", { name: "Workout name" }).value).toBe("Push day");
  });
});
