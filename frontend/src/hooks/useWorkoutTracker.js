import { useCallback, useEffect, useState } from "react";
import { fetchWorkoutSession, saveWorkoutLogs } from "../api/workoutApi";
import { errorMessage } from "../api/client";

// The calendar date where the person is. toISOString() would give yesterday before 5:30 am in India.
const localDate = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, "0")).join("-");

const exercisesFor = (workout, muscle) =>
  (workout.workoutListFiltered ?? []).filter((e) => e.target === muscle || e.part === muscle);

export const useWorkoutTracker = (sessionId) => {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const dayName = currentDate.toLocaleDateString("en-US", { weekday: "long" });
  const dateString = localDate(currentDate);

  // workout is null while the chosen date loads.
  const [state, setState] = useState({ workout: null, values: {}, error: "" });
  const [status, setStatus] = useState({ saving: false, error: "", success: "" });

  const load = useCallback(
    (isCurrent = () => true) => {
      setState({ workout: null, values: {}, error: "" });
      setStatus({ saving: false, error: "", success: "" });
      fetchWorkoutSession(sessionId, dayName, dateString)
        .then((workout) => {
          if (!isCurrent()) return;
          const values = {};
          for (const exercise of workout.workoutListFiltered ?? []) {
            values[exercise.id] = {};
            for (const set of exercise.mergedSets) {
              const logged = { weight: set.weight ?? "", reps: set.reps ?? "" };
              values[exercise.id][set.setNumber] = { ...logged, wasLogged: logged.weight !== "" || logged.reps !== "" };
            }
          }
          setState({ workout, values, error: "" });
        })
        .catch((err) => {
          if (isCurrent()) setState({ workout: null, values: {}, error: errorMessage(err, "Could not load this workout.") });
        });
    },
    [sessionId, dayName, dateString]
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
    setStatus({ saving: false, error: "", success: "" });
    setState((s) => ({
      ...s,
      values: {
        ...s.values,
        [exerciseId]: { ...s.values[exerciseId], [setNumber]: { ...s.values[exerciseId][setNumber], [field]: value } },
      },
    }));
  };

  const save = async (e) => {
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
    if (Object.keys(logs).length === 0) {
      return setStatus({ saving: false, error: "Enter a weight or reps first.", success: "" });
    }

    setStatus({ saving: true, error: "", success: "" });
    try {
      await saveWorkoutLogs({ session_id: sessionId, date: dateString, dayName, logs });
      setStatus({ saving: false, error: "", success: "Workout logged." });
    } catch (err) {
      setStatus({ saving: false, error: errorMessage(err, "Could not save. Please try again."), success: "" });
    }
  };

  return {
    workout: state.workout,
    values: state.values,
    loadError: state.error,
    status,
    dayName,
    dateString,
    exercisesFor,
    retry: () => load(),
    goPreviousDate: () => moveDate(-1),
    goNextDate: () => moveDate(1),
    change,
    save,
  };
};
