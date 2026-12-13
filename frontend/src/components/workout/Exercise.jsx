import { useState } from "react";

export default function Exercise(props) {
  const [broken, setBroken] = useState(false);

  return (
    <div className="default exercise-div">
      <div className="default exercise-img-div">
        {props.img && !broken ? (
          <img src={props.img} height="100px" alt="" onError={() => setBroken(true)} />
        ) : (
          <div className="exercise-placeholder" aria-hidden="true">
            🏋️
          </div>
        )}
      </div>
      <div className="default row-1">
        <div className="default exercise-heading">
          <div className="default exercise-title">{props.exercise}</div>
          <div className="default exercise-button-div">
            <button
              type="button"
              onClick={props.onAdd}
              className="default exercise-button"
              aria-label={`Add ${props.exercise}`}
            >
              Add
            </button>
          </div>
        </div>
        <div className="default exercise-body">{props.desc}</div>
      </div>
    </div>
  );
}
