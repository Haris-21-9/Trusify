import { AlertTriangle, X } from 'lucide-react';
import './ConfirmActionModal.css';

export default function ConfirmActionModal({
  isOpen,
  title,
  message,
  confirmLabel = 'Delete Permanently',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="confirm-modal__backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={loading ? undefined : onCancel}
    >
      <div className="confirm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="confirm-modal__head">
          <div className={`confirm-modal__icon confirm-modal__icon--${tone}`}>
            <AlertTriangle size={20} />
          </div>
          <button
            type="button"
            className="confirm-modal__close"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close confirmation modal"
          >
            <X size={16} />
          </button>
        </div>

        <h3 id="confirm-modal-title" className="confirm-modal__title">
          {title}
        </h3>
        <p className="confirm-modal__message">{message}</p>

        <div className="confirm-modal__actions">
          <button
            type="button"
            className="confirm-modal__btn confirm-modal__btn--cancel"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`confirm-modal__btn confirm-modal__btn--${tone}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
