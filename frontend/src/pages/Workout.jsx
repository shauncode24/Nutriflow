import { useState } from "react";
import "../styles/Workout.css";
import SelectMuscle from "../components/workout/SelectMuscle";
import Exercise from "../components/workout/Exercise";
import AddedDay from "../components/workout/AddedDay";
import DisplayWorkouts from "../components/workout/DisplayWorkouts";
import Sidebar from "../components/ui/Sidebar";
import { useWorkout } from "../hooks/useWorkout";

function Workout() {
  const {
    workoutList,
    selectedDays,
    workoutName, setWorkoutName,
    selectedMuscles,
    editing,
    workoutPlans,
    fetched,
    error,
    success,
    saving,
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
  const shown = fetched.exercises.filter((ex) => ex.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <>
      <div className="default workout-body">
        <Sidebar />

        <div className="default workout-header">
          <div className="default workout-header-top">
            Workout Plans
            <br />
            <p>Manage and track your personalized workout routines</p>
          </div>
          <div className="default workout-header-bottom">
            <div className="default workout-header-bottom-left">
              My Workout Plans
            </div>
            <div className="default workout-header-bottom-right">
              <button type="button" onClick={editing ? close : openNew}>
                {editing ? "Close Planner" : "Add A New Plan"}
              </button>
            </div>
          </div>
        </div>

        {success && <div className="success-text">{success}</div>}
        {!editing && error && <div className="error-text">{error}</div>}

        {!editing && (
          <div className="default display-workouts-body">
            {!workoutPlans && !error && <p className="page-message">Loading your workouts…</p>}
            {workoutPlans?.length === 0 && (
              <p className="page-message">No workout plans yet. Choose "Add A New Plan" to create one.</p>
            )}
            {workoutPlans?.map((session) => (
              <DisplayWorkouts
                session={session}
                key={session.session_id}
                onView={handleViewWorkout}
                onDelete={handleDeleteWorkout}
                link="/track"
              />
            ))}
          </div>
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
                  onChange={(e) => setWorkoutName(e.target.value)}
                />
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
                {fetched.loading && <div className="info-text">Loading exercises…</div>}
                {fetched.error && <div className="error-text">{fetched.error}</div>}
                {fetched.exercises.length > 0 && (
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
                )}
                {fetched.exercises.length > 0 && shown.length === 0 && (
                  <div className="info-text">No exercise matches that name.</div>
                )}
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

            {error && <div className="error-text">{error}</div>}

            <div className="default footer-div">
              <button
                type="submit"
                className={workoutName && selectedDays.length ? "footer-button has-sets" : "footer-button no-workouts"}
                disabled={saving}
              >
                {saving ? "Saving…" : editing.id ? "Update" : "Add"}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}

export default Workout;
