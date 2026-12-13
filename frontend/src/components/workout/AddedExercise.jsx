export default function AddedExercise({ exercise, onDelete, onUpdate }) {
  const { sets, reps } = exercise;
  // Rep counts are kept while the number of sets is being retyped.
  const rows = Array.from({ length: Math.min(Number(sets) || 0, 50) }, (_, i) => reps[i] ?? 0);

  const changeSets = (value) => {
    const count = value === "" ? "" : Math.max(0, Math.min(50, parseInt(value, 10) || 0));
    onUpdate({ sets: count });
  };

  const changeRep = (index, value) => {
    const next = [...rows, ...reps.slice(rows.length)];
    next[index] = value === "" ? "" : Math.max(0, parseInt(value, 10) || 0);
    onUpdate({ reps: next });
  };

  return (
    <>
      <div className="default exercise-added-div">
        <div className="default exercise-added-title">{exercise.name}</div>
        <div className="default exercise-added-sets">
          <input
            type="number"
            className="sets-input"
            placeholder="Sets"
            aria-label={`Sets for ${exercise.name}`}
            min="0"
            max="50"
            value={sets}
            onChange={(e) => changeSets(e.target.value)}
          />
        </div>
        <div className="default exercise-added-reps">
          {rows.map((rep, idx) => (
            <input
              key={idx}
              type="number"
              className="reps-input"
              placeholder={`Rep ${idx + 1}`}
              aria-label={`Reps in set ${idx + 1} of ${exercise.name}`}
              min="0"
              value={rep}
              onChange={(e) => changeRep(idx, e.target.value)}
            />
          ))}
        </div>
        <button type="button" className="default delete-icon" onClick={onDelete} aria-label={`Remove ${exercise.name}`}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            fill="currentColor"
            className="bi bi-x"
            viewBox="0 0 16 16"
          >
            <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708" />
          </svg>
        </button>
      </div>
    </>
  );
}