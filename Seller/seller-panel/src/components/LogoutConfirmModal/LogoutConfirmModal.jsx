import { LogOut, X } from 'lucide-react';
import './LogoutConfirmModal.css';

export default function LogoutConfirmModal({
  isOpen,
  onCancel,
  onConfirmLogout,
}) {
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
        aria-labelledby="logout-modal-heading"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="logout-modal-icon" aria-hidden="true">
          <LogOut size={22} />
        </div>

        <h2 id="logout-modal-heading" className="logout-modal-heading">
          Log out of Seller Workspace?
        </h2>

        <p className="logout-modal-desc">
          You are about to sign out of your Trusify seller session. Any unsaved
          changes on the current screen will not be kept, and you will need to
          sign back in to manage products, orders, and store alerts.
        </p>

        <div className="logout-modal-actions">
          <button
            type="button"
            className="logout-btn-cancel"
            onClick={onCancel}
          >
            <X size={15} />
            <span>Cancel</span>
          </button>

          <button
            type="button"
            className="logout-btn-confirm"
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
