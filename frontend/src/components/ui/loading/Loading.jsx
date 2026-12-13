import { Link, useNavigation } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { useDelayed, useSlow } from "./timing";
import { SkeletonText } from "./Skeleton";
import { SectionError } from "../errors";

export function Spinner({ size = 16 }) {
  return <LoaderCircle className="spinner" size={size} aria-hidden="true" />;
}

// Inside a search box while suggestions or a lookup run.
export function SearchSpinner({ active }) {
  return useDelayed(active) ? (
    <span className="search-spinner" role="status" aria-label="Searching">
      <Spinner />
    </span>
  ) : null;
}

function SlowNote() {
  return useSlow(true) ? (
    <p className="info-text">This is taking longer than usual.</p>
  ) : null;
}

// A skeleton with its announcement.
export function Waiting({ label = "Loading", children = <SkeletonText /> }) {
  return (
    <div className="region" role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      {children}
      <SlowNote />
    </div>
  );
}

// Data already on screen being fetched again: it stays, dimmed and locked.
export function Refreshing({ active, children }) {
  const shown = useDelayed(active);
  return (
    <div
      className={shown ? "region refreshing" : "region"}
      aria-busy={active || undefined}
    >
      {children}
    </div>
  );
}

// One row or card being deleted or changed.
export function RowPending({
  pending,
  as: Tag = "li",
  className = "",
  ...props
}) {
  return (
    <Tag
      className={pending ? `${className} row-pending` : className}
      aria-busy={pending || undefined}
      {...props}
    />
  );
}

// The loading, failed and refreshing states of a section. `state` is what useLoad returns.
export function Loader({ state, skeleton, label, back, children }) {
  const { data, error, loading, refreshing, reload } = state;
  const waiting = useDelayed(loading);
  if (waiting) return <Waiting label={label}>{skeleton}</Waiting>;
  if (loading) return null;
  if (!data)
    return error ? (
      <SectionError error={error} onRetry={reload} back={back} />
    ) : null;
  return (
    <>
      {error && <SectionError error={error} onRetry={reload} back={back} />}
      <Refreshing active={refreshing}>{children(data)}</Refreshing>
    </>
  );
}

// Something that can take a minute. Says so, and offers a way out.
export function LongWait({ message, onCancel, back, children }) {
  return (
    <div className="long-wait" role="status" aria-busy="true">
      <p>
        <Spinner /> {message}
      </p>
      <SlowNote />
      {onCancel && (
        <button type="button" className="link-button" onClick={onCancel}>
          Cancel
        </button>
      )}
      {back && (
        <Link to={back.to} className="link-button">
          {back.label}
        </Link>
      )}
      {children}
    </div>
  );
}

// While a page's code downloads.
export function RouteProgress() {
  const loading = useNavigation().state === "loading";
  return useDelayed(loading) ? (
    <div
      className="route-progress"
      role="progressbar"
      aria-label="Loading page"
    />
  ) : null;
}

export function PageLoading() {
  const shown = useDelayed(true);
  return shown ? (
    <div className="page-loading">
      <Waiting />
    </div>
  ) : null;
}
