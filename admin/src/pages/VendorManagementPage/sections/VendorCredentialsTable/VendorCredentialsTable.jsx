import { useState } from 'react';
import {
  Store,
  Eye,
  EyeOff,
  Copy,
  Check,
  KeyRound,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  ShieldCheck,
  Mail,
  Trash2,
} from 'lucide-react';
import { getInitials } from '../../../../utils/formatters';
import './VendorCredentialsTable.css';

const formatSyncTimestamp = (isoDate) => {
  if (!isoDate) return 'Pending setup';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return 'Pending setup';
  return dt.toLocaleString('en-PK', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function VendorCredentialsTable({
  vendors,
  launchingVendorId,
  onSetCredentials,
  onLaunchTerminal,
  onInspectVendor,
  onUpdateStatus,
  onDeleteVendor,
  onCopySuccess,
}) {
  const [revealedIds, setRevealedIds] = useState({});
  const [copiedKey, setCopiedKey] = useState('');

  const toggleReveal = (vendorId) => {
    setRevealedIds((prev) => ({
      ...prev,
      [vendorId]: !prev[vendorId],
    }));
  };

  const handleCopy = async (text, key, label) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (onCopySuccess) onCopySuccess(`${label} copied to clipboard.`);
      setTimeout(() => {
        setCopiedKey((current) => (current === key ? '' : current));
      }, 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="vendor-cred-table-wrap">
      <table className="vendor-cred-table">
        <thead>
          <tr>
            <th>Vendor User ID</th>
            <th>Store &amp; Owner</th>
            <th>Login Email</th>
            <th>Active Password</th>
            <th>Last Reset Sync</th>
            <th>Verification</th>
            <th>Store Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {vendors.length === 0 ? (
            <tr>
              <td colSpan="8" className="vendor-cred-table__empty">
                <Store size={20} />
                <span>No vendor accounts match your current filter selection.</span>
              </td>
            </tr>
          ) : (
            vendors.map((vendor) => {
              const storeName = vendor.storeName || vendor.name || 'Unnamed Store';
              const vendorCode =
                vendor.vendorUserId ||
                `VND-${String(vendor._id || '').slice(-4).toUpperCase()}`;
              const activePass = vendor.issuedPassword || '';
              const isRevealed = Boolean(revealedIds[vendor._id]);
              const isSellerReset = vendor.passwordResetBy === 'seller';
              const statusLabel = vendor.status || 'Pending';
              const statusClass = statusLabel.toLowerCase();
              const isLaunching = launchingVendorId === vendor._id;

              return (
                <tr key={vendor._id} className="vendor-cred-row">
                  {/* Vendor User ID */}
                  <td>
                    <div className="vendor-id-cell">
                      <span className="vendor-id-pill tabular-nums">{vendorCode}</span>
                      <small className="vendor-store-code tabular-nums">
                        {vendor.storeCode || `STR-${String(vendor._id || '').slice(-5).toUpperCase()}`}
                      </small>
                    </div>
                  </td>

                  {/* Store & Owner */}
                  <td>
                    <div className="vendor-store-cell">
                      <div className="vendor-store-avatar" aria-hidden="true">
                        {getInitials(storeName, 'VD')}
                      </div>
                      <div className="vendor-store-meta">
                        <strong className="vendor-store-title">{storeName}</strong>
                        <span className="vendor-store-owner">
                          {vendor.ownerName || vendor.name || '—'} ·{' '}
                          <span className="tabular-nums">{vendor.totalOrders ?? 0} orders</span>
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Login Email */}
                  <td>
                    <div className="vendor-copy-cell">
                      <span className="vendor-email-text">{vendor.email || '—'}</span>
                      {vendor.email && (
                        <button
                          type="button"
                          className="vendor-mini-icon-btn"
                          onClick={() =>
                            handleCopy(vendor.email, `email-${vendor._id}`, 'Login email')
                          }
                          title="Copy login email"
                          aria-label={`Copy ${vendor.email}`}
                        >
                          {copiedKey === `email-${vendor._id}` ? (
                            <Check size={13} />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                      )}
                    </div>
                  </td>

                  {/* Active Password */}
                  <td>
                    {activePass ? (
                      <div className="vendor-password-cell">
                        <code className="vendor-password-value">
                          {isRevealed ? activePass : '••••••••'}
                        </code>
                        <button
                          type="button"
                          className="vendor-mini-icon-btn"
                          onClick={() => toggleReveal(vendor._id)}
                          title={isRevealed ? 'Hide password' : 'Show password'}
                          aria-label={isRevealed ? 'Hide password' : 'Show password'}
                        >
                          {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                        <button
                          type="button"
                          className="vendor-mini-icon-btn"
                          onClick={() =>
                            handleCopy(activePass, `pass-${vendor._id}`, 'Active password')
                          }
                          title="Copy active password"
                          aria-label="Copy active password"
                        >
                          {copiedKey === `pass-${vendor._id}` ? (
                            <Check size={13} />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                      </div>
                    ) : (
                      <span className="vendor-password-unset">Not provisioned</span>
                    )}
                  </td>

                  {/* Last Reset Sync */}
                  <td>
                    <div className="vendor-sync-cell">
                      {isSellerReset ? (
                        <span className="vendor-sync-badge vendor-sync-badge--seller">
                          <RotateCw size={11} />
                          <span>Reset by Seller</span>
                        </span>
                      ) : activePass ? (
                        <span className="vendor-sync-badge vendor-sync-badge--admin">
                          <ShieldCheck size={11} />
                          <span>Set by Admin</span>
                        </span>
                      ) : (
                        <span className="vendor-sync-badge vendor-sync-badge--pending">
                          Legacy Signup
                        </span>
                      )}
                      <small className="vendor-sync-time tabular-nums">
                        {formatSyncTimestamp(vendor.passwordLastResetAt || vendor.updatedAt)}
                      </small>
                    </div>
                  </td>

                  {/* Email Verification */}
                  <td>
                    <div className="vendor-2fa-cell">
                      <span
                        className={`vendor-2fa-pill ${
                          vendor.isEmailVerified || vendor.isWhatsAppVerified
                            ? 'is-verified'
                            : 'is-pending'
                        }`}
                      >
                        {vendor.isEmailVerified || vendor.isWhatsAppVerified ? (
                          <ShieldCheck size={12} />
                        ) : (
                          <Mail size={12} />
                        )}
                        <span>
                          {vendor.isEmailVerified || vendor.isWhatsAppVerified
                            ? '✓ Email Verified'
                            : 'Pending OTP'}
                        </span>
                      </span>
                      {(vendor.phone || vendor.whatsappNumber) && (
                        <small className="vendor-2fa-phone tabular-nums">
                          {vendor.phone || vendor.whatsappNumber}
                        </small>
                      )}
                    </div>
                  </td>

                  {/* Store Status */}
                  <td>
                    <span className={`vendor-status-pill vendor-status-pill--${statusClass}`}>
                      {statusLabel}
                    </span>
                  </td>

                  {/* Actions */}
                  <td>
                    <div className="vendor-cred-actions">
                      <button
                        type="button"
                        className="vendor-cred-btn vendor-cred-btn--primary"
                        onClick={() => onSetCredentials(vendor)}
                        title="Assign or reset vendor credentials"
                      >
                        <KeyRound size={13} />
                        <span>Set Credentials</span>
                      </button>

                      <button
                        type="button"
                        className="vendor-cred-btn vendor-cred-btn--terminal"
                        onClick={() => onLaunchTerminal(vendor)}
                        disabled={Boolean(launchingVendorId)}
                        title={`Launch ${storeName} Seller Terminal`}
                      >
                        <span>{isLaunching ? 'Opening...' : 'Terminal'}</span>
                        <ExternalLink size={12} />
                      </button>

                      <button
                        type="button"
                        className="vendor-cred-btn vendor-cred-btn--ghost"
                        onClick={() => onInspectVendor(vendor._id)}
                        title="Inspect store KYC & AI logs"
                      >
                        <Eye size={13} />
                      </button>

                      {statusLabel !== 'Approved' && (
                        <button
                          type="button"
                          className="vendor-cred-btn vendor-cred-btn--approve"
                          onClick={() => onUpdateStatus(vendor._id, 'Approved')}
                          title="Approve store KYC"
                        >
                          <CheckCircle2 size={13} />
                        </button>
                      )}

                      {statusLabel !== 'Flagged' && (
                        <button
                          type="button"
                          className="vendor-cred-btn vendor-cred-btn--flag"
                          onClick={() => onUpdateStatus(vendor._id, 'Flagged')}
                          title="Flag vendor store"
                        >
                          <AlertTriangle size={13} />
                        </button>
                      )}

                      {onDeleteVendor && (
                        <button
                          type="button"
                          className="vendor-cred-btn vendor-cred-btn--delete"
                          onClick={() => onDeleteVendor(vendor)}
                          title="Permanently delete vendor & cascading records"
                          aria-label={`Delete ${storeName}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
