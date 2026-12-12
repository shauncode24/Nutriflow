import "../styles/WorkoutTracker.css";
import SelectedPart from "../components/tracker/SelectedPart";
import { useParams } from "react-router-dom";
import Sidebar from "../components/ui/Sidebar";
import { useWorkoutTracker } from "../hooks/useWorkoutTracker";

export default function WorkoutTracker() {
  const { session_id } = useParams();

  const {
    workout,
    values,
    loadError,
    status,
    dayName,
    dateString,
    exercisesFor,
    retry,
    goPreviousDate,
    goNextDate,
    change,
    save,
  } = useWorkoutTracker(session_id);
  const muscles = workout?.selectedMuscles[dayName] ?? [];

  return (
    <>
      <Sidebar />
      <div className="default-tracker tracker-body">
        <div className="default-tracker tracker-header">
          <div className="default-tracker tracker-header-left">
            Workout Tracker
            <p>{workout?.workoutName}</p>
          </div>
          <div className="default-tracker tracker-header-right">
            <button type="button" aria-label="Previous day" onClick={goPreviousDate} className="default-tracker">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                fill="currentColor"
                className="bi bi-arrow-left"
                viewBox="0 0 16 16"
              >
                <path
                  fillRule="evenodd"
                  d="M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8"
                />
              </svg>
            </button>
            {dateString} ({dayName})
            <button type="button" aria-label="Next day" onClick={goNextDate} className="default-tracker">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                fill="currentColor"
                className="bi bi-arrow-right"
                viewBox="0 0 16 16"
              >
                <path
                  fillRule="evenodd"
                  d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8"
                />
              </svg>
            </button>
          </div>
        </div>

        {loadError && (
          <div className="page-message">
            <p className="error-text">{loadError}</p>
            <button type="button" className="link-button" onClick={retry}>
              Try again
            </button>
          </div>
        )}
        {!workout && !loadError && <p className="page-message">Loading...</p>}
        {workout && muscles.length === 0 && (
          <p className="page-message">Rest day. Nothing is planned for {dayName}.</p>
        )}

        {workout && muscles.length > 0 && (
          <form onSubmit={save} noValidate style={{ display: "contents" }}>
            <div className="default-tracker tracker-main">
              {muscles.map((muscle) => (
                <SelectedPart
                  // A new date gets fresh cards.
                  key={`${dateString}-${muscle}`}
                  part={muscle}
                  exercises={exercisesFor(workout, muscle)}
                  values={values}
                  onChange={change}
                />
              ))}
            </div>
            {status.error && <div className="error-text">{status.error}</div>}
            {status.success && <div className="success-text">{status.success}</div>}
            <button type="submit" className="default-tracker track-button" disabled={status.saving}>
              {status.saving ? "Saving…" : "Save Workout"}
            </button>
          </form>
        )}
      </div>
    </>
  );
}
