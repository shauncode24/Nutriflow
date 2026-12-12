export default function SetReps({ setNumber, targetReps, value, onChange }) {
  return (
    <div className="default-tracker tracker-part-body-info">
      <div className="default-tracker number-div">
        <div className="default-tracker number">{setNumber}</div>
      </div>
      <div className="default-tracker set-rep-div">
        <input
          type="number"
          value={value.weight}
          min="0"
          step="any"
          aria-label={`Weight for set ${setNumber}`}
          onChange={(e) => onChange("weight", e.target.value)}
        />
        &nbsp; kg &nbsp; &nbsp; &nbsp;
        <input
          type="number"
          value={value.reps}
          min="0"
          step="1"
          aria-label={`Reps for set ${setNumber}`}
          onChange={(e) => onChange("reps", e.target.value)}
        />
        &nbsp; reps
      </div>
      <div className="default-tracker tick-div">
        <p>Target Reps: {targetReps}</p>
        <div className="default-tracker tick"></div>
      </div>
    </div>
  );
}
