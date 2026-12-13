import { cloneElement, useId } from "react";
import { FieldError } from "./errors";

// A labelled input with its hint and error. The one child is the input, select or textarea.
export default function Field({
  label,
  error,
  hint,
  className = "",
  children,
}) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error || hint ? noteId : undefined,
      })}
      {hint && !error && (
        <p className="info-text" id={noteId}>
          {hint}
        </p>
      )}
      <FieldError id={noteId}>{error}</FieldError>
    </div>
  );
}
