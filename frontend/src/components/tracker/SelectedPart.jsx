import SelectedExercise from "./SelectedExercise";

export default function SelectedPart({ part, exercises, values, onChange }) {
  return (
    <div className="default-tracker tracker-part">
      <div className="default-tracker tracker-part-header">{part}</div>
      {exercises.map((exercise) => (
        <SelectedExercise key={exercise.id} exercise={exercise} values={values[exercise.id]} onChange={onChange} />
      ))}
    </div>
  );
}
