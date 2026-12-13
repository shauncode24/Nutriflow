import { useState, useEffect } from "react";
import {
  fetchExercises,
  fetchWorkouts,
  fetchWorkoutSession,
  saveWorkout,
  updateWorkout,
  deleteWorkout,
} from "../api/workoutApi";
import { errorMessage } from "../api/client";

const TARGET_TO_API_MUSCLE = {
  biceps: "upper arms",
  triceps: "upper arms",
  forearms: "lower arms",
  abs: "waist",
  chest: "chest",
  back: "back",
  shoulders: "shoulders",
  "upper legs": "upper legs",
  "lower legs": "lower legs",
  cardio: "cardio",
  neck: "neck",
};

// Exercises keep the same key while their neighbours are added and removed.
let nextKey = 0;
const withKey = (exercise) => ({ ...exercise, key: ++nextKey });

export const inMuscle = (exercise, muscle) =>
  exercise.target === muscle || exercise.bodyPart === muscle || exercise.part === muscle;

const mapDays = (list, change) => Object.fromEntries(Object.entries(list).map(([day, items]) => [day, change(items)]));

const EMPTY_PLAN = { workoutName: "", selectedDays: [], selectedMuscles: {}, workoutList: {} };

export const useWorkout = () => {
  const [plan, setPlan] = useState(EMPTY_PLAN);
  // null: planner closed. { id: null }: new plan. { id }: editing a saved one.
  const [editing, setEditing] = useState(null);
  // null until the first load finishes.
  const [workoutPlans, setWorkoutPlans] = useState(null);
  const [fetched, setFetched] = useState({ exercises: [], loading: false, error: "" });
  const [selectedExerciseDay, setSelectedExerciseDay] = useState("");
  const [selectedExerciseMuscle, setSelectedExerciseMuscle] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const change = (update) => {
    setError("");
    setPlan(update);
  };

  const loadWorkouts = async () => {
    try {
      setWorkoutPlans(await fetchWorkouts());
    } catch (err) {
      setError(errorMessage(err, "Could not load your workouts."));
    }
  };

  useEffect(() => {
    loadWorkouts();
  }, []);

  useEffect(() => {
    let ignore = false;
    setFetched({ exercises: [], loading: Boolean(selectedExerciseMuscle), error: "" });
    if (selectedExerciseMuscle) {
      fetchExercises(TARGET_TO_API_MUSCLE[selectedExerciseMuscle])
        .then((data) => {
          if (ignore) return;
          // ExerciseDB has one "upper arms" list for both.
          const exercises = ["biceps", "triceps"].includes(selectedExerciseMuscle)
            ? data.filter((exercise) => exercise.target === selectedExerciseMuscle)
            : data;
          setFetched({ exercises, loading: false, error: exercises.length ? "" : "No exercises found." });
        })
        .catch((err) => {
          if (!ignore) setFetched({ exercises: [], loading: false, error: errorMessage(err) });
        });
    }
    return () => {
      ignore = true;
    };
  }, [selectedExerciseMuscle]);

  const reset = () => {
    setPlan(EMPTY_PLAN);
    setSelectedExerciseDay("");
    setSelectedExerciseMuscle("");
    setError("");
  };

  const openNew = () => {
    reset();
    setSuccess("");
    setEditing({ id: null });
  };

  const close = () => {
    reset();
    setEditing(null);
  };

  const handleViewWorkout = async (sessionId) => {
    reset();
    setSuccess("");
    try {
      const data = await fetchWorkoutSession(sessionId);
      setPlan({
        workoutName: data.workoutName,
        selectedDays: data.selectedDays,
        selectedMuscles: data.selectedMuscles,
        workoutList: mapDays(data.workoutList, (items) => items.map(withKey)),
      });
      setEditing({ id: data.workoutId });
    } catch (err) {
      setError(errorMessage(err, "Could not open that workout."));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    const payload = {
      ...plan,
      workoutList: mapDays(plan.workoutList, (items) =>
        items.map((e) => ({ ...e, reps: Array.from({ length: Number(e.sets) || 0 }, (_, i) => e.reps[i] ?? 0) }))
      ),
    };
    try {
      if (editing.id) await updateWorkout(editing.id, payload);
      else await saveWorkout(payload);
      close();
      setSuccess(editing.id ? "Workout updated." : "Workout saved.");
      await loadWorkouts();
    } catch (err) {
      // The form is left as it was, so nothing needs typing again.
      setError(errorMessage(err, "Could not save the workout. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteWorkout = async (sessionId) => {
    setSuccess("");
    try {
      await deleteWorkout(sessionId);
      if (editing?.id === sessionId) close();
      await loadWorkouts();
    } catch (err) {
      setError(errorMessage(err, "Could not delete the workout."));
    }
  };

  const handleDayToggle = (day) => {
    if (selectedExerciseDay === day) {
      setSelectedExerciseDay("");
      setSelectedExerciseMuscle("");
    }
    change((p) => {
      if (!p.selectedDays.includes(day)) return { ...p, selectedDays: [...p.selectedDays, day] };
      const { [day]: _muscles, ...selectedMuscles } = p.selectedMuscles;
      const { [day]: _exercises, ...workoutList } = p.workoutList;
      return { ...p, selectedDays: p.selectedDays.filter((d) => d !== day), selectedMuscles, workoutList };
    });
  };

  const handleAddMuscle = (day, muscle) =>
    change((p) => {
      const existing = p.selectedMuscles[day] ?? [];
      if (!muscle || existing.includes(muscle)) return p;
      return { ...p, selectedMuscles: { ...p.selectedMuscles, [day]: [...existing, muscle] } };
    });

  const handleRemoveMuscle = (day, muscle) => {
    if (selectedExerciseDay === day && selectedExerciseMuscle === muscle) setSelectedExerciseMuscle("");
    change((p) => {
      const muscles = (p.selectedMuscles[day] ?? []).filter((m) => m !== muscle);
      // Exercises for a removed body part go with it.
      const exercises = (p.workoutList[day] ?? []).filter((e) => muscles.some((m) => inMuscle(e, m)));
      return {
        ...p,
        selectedMuscles: { ...p.selectedMuscles, [day]: muscles },
        workoutList: { ...p.workoutList, [day]: exercises },
      };
    });
  };

  const setDayExercises = (day, update) =>
    change((p) => ({ ...p, workoutList: { ...p.workoutList, [day]: update(p.workoutList[day] ?? []) } }));

  const handleAddExercise = (day, exercise) =>
    setDayExercises(day, (items) =>
      items.some((e) => e.name === exercise.name)
        ? items
        : [...items, withKey({ ...exercise, part: exercise.bodyPart, sets: 0, reps: [] })]
    );

  const handleUpdateExercise = (day, key, update) =>
    setDayExercises(day, (items) => items.map((e) => (e.key === key ? { ...e, ...update } : e)));

  const handleDeleteExercise = (day, key) => setDayExercises(day, (items) => items.filter((e) => e.key !== key));

  return {
    ...plan,
    setWorkoutName: (workoutName) => change((p) => ({ ...p, workoutName })),
    editing,
    workoutPlans,
    fetched,
    error,
    success,
    saving,
    selectedExerciseDay,
    setSelectedExerciseDay,
    selectedExerciseMuscle,
    setSelectedExerciseMuscle,
    openNew,
    close,
    handleViewWorkout,
    handleSave,
    handleDeleteWorkout,
    handleDayToggle,
    handleAddMuscle,
    handleRemoveMuscle,
    handleAddExercise,
    handleUpdateExercise,
    handleDeleteExercise,
  };
};
