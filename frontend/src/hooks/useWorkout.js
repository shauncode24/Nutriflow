import { useCallback, useState } from "react";
import {
  fetchExercises,
  fetchWorkouts,
  fetchWorkoutSession,
  saveWorkout,
  updateWorkout,
  deleteWorkout,
} from "../api/workoutApi";
import { toast } from "../components/ui/toast";
import { invalid } from "../utils/errors";
import { useAction } from "./useAction";
import { useLoad } from "./useLoad";

const TARGET_TO_API_MUSCLE = {
  biceps: "upper arms",
  triceps: "upper arms",
  forearms: "lower arms",
  abs: "waist",
  chest: "chest",
  back: "back",
  shoulders: "shoulders",
  legs: "legs",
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
  const workoutPlans = useLoad(fetchWorkouts, "Couldn't load your workouts");
  const [selectedExerciseDay, setSelectedExerciseDay] = useState("");
  const [selectedExerciseMuscle, setSelectedExerciseMuscle] = useState("");
  const saving = useAction();
  const opening = useAction();
  const deleting = useAction();

  const change = (update) => {
    saving.reset();
    setPlan(update);
  };

  // The muscle travels with its list, so one body part's exercises never show under another.
  const loadExercises = useCallback(async () => {
    const muscle = selectedExerciseMuscle;
    if (!muscle) return null;
    const data = await fetchExercises(TARGET_TO_API_MUSCLE[muscle]);
    // "upper arms" holds both.
    const exercises = ["biceps", "triceps"].includes(muscle) ? data.filter((e) => e.target === muscle) : data;
    return { muscle, exercises };
  }, [selectedExerciseMuscle]);
  const exercises = useLoad(loadExercises, "Couldn't load exercises");

  const reset = () => {
    setPlan(EMPTY_PLAN);
    setSelectedExerciseDay("");
    setSelectedExerciseMuscle("");
    saving.reset();
  };

  const openNew = () => {
    reset();
    setEditing({ id: null });
  };

  const close = () => {
    reset();
    setEditing(null);
  };

  const handleViewWorkout = (sessionId) =>
    opening.run(
      async () => {
        const data = await fetchWorkoutSession(sessionId);
        reset();
        setPlan({
          workoutName: data.workoutName,
          selectedDays: data.selectedDays,
          selectedMuscles: data.selectedMuscles,
          workoutList: mapDays(data.workoutList, (items) => items.map(withKey)),
        });
        setEditing({ id: data.workoutId });
      },
      { key: sessionId, context: "Couldn't open that workout" }
    );

  const handleSave = () => {
    if (!plan.workoutName.trim()) return saving.fail(invalid("Enter a workout name.", "workoutName"));
    if (plan.selectedDays.length === 0) return saving.fail(invalid("Select at least one day."));
    const payload = {
      ...plan,
      workoutList: mapDays(plan.workoutList, (items) =>
        items.map((e) => ({ ...e, reps: Array.from({ length: Number(e.sets) || 0 }, (_, i) => e.reps[i] ?? 0) }))
      ),
    };
    // If it fails the form is left as it was, so nothing needs typing again.
    return saving.run(
      async () => {
        if (editing.id) await updateWorkout(editing.id, payload);
        else await saveWorkout(payload);
        close();
        toast.success(editing.id ? "Workout updated." : "Workout saved.");
        await workoutPlans.reload();
      },
      { context: "Couldn't save the workout" }
    );
  };

  const handleDeleteWorkout = (sessionId) =>
    deleting.run(
      async () => {
        await deleteWorkout(sessionId);
        if (editing?.id === sessionId) close();
        toast.success("Workout deleted.");
        await workoutPlans.reload();
      },
      { key: sessionId, context: "Couldn't delete the workout" }
    );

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
    exercises,
    saving,
    opening,
    deleting,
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
