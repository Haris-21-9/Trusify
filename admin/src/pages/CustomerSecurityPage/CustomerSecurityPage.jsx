import { useState } from 'react';
import { Database, Trash2, AlertOctagon, ShieldAlert } from 'lucide-react';
import ConfirmActionModal from '../../components/ConfirmActionModal/ConfirmActionModal';
import {
  wipeSeededDataApi,
  wipeAllMarketplaceDataApi,
  getAuthToken,
} from '../../api/adminApi';
import './CustomerSecurityPage.css';

export default function CustomerSecurityPage({
  onDatabaseWiped,
  onShowToast,
}) {
  const [confirmMode, setConfirmMode] = useState(null); // 'seeded' | 'all' | null
  const [wiping, setWiping] = useState(false);

  const handleConfirmWipe = async () => {
    if (!confirmMode || wiping) return;
    if (!getAuthToken()) {
      if (onShowToast) {
        onShowToast('Admin authentication token required to wipe MongoDB records.', 'danger');
      }
      setConfirmMode(null);
      return;
    }

    setWiping(true);
    try {
      const res =
        confirmMode === 'seeded'
          ? await wipeSeededDataApi()
          : await wipeAllMarketplaceDataApi();

      if (onShowToast) {
        onShowToast(
          res?.message || 'Database wipe completed successfully.',
          'success'
        );
      }
      if (onDatabaseWiped) {
        await onDatabaseWiped(confirmMode, res);
      }
      setConfirmMode(null);
    } catch (err) {
      if (onShowToast) {
        onShowToast(err.message || 'Failed to wipe database records.', 'danger');
      }
    } finally {
      setWiping(false);
    }
  };

  return (
    <section
      className="danger-zone-card"
      aria-label="Danger Zone Database Management and Wipe Controls"
    >
      <div className="danger-zone-card__head">
        <div className="danger-zone-card__title-row">
          <div className="danger-zone-card__icon">
            <Database size={18} />
          </div>
          <div>
            <h3>Danger Zone — Database Management &amp; Wipe Controls</h3>
            <p>
              Permanently purge seeded test records or reset all marketplace collections in MongoDB across Customer, Seller, and Admin terminals.
            </p>
          </div>
        </div>
        <span className="danger-zone-card__badge">
          <ShieldAlert size={13} />
          <span>Admin Only</span>
        </span>
      </div>

      <div className="danger-zone-grid">
        <div className="danger-zone-action-box danger-zone-action-box--warning">
          <div className="danger-zone-action-box__copy">
            <strong>Delete Seeded Test Data Only</strong>
            <p>
              Removes only records flagged <code>isSeeded: true</code> across Users, Products, Orders, Reviews, Closet, Trade-Ins &amp; Notifications. Keeps manually created accounts and products intact.
            </p>
          </div>
          <button
            type="button"
            className="danger-zone-btn danger-zone-btn--warning"
            onClick={() => setConfirmMode('seeded')}
            disabled={wiping}
          >
            <Trash2 size={14} />
            <span>Delete Seeded Test Data</span>
          </button>
        </div>

        <div className="danger-zone-action-box danger-zone-action-box--critical">
          <div className="danger-zone-action-box__copy">
            <strong>Reset &amp; Wipe All Marketplace Data</strong>
            <p>
              Permanently deletes ALL non-admin Sellers, Buyers, Products, Orders, SubOrders, Returns, Reviews, Closet Items, Trade-Ins &amp; Notifications—returning every terminal to a clean <code>0</code>-record production state.
            </p>
          </div>
          <button
            type="button"
            className="danger-zone-btn danger-zone-btn--critical"
            onClick={() => setConfirmMode('all')}
            disabled={wiping}
          >
            <AlertOctagon size={14} />
            <span>Reset &amp; Wipe All Marketplace Data</span>
          </button>
        </div>
      </div>

      <ConfirmActionModal
        isOpen={Boolean(confirmMode)}
        tone={confirmMode === 'all' ? 'danger' : 'warning'}
        loading={wiping}
        title={
          confirmMode === 'all'
            ? 'Wipe ALL Marketplace Data?'
            : 'Delete All Seeded Test Data?'
        }
        message={
          confirmMode === 'all'
            ? 'This will permanently delete all non-admin Sellers, Buyers, Products, Orders, Returns, Reviews, Visitor Sessions, Closet items, Trade-Ins, and Notifications from MongoDB. Every terminal will reset to 0 records. This cannot be undone.'
            : 'This will permanently delete every document tagged isSeeded: true from MongoDB while keeping your Admin account and manually created records intact.'
        }
        confirmLabel={
          confirmMode === 'all' ? 'Yes, Wipe Entire Marketplace' : 'Yes, Delete Seeded Data'
        }
        onCancel={() => setConfirmMode(null)}
        onConfirm={handleConfirmWipe}
      />
    </section>
  );
}
