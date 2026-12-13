import "../styles/WorkoutTracker.css";
import SelectedPart from "../components/tracker/SelectedPart";
import { useParams } from "react-router-dom";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import { FormAlert } from "../components/ui/errors";
import { Loader, SkeletonCard } from "../components/ui/loading";
import { useWorkoutTracker } from "../hooks/useWorkoutTracker";

export default function WorkoutTracker() {
  const { session_id } = useParams();

  const {
    workout,
    values,
    session,
    saving,
    dayName,
    dateString,
    exercisesFor,
    goPreviousDate,
    goNextDate,
    change,
    save,
  } = useWorkoutTracker(session_id);
  const muscles = workout?.selectedMuscles[dayName] ?? [];

  return (
    <>
      <div className="default-tracker tracker-body">
        <PageHeader
          title="Workout tracker"
          context={workout?.workoutName}
          actions={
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
          }
        />

        <Loader
          state={session}
          skeleton={<SkeletonCard cards={2} />}
          label="Loading your workout"
          back={{ to: "/workout", label: "Back to your workouts" }}
        >
          {() =>
            muscles.length === 0 && <p className="page-message">Rest day. Nothing is planned for {dayName}.</p>
          }
        </Loader>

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
            <FormAlert error={saving.error} />
            <Button type="submit" className="default-tracker track-button" pending={saving.pending}>
              Save Workout
            </Button>
          </form>
        )}
      </div>
    </>
  );
}
