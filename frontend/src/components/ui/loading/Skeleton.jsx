// Stand-ins with the size and shape of what replaces them.
const Bar = ({ className = "" }) => (
  <span className={`skeleton ${className}`} />
);
const many = (count, render) =>
  Array.from({ length: count }, (_, i) => render(i));

export function Skeleton({ className }) {
  return (
    <div aria-hidden="true">
      <Bar className={className} />
    </div>
  );
}

export function SkeletonText({ lines = 3 }) {
  return (
    <div className="skeleton-group" aria-hidden="true">
      {many(lines, (i) => (
        <Bar key={i} className={i === lines - 1 ? "skeleton-short" : ""} />
      ))}
    </div>
  );
}

export function SkeletonRow({ rows = 3 }) {
  return (
    <div className="skeleton-group" aria-hidden="true">
      {many(rows, (i) => (
        <Bar key={i} className="skeleton-row" />
      ))}
    </div>
  );
}

export function SkeletonCard({ cards = 1 }) {
  return (
    <div className="skeleton-cards" aria-hidden="true">
      {many(cards, (i) => (
        <Bar key={i} className="skeleton-card" />
      ))}
    </div>
  );
}

export const SkeletonChart = () => <Skeleton className="skeleton-chart" />;

export function SkeletonFigure({ figures = 4 }) {
  return (
    <div className="tiles" aria-hidden="true">
      {many(figures, (i) => (
        <Bar key={i} className="skeleton-figure" />
      ))}
    </div>
  );
}
