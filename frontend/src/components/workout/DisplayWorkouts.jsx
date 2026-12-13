import { Link } from "react-router-dom";
import { RowPending, Spinner } from "../ui/loading";
import "../../styles/Workout.css";

export default function DisplayWorkouts(props) {
  return (
    <RowPending as="div" pending={props.pending} className="default display-workout">
      <div className="default display-workouts-body-title">{props.session.session_name}</div>
      <div className="default buttons">
        <button type="button"
          className="default action-btn view"
          onClick={() => props.onView(props.session.session_id)}
          disabled={props.opening}
        >
          {props.opening && <Spinner size={14} />}
          Edit
        </button>
        <Link to={`${props.link}/${props.session.session_id}`} className="default action-btn track">
          Track
        </Link>
        <button type="button" onClick={props.onDelete} className="default action-btn delete">
          Delete
        </button>
      </div>
    </RowPending>
  );
}
