import { Inbox } from "lucide-react";

// An empty list, with the next step.
export default function EmptyState({ title, icon: Icon = Inbox, children }) {
  return (
    <div className="empty-state">
      <Icon size={28} aria-hidden="true" />
      <p>{title}</p>
      {children}
    </div>
  );
}
