import { useId } from "react";
import { FieldError } from "./errors";

function Input(props) {
  const errorId = useId();
  return (
    <div className="input-div">
      <div className="input-label">{props.inputLabel}</div>
      <div className="input-field-div">
        <input
          type={props.type}
          className="input-field"
          placeholder={props.place}
          aria-label={props.inputLabel}
          aria-invalid={props.error ? true : undefined}
          aria-describedby={props.error ? errorId : undefined}
          autoComplete={props.autoComplete}
          onChange={props.functionValue}
        ></input>
      </div>
      <FieldError id={errorId}>{props.error}</FieldError>
    </div>
  );
}

export default Input;
