import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import Button, { IconButton } from "./Button";

// A native dialog: it traps focus, closes on Escape and gives focus back to what opened it.
function Dialog({ title, onClose, initialFocus, className, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute("open", "");
    initialFocus?.current?.focus();
    return () => dialog.close?.();
  }, [initialFocus]);

  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // Also fires when React re-runs the effect, while the dialog is already open again.
      onClose={() => !ref.current?.open && onClose()}
      // A click on the backdrop lands on the dialog itself.
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="dialog-body">
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}

// Render it only while it is wanted. Cancel has focus, so Enter does no harm.
export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Delete",
  pending,
  onConfirm,
  onClose,
}) {
  const cancel = useRef(null);
  return (
    <Dialog
      title={title}
      onClose={onClose}
      initialFocus={cancel}
      className="dialog"
    >
      <p>{message}</p>
      <div className="dialog-actions">
        <Button ref={cancel} variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="danger"
          pending={pending}
          pendingLabel="Deleting"
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}

// A side panel on a wide screen, a bottom sheet on a phone.
export function Sheet({ title, onClose, children }) {
  return (
    <Dialog title={title} onClose={onClose} className="sheet">
      <IconButton
        label="Close"
        icon={X}
        onClick={onClose}
        className="sheet-close"
      />
      {children}
    </Dialog>
  );
}
