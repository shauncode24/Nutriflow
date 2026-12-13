import SetReps from "./SetsReps";
import ExerciseGif from "../workout/ExerciseGif";
import { useState } from "react";

export default function SelectedExercise({ exercise, values, onChange }) {
  const instructions = exercise.instructions ?? [];
  const [info, setInfo] = useState(false);

  return (
    <div className="default-tracker tracker-part-body">
      <div className="default-tracker tracker-part-body-exercise">
        <div className="default-tracker tracker-part-body-exercise-left">
          <span>{exercise.name}</span>
          <p>{exercise.description}</p>
        </div>
        <div className="default-tracker tracker-part-body-exercise-right">
          <button type="button" className="default-tracker icon" onClick={() => setInfo(!info)} aria-label="How to perform">
            i
          </button>
        </div>
      </div>

      {info && (
        <div className="default-tracker steps">
          <span className="title">How to Perform:</span>
          <ExerciseGif key={exercise.name} name={exercise.name} />
          {instructions.length === 0 && <p className="default-tracker">No instructions for this exercise.</p>}
          {instructions.map((step, i) => (
            <p key={i} className="default-tracker">
              <span className="default-tracker counter">{i + 1}</span> {step}
            </p>
          ))}
        </div>
      )}

      <div className="default-tracker tracker-main-div">
        {exercise.mergedSets.length === 0 && <p className="info-text">No sets planned.</p>}
        {exercise.mergedSets.map((set) => (
          <SetReps
            key={set.setNumber}
            setNumber={set.setNumber}
            targetReps={set.targetReps}
            value={values[set.setNumber]}
            onChange={(field, value) => onChange(exercise.id, set.setNumber, field, value)}
          />
        ))}
      </div>
    </div>
  );
}
