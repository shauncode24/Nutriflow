import Button from "../ui/Button";
import Quantities from "../ui/Quantities";
import { FormAlert } from "../ui/errors";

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
      <FormAlert error={error} />
      <div className="plan-actions">
        <Button className="plan-default daily-summary-footer-btn final-submit" pending={saving} onClick={onSave}>
          Save Diet Plan
        </Button>
        <Button variant="secondary" className="plan-default daily-summary-footer-btn" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

export default DailySummary;
