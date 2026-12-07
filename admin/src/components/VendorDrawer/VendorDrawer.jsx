import {
  X,
  MapPin,
  Star,
  CheckCircle2,
  AlertTriangle,
  Ban,
  Sparkles,
  Wallet,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import { formatCurrencyPKR, getInitials } from '../../utils/formatters';
import './VendorDrawer.css';

export default function VendorDrawer({ vendor, onClose, onUpdateStatus }) {
  if (!vendor) return null;

  const storeName = vendor.storeName || 'Unnamed Store';
  const status = vendor.status || 'Pending';
  const statusKey = status.toLowerCase();
  const recentLogs = vendor.recentLogs || [];

  return (
    <div
      className="vendor-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect ${vendor.storeName}`}
      onClick={onClose}
    >
      <aside
        className="vendor-drawer"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="vendor-drawer__header">
          <div className="vendor-drawer__identity">
            <div className="vendor-drawer__avatar">
              {getInitials(storeName, 'ST')}
            </div>
            <div>
              <div className="vendor-drawer__title-row">
                <h2 className="vendor-drawer__title">{storeName}</h2>
                <span
                  className={`vendor-drawer__status vendor-drawer__status--${statusKey}`}
                >
                  {status}
                </span>
              </div>
              <p className="vendor-drawer__meta">
                Owner: {vendor.ownerName || '—'} •{' '}
                <MapPin size={12} className="vendor-drawer__inline-icon" />{' '}
                {vendor.city || '—'} • {vendor.category || 'General'}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="vendor-drawer__close"
            onClick={onClose}
            aria-label="Close vendor drawer"
          >
            <X size={18} />
          </button>
        </header>

        <div className="vendor-drawer__body">
          <div className="vendor-drawer__metrics-grid">
            <div className="vendor-drawer__metric">
              <span className="vendor-drawer__metric-label">
                <ShoppingBag size={13} /> Gross Sales
              </span>
              <strong className="tabular-nums">
                {formatCurrencyPKR(vendor.grossSales)}
              </strong>
            </div>
            <div className="vendor-drawer__metric">
              <span className="vendor-drawer__metric-label">
                <Wallet size={13} /> Pending Payout
              </span>
              <strong className="tabular-nums">
                {formatCurrencyPKR(vendor.pendingPayout)}
              </strong>
            </div>
            <div className="vendor-drawer__metric">
              <span className="vendor-drawer__metric-label">
                <Star size={13} /> Rating / AI Score
              </span>
              <strong className="tabular-nums">
                {vendor.rating ?? 0} ★ ({vendor.sentimentScore ?? 0}%)
              </strong>
            </div>
            <div className="vendor-drawer__metric">
              <span className="vendor-drawer__metric-label">
                <RotateCcw size={13} /> Return Rate
              </span>
              <strong className="tabular-nums">{vendor.returnRate || '0%'}</strong>
            </div>
          </div>

          <section className="vendor-drawer__ai-box">
            <div className="vendor-drawer__ai-head">
              <Sparkles size={15} />
              <span>AI CRM Risk & Sentiment Summary</span>
            </div>
            <p className="vendor-drawer__ai-copy">
              {vendor.aiSummary || 'No AI risk or sentiment summary recorded yet.'}
            </p>
          </section>

          <section className="vendor-drawer__actions-panel">
            <h3 className="vendor-drawer__section-title">
              Super Admin Enforcement Actions
            </h3>
            <div className="vendor-drawer__actions-row">
              <button
                type="button"
                className="vendor-drawer__btn vendor-drawer__btn--approve"
                onClick={() => onUpdateStatus(vendor._id, 'Approved')}
                disabled={status === 'Approved'}
              >
                <CheckCircle2 size={15} />
                Approve Store
              </button>
              <button
                type="button"
                className="vendor-drawer__btn vendor-drawer__btn--flag"
                onClick={() => onUpdateStatus(vendor._id, 'Flagged')}
                disabled={status === 'Flagged'}
              >
                <AlertTriangle size={15} />
                Flag Vendor
              </button>
              <button
                type="button"
                className="vendor-drawer__btn vendor-drawer__btn--suspend"
                onClick={() => onUpdateStatus(vendor._id, 'Suspended')}
                disabled={status === 'Suspended'}
              >
                <Ban size={15} />
                Suspend
              </button>
            </div>
          </section>

          <section className="vendor-drawer__logs-section">
            <div className="vendor-drawer__logs-header">
              <h3 className="vendor-drawer__section-title">
                Recent AI Emotion-Tagged Customer Logs
              </h3>
              <span className="vendor-drawer__logs-count tabular-nums">
                {recentLogs.length} entries
              </span>
            </div>

            <div className="vendor-drawer__logs-list">
              {recentLogs.length === 0 ? (
                <p className="vendor-drawer__ai-copy">
                  No AI sentiment logs recorded for this store yet.
                </p>
              ) : (
                recentLogs.map((log) => {
                  const isDelighted = log.emotion === 'Delighted';
                  const isFrustrated = log.emotion === 'Frustrated';
                  const toneClass = isDelighted
                    ? 'positive'
                    : isFrustrated
                    ? 'danger'
                    : 'warning';
                  return (
                    <div key={log.id || log._id} className="vendor-drawer__log-card">
                      <div className="vendor-drawer__log-top">
                        <span
                          className={`vendor-drawer__emotion-pill vendor-drawer__emotion-pill--${toneClass}`}
                        >
                          {log.emotion}
                        </span>
                        <span className="vendor-drawer__log-meta tabular-nums">
                          NLP Score: {log.score > 0 ? `+${log.score}` : log.score} •{' '}
                          {log.date}
                        </span>
                      </div>
                      <p className="vendor-drawer__log-excerpt">{log.excerpt}</p>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
