import { useEffect, useState } from "react";
import { CircleCheck, X } from "lucide-react";
import { Alert } from "./errors";
import { setToastListener } from "./toast";

const SUCCESS_TIME = 4000;

export default function Toaster() {
  const [toasts, setToasts] = useState([]);
  const dismiss = (id) => setToasts((list) => list.filter((t) => t.id !== id));

  useEffect(
    () =>
      setToastListener((next) => {
        // The same message again replaces the old one.
        setToasts((list) => [
          ...list.filter((t) => t.message !== next.message),
          next,
        ]);
        if (!next.error) setTimeout(() => dismiss(next.id), SUCCESS_TIME);
      }),
    [],
  );

  return (
    <div className="toaster">
      {toasts.map(({ id, message, error, retry }) => (
        <div
          className={error ? "toast toast-error" : "toast"}
          key={id}
          role={error ? undefined : "status"}
        >
          {error ? (
            <Alert error={error}>
              {retry && error.retryable && (
                <button
                  type="button"
                  className="link-button"
                  onClick={() => {
                    dismiss(id);
                    retry();
                  }}
                >
                  Try again
                </button>
              )}
            </Alert>
          ) : (
            <>
              <CircleCheck size={18} aria-hidden="true" />
              <span>{message}</span>
            </>
          )}
          <button
            type="button"
            className="toast-close"
            aria-label="Dismiss"
            onClick={() => dismiss(id)}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
