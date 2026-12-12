import AddedExercise from "./AddedExercise";
import { inMuscle } from "../../hooks/useWorkout";

export default function AddedDay(props) {
  return (
    <div className="default added-day-div">
      <div className="default added-day-div-title">{props.day}</div>
      <div className="default added-day-div-content">
        {props.selectedMuscle.map((muscle) => (
          <div className="default specific-div" key={muscle}>
            <p>{muscle}</p>
            {props.exercises
              .filter((exercise) => inMuscle(exercise, muscle))
              .map((exercise) => (
                <AddedExercise
                  key={exercise.key}
                  exercise={exercise}
                  onDelete={() => props.onDelete(props.day, exercise.key)}
                  onUpdate={(data) => props.onUpdate(props.day, exercise.key, data)}
                />
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}
