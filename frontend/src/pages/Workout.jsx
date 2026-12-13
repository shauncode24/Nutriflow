import { useEffect, useState } from "react";
import { Dumbbell, Plus, X } from "lucide-react";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import PageHeader from "../components/ui/PageHeader";
import { ConfirmDialog } from "../components/ui/Dialog";
import { FieldError, FormAlert } from "../components/ui/errors";
import { Loader, SkeletonCard } from "../components/ui/loading";
import { toast } from "../components/ui/toast";
import "../styles/Workout.css";
import SelectMuscle from "../components/workout/SelectMuscle";
import Exercise from "../components/workout/Exercise";
import AddedDay from "../components/workout/AddedDay";
import DisplayWorkouts from "../components/workout/DisplayWorkouts";
import { useWorkout } from "../hooks/useWorkout";

function Workout() {
  const {
    workoutList,
    selectedDays,
    workoutName, setWorkoutName,
    selectedMuscles,
    editing,
    workoutPlans,
    exercises,
    saving,
    opening,
    deleting,
    selectedExerciseDay, setSelectedExerciseDay,
    selectedExerciseMuscle, setSelectedExerciseMuscle,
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
  } = useWorkout();

  const [search, setSearch] = useState("");
  const [doomed, setDoomed] = useState(null);

  useEffect(() => {
    if (opening.error) toast.error(opening.error);
  }, [opening.error]);
  useEffect(() => {
    if (deleting.error) toast.error(deleting.error);
  }, [deleting.error]);

  const remove = async () => {
    await handleDeleteWorkout(doomed.session_id);
    setDoomed(null);
  };

  const nameError = saving.error?.field === "workoutName" ? saving.error.message : "";

  // Only the chosen body part's list is shown.
  const exercisesState = {
    ...exercises,
    data: exercises.data?.muscle === selectedExerciseMuscle ? exercises.data : null,
    loading: Boolean(selectedExerciseMuscle) && !exercises.error && exercises.data?.muscle !== selectedExerciseMuscle,
    refreshing: false,
  };

  return (
    <>
      <div className="default workout-body">
        <PageHeader
          title="Workouts"
          context="Manage and track your personalised workout routines."
          actions={
            <Button variant={editing ? "secondary" : "primary"} onClick={editing ? close : openNew}>
              {editing ? <X size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
              {editing ? "Close Planner" : "Add A New Plan"}
            </Button>
          }
        />

        {!editing && (
          <>
            <Loader state={workoutPlans} skeleton={<SkeletonCard cards={3} />} label="Loading your workouts">
              {(list) =>
                list.length === 0 ? (
                  <EmptyState title="No workout plans yet." icon={Dumbbell}>
                    <Button variant="secondary" onClick={openNew}>
                      Create your first workout
                    </Button>
                  </EmptyState>
                ) : (
                  <div className="default display-workouts-body">
                  {list.map((session) => (
                    <DisplayWorkouts
                      session={session}
                      key={session.session_id}
                      opening={opening.pending === session.session_id}
                      pending={deleting.pending === session.session_id}
                      onView={handleViewWorkout}
                      onDelete={() => setDoomed(session)}
                      link="/track"
                    />
                  ))}
                  </div>
                )
              }
            </Loader>
          </>
        )}

        {editing && (
          <form className="default workout-main" onSubmit={(e) => { e.preventDefault(); handleSave(); }} noValidate>
            <div className="default header-div">
              <div className="default header">Workout Planner</div>
              <div className="default subheading">
                Create your personalized workout plan
              </div>
            </div>

            <div className="default name-div">
              <div className="default name">Workout Name</div>
              <div className="default input-name-div">
                <input
                  type="text"
                  value={workoutName}
                  aria-label="Workout name"
                  maxLength={100}
                  aria-invalid={nameError ? true : undefined}
                  aria-describedby={nameError ? "workout-name-error" : undefined}
                  onChange={(e) => setWorkoutName(e.target.value)}
                />
                <FieldError id="workout-name-error">{nameError}</FieldError>
              </div>
            </div>

            <div className="default days-div">
              <div className="default days-div-title">Select Days</div>
              <div className="default days">
                {[
                  "Monday",
                  "Tuesday",
                  "Wednesday",
                  "Thursday",
                  "Friday",
                  "Saturday",
                  "Sunday",
                ].map((day) => (
                  <button
                    type="button"
                    aria-pressed={selectedDays.includes(day)}
                    key={day}
                    style={{ font: "inherit" }}
                    className={`default day ${selectedDays.includes(day) ? "selected" : ""
                      }`}
                    onClick={() => handleDayToggle(day)}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            {selectedDays.length > 0 && (
              <div className="default muscles-div">
                <div className="default muscles-div-title">
                  Assign Body Parts
                </div>
                <div className="default muscles-body">
                  {selectedDays.map((day) => (
                    <SelectMuscle
                      day={day}
                      key={day}
                      muscle={selectedMuscles[day] || ""}
                      onAddMuscle={handleAddMuscle}
                      onRemoveMuscle={handleRemoveMuscle}
                    />
                  ))}
                </div>
              </div>
            )}

            {Object.values(selectedMuscles).some((arr) => arr.length > 0) && (
              <div className="default exercises-div">
                <div className="default exercises-title">Select Workout</div>
                <div className="default exercises-options-div">
                  <select
                    id="day"
                    name="day"
                    className="exercises-dropdown"
                    value={selectedExerciseDay}
                    onChange={(e) => {
                      setSelectedExerciseDay(e.target.value);
                      setSelectedExerciseMuscle("");
                    }}
                  >
                    <option value="" disabled>
                      Select Day
                    </option>
                    {selectedDays.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>

                  <select
                    id="muscle"
                    name="muscle"
                    className="exercises-dropdown"
                    value={selectedExerciseMuscle}
                    onChange={(e) => setSelectedExerciseMuscle(e.target.value)}
                    disabled={!selectedExerciseDay}
                  >
                    <option value="" disabled>
                      Select an option
                    </option>
                    {(selectedMuscles[selectedExerciseDay] || []).map(
                      (muscle) => (
                        <option key={muscle} value={muscle}>
                          {muscle}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="default exercises-subtitle">
                  {selectedExerciseMuscle} Workouts
                </div>
                <Loader state={exercisesState} skeleton={<SkeletonCard cards={3} />} label="Loading exercises">
                  {({ exercises: list }) => {
                    if (list.length === 0) return <p className="info-text">No exercises found.</p>;
                    const shown = list.filter((ex) => ex.name.toLowerCase().includes(search.trim().toLowerCase()));
                    return (
                      <>
                        <input
                          type="search"
                          className="exercises-search"
                          value={search}
                          placeholder="Search by name"
                          aria-label="Search exercises"
                          onChange={(e) => setSearch(e.target.value)}
                          // Enter would otherwise save the whole plan.
                          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                        />
                        {shown.length === 0 && <div className="info-text">No exercise matches that name.</div>}
                        <div className="default exercises-body">
                          {shown.map((ex) => (
                            <Exercise
                              key={ex.id}
                              exercise={ex.name}
                              desc={ex.description}
                              onAdd={() => handleAddExercise(selectedExerciseDay, ex)}
                            />
                          ))}
                        </div>
                      </>
                    );
                  }}
                </Loader>
              </div>
            )}

            {Object.values(workoutList).some((dayArray) => dayArray.length > 0) && (
              <div className="default output-div">
                <div className="default output-title">Your Workout Plan</div>
                <div className="default output-body">
                  {selectedDays.map((day) => (
                    <AddedDay
                      key={day}
                      day={day}
                      selectedMuscle={selectedMuscles[day] || []}
                      exercises={workoutList[day] || []}
                      onDelete={handleDeleteExercise}
                      onUpdate={handleUpdateExercise}
                    />
                  ))}
                </div>
              </div>
            )}

            {!nameError && <FormAlert error={saving.error} />}

            <div className="default footer-div">
              <Button
                type="submit"
                className={workoutName && selectedDays.length ? "footer-button has-sets" : "footer-button no-workouts"}
                pending={saving.pending}
              >
                {editing.id ? "Update" : "Add"}
              </Button>
            </div>
          </form>
        )}

        {doomed && (
          <ConfirmDialog
            title={`Delete ${doomed.session_name}?`}
            message="The workout is removed from your week. This cannot be undone."
            pending={Boolean(deleting.pending)}
            onConfirm={remove}
            onClose={() => setDoomed(null)}
          />
        )}
      </div>
    </>
  );
}

export default Workout;
