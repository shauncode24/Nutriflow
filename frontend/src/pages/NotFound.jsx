import { Link } from "react-router-dom";
import { SearchX } from "lucide-react";
import EmptyState from "../components/ui/EmptyState";

export default function NotFound() {
  return (
    <div className="page-loading">
      <h1>Page not found</h1>
      <EmptyState title="There is nothing at this address." icon={SearchX}>
        <Link to="/main" className="btn btn-primary">
          Back to Today
        </Link>
      </EmptyState>
    </div>
  );
}
