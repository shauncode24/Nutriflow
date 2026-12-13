import { forwardRef } from "react";
import { Spinner } from "./loading";

// variant: primary, secondary, ghost or danger. While pending it keeps its width and cannot be pressed.
const Button = forwardRef(function Button(
  {
    variant = "primary",
    pending = false,
    pendingLabel = "Saving",
    type = "button",
    className = "",
    disabled,
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`btn btn-${variant}${pending ? " btn-pending" : ""} ${className}`}
      disabled={disabled || pending}
      {...props}
    >
      <span className="btn-label">{children}</span>
      {pending && (
        <span className="btn-busy">
          <Spinner /> {pendingLabel}
        </span>
      )}
    </button>
  );
});

export default Button;

// `label` is what it is called; the icon alone says nothing to a screen reader.
export function IconButton({
  label,
  icon: Icon,
  pending = false,
  className = "",
  disabled,
  ...props
}) {
  return (
    <button
      type="button"
      className={`icon-btn ${className}`}
      aria-label={label}
      title={label}
      disabled={disabled || pending}
      {...props}
    >
      {pending ? <Spinner size={18} /> : <Icon size={18} aria-hidden="true" />}
    </button>
  );
}
