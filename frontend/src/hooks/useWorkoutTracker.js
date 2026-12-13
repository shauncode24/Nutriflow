import { useCallback, useEffect, useState } from "react";
import { fetchWorkoutSession, saveWorkoutLogs } from "../api/workoutApi";
import { toast } from "../components/ui/toast";
import { invalid, toAppError } from "../utils/errors";
import { useAction } from "./useAction";
import { useUser } from "./useUser";

// The calendar date where the person is. toISOString() would give yesterday before 5:30 am in India.
const localDate = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, "0")).join("-");

const exercisesFor = (workout, muscle) =>
  (workout.workoutListFiltered ?? []).filter((e) => e.target === muscle || e.part === muscle);

// Typed figures are kept until saved, so an ended session does not lose them.
const readDraft = (key) => {
  try {
    return JSON.parse(sessionStorage.getItem(key)) ?? {};
  } catch {
    return {};
  }
};

export const useWorkoutTracker = (sessionId) => {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const dayName = currentDate.toLocaleDateString("en-US", { weekday: "long" });
  const dateString = localDate(currentDate);

  const { id: userId } = useUser();
  const draftKey = `nutriflow.tracker.${userId}.${sessionId}.${dateString}`;

  // workout is null while the chosen date loads.
  const [state, setState] = useState({ workout: null, values: {}, error: null });
  const saving = useAction();
  const { reset } = saving;

  const load = useCallback(
    (isCurrent = () => true) => {
      setState({ workout: null, values: {}, error: null });
      reset();
      const draft = readDraft(draftKey);
      fetchWorkoutSession(sessionId, dayName, dateString)
        .then((workout) => {
          if (!isCurrent()) return;
          const values = {};
          for (const exercise of workout.workoutListFiltered ?? []) {
            values[exercise.id] = {};
            for (const set of exercise.mergedSets) {
              const logged = { weight: set.weight ?? "", reps: set.reps ?? "" };
              values[exercise.id][set.setNumber] = {
                ...logged,
                wasLogged: logged.weight !== "" || logged.reps !== "",
                ...draft[exercise.id]?.[set.setNumber],
              };
            }
          }
          setState({ workout, values, error: null });
        })
        .catch((err) => {
          if (isCurrent()) setState({ workout: null, values: {}, error: toAppError(err, "Couldn't load this workout") });
        });
    },
    [sessionId, dayName, dateString, draftKey, reset]
  );

  useEffect(() => {
    // Ignores a slow answer for a date that has since been left.
    let current = true;
    load(() => current);
    return () => {
      current = false;
    };
  }, [load]);

  const moveDate = (days) =>
    setCurrentDate((previous) => {
      const next = new Date(previous);
      next.setDate(previous.getDate() + days);
      return next;
    });

  const change = (exerciseId, setNumber, field, value) => {
    saving.reset();
    const draft = readDraft(draftKey);
    draft[exerciseId] = {
      ...draft[exerciseId],
      [setNumber]: { ...draft[exerciseId]?.[setNumber], [field]: value },
    };
    sessionStorage.setItem(draftKey, JSON.stringify(draft));
    setState((s) => ({
      ...s,
      values: {
        ...s.values,
        [exerciseId]: { ...s.values[exerciseId], [setNumber]: { ...s.values[exerciseId][setNumber], [field]: value } },
      },
    }));
  };

  const save = (e) => {
    e.preventDefault();
    const logs = {};
    for (const muscle of state.workout.selectedMuscles[dayName] ?? []) {
      for (const exercise of exercisesFor(state.workout, muscle)) {
        for (const [setNumber, set] of Object.entries(state.values[exercise.id])) {
          // Empty sets are skipped unless a saved figure is being cleared.
          if (set.weight === "" && set.reps === "" && !set.wasLogged) continue;
          logs[muscle] ??= {};
          logs[muscle][exercise.id] ??= {};
          logs[muscle][exercise.id][setNumber] = { weight: set.weight, reps: set.reps };
        }
      }
    }
    if (Object.keys(logs).length === 0) return saving.fail(invalid("Enter a weight or reps first."));

    return saving.run(
      async () => {
        await saveWorkoutLogs({ session_id: sessionId, date: dateString, dayName, logs });
        sessionStorage.removeItem(draftKey);
        toast.success("Workout logged.");
      },
      { context: "Couldn't save your workout" }
    );
  };

  return {
    workout: state.workout,
    values: state.values,
    // The shape <Loader> expects.
    session: {
      data: state.workout,
      error: state.error,
      loading: !state.workout && !state.error,
      refreshing: false,
      reload: () => load(),
    },
    saving,
    dayName,
    dateString,
    exercisesFor,
    goPreviousDate: () => moveDate(-1),
    goNextDate: () => moveDate(1),
    change,
    save,
  };
};
