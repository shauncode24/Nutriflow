import { useId } from "react";

export default function Card({
  title,
  actions,
  className = "",
  children,
  ...props
}) {
  const id = useId();
  return (
    <section
      className={`card ${className}`}
      aria-labelledby={title ? id : undefined}
      {...props}
    >
      {title && (
        <div className="card-header">
          <h2 id={id}>{title}</h2>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
