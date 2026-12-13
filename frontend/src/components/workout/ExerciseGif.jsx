import { useState } from "react";
import { gifFile } from "../../utils/exerciseGif";

// Give it key={name}, so one missing file does not hide the next exercise's.
export default function ExerciseGif({ name, fallback = null }) {
  const [missing, setMissing] = useState(false);
  if (missing) return fallback;

  return (
    <img
      className="exercise-gif"
      src={`/exercises/${gifFile(name)}`}
      alt={`How to do ${name}`}
      loading="lazy"
      onError={() => setMissing(true)}
    />
  );
}
