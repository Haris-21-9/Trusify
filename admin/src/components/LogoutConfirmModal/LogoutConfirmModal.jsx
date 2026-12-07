import { useEffect } from 'react';
import { LogOut, X } from 'lucide-react';
import './LogoutConfirmModal.css';

export default function LogoutConfirmModal({
  isOpen,
  onCancel,
  onConfirmLogout,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="logout-modal-backdrop"
      role="presentation"
      onClick={onCancel}
    >
      <div
        className="logout-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="logout-modal-card__icon" aria-hidden="true">
          <LogOut size={22} />
        </div>

        <h2 id="logout-modal-title" className="logout-modal-card__title">
          Confirm Logout
        </h2>

        <p className="logout-modal-card__desc">
          You are about to sign out of the Trusify Super Admin Console. Any
          unsaved changes will be discarded, and you will need to log in again
          to manage platform operations.
        </p>

        <div className="logout-modal-card__actions">
          <button
            type="button"
            className="logout-modal-btn logout-modal-btn--cancel"
            onClick={onCancel}
          >
            <X size={15} />
            <span>Cancel</span>
          </button>

          <button
            type="button"
            className="logout-modal-btn logout-modal-btn--confirm"
            onClick={onConfirmLogout}
          >
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );
}
