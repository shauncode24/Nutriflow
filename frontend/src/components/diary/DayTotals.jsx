import { Link } from "react-router-dom";
import { TARGET_LABELS } from "../../utils/targets";

// What was eaten, against the targets where there are some.
export default function DayTotals({ day }) {
  const { totals, targets, ironUnknown } = day;
  return (
    <>
      <div className="tiles">
        {TARGET_LABELS.map(([key, label, unit]) => (
          <div className="tile" key={key}>
            {label}
            <strong>
              {Math.round(totals[key])} {unit}
            </strong>
            {targets && (
              <>
                <progress value={Math.min(totals[key], targets[key])} max={targets[key]} aria-label={label} />
                <span className="info-text">
                  of {targets[key]} {unit}
                  {totals[key] > targets[key] && ` · ${Math.round(totals[key] - targets[key])} over`}
                </span>
              </>
            )}
          </div>
        ))}
      </div>
      {!targets && (
        <p className="info-text">
          <Link to="/profile" className="link-button">
            Fill in your profile
          </Link>{" "}
          to see targets.
        </p>
      )}
      {ironUnknown > 0 && (
        <p className="info-text">
          The iron total leaves out {ironUnknown} {ironUnknown === 1 ? "food" : "foods"} with no iron figure.
        </p>
      )}
    </>
  );
}
