import { Component, useEffect, useState } from "react";
import { Link, useRouteError } from "react-router-dom";
import { CircleAlert, WifiOff } from "lucide-react";
import { appError } from "../../../utils/errors";

// One look for every failure: icon, short title, one sentence, optional action.
export function Alert({ error, children }) {
  return (
    <div className="alert" role="alert">
      <CircleAlert size={20} aria-hidden="true" />
      <div>
        <strong>{error.title}</strong>
        <p>{error.message}</p>
        {children && <div className="alert-actions">{children}</div>}
      </div>
    </div>
  );
}

// Under an input, which points to it with aria-describedby.
export function FieldError({ id, children }) {
  return children ? (
    <p className="field-error" id={id} role="alert">
      <CircleAlert size={14} aria-hidden="true" />
      <span>{children}</span>
    </p>
  ) : null;
}

// Above a form's submit button.
export function FormAlert({ error }) {
  return error ? <Alert error={error} /> : null;
}

// In place of a card's content. `back` is offered when the thing itself is gone.
export function SectionError({ error, onRetry, back }) {
  return (
    <Alert error={error}>
      {onRetry && error.kind !== "not_found" && (
        <button type="button" className="link-button" onClick={onRetry}>
          Try again
        </button>
      )}
      {back && (
        <Link to={back.to} className="link-button">
          {back.label}
        </Link>
      )}
    </Alert>
  );
}

export function PageError({
  error = appError("server"),
  onRetry,
  back = { to: "/main", label: "Back to Today" },
}) {
  return (
    <div className="page-loading">
      <SectionError error={error} onRetry={onRetry} back={back} />
    </div>
  );
}

const reload = () => window.location.reload();

// A page that crashed, or could not be downloaded (for example just after a new deploy).
export function RouteError() {
  const error = useRouteError();
  useEffect(() => console.error(error), [error]);
  return (
    <PageError
      error={appError("server", { message: "This page hit a problem." })}
      onRetry={reload}
    />
  );
}

// Keeps one crashing part, such as a chart, from blanking the page.
export class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const error = appError("server", {
      message: "This part couldn't be shown.",
    });
    return (
      <SectionError
        error={error}
        onRetry={() => this.setState({ failed: false })}
      />
    );
  }
}

export function OfflineBanner() {
  const [offline, setOffline] = useState(() => navigator.onLine === false);
  useEffect(() => {
    const update = () => setOffline(navigator.onLine === false);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return offline ? (
    <div className="offline-banner" role="status">
      <WifiOff size={16} aria-hidden="true" /> You&apos;re offline. Check your
      connection.
    </div>
  ) : null;
}
