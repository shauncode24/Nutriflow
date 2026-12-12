import Quantities from "../ui/Quantities";

function DailySummary({ cals, proteins, carbs, fats, saving, error, onSave, onCancel }) {
  return (
    <div className="plan-default daily-summary-div">
      <div className="plan-default daily-summary-header">
        <div className="plan-default daily-summary-img">
          <img src="https://www.svgrepo.com/show/404501/burn-fire-flame-hot.svg" height="100%" width="100%" alt="" />
        </div>
        <div className="plan-default daily-summary-title">Daily Summary</div>
      </div>
      <div className="plan-default daily-summary-body">
        <Quantities title={`${cals}`} subtitle="Calories" />
        <Quantities title={`${proteins}g`} subtitle="Protein" />
        <Quantities title={`${carbs}g`} subtitle="Carbs" />
        <Quantities title={`${fats}g`} subtitle="Fats" />
      </div>
      {error && <div className="error-text">{error}</div>}
      <div className="plan-actions">
        <button className="plan-default daily-summary-footer-btn final-submit" onClick={onSave} disabled={saving}>
          {saving ? "Saving…" : "Save Diet Plan"}
        </button>
        <button type="button" className="plan-default daily-summary-footer-btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export default DailySummary;
