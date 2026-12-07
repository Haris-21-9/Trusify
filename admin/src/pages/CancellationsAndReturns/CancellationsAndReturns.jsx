import { useState, useMemo } from 'react';
import {
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Eye,
  Sparkles,
  Trash2,
  Truck,
  XCircle,
  MapPin,
} from 'lucide-react';
import { formatCurrencyPKR } from '../../utils/formatters';
import './CancellationsAndReturns.css';

const DISPUTE_FILTERS = ['All', 'Open Dispute', 'Under Review', 'Resolved'];

export default function CancellationsAndReturns({
  disputes,
  returnsAnalytics,
  onResolveDispute,
  onInspectVendor,
  onDeleteOrder,
  onReverseTcsPickup,
  onCancelTcsCn,
  onTrackTcsCn,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [busyOrderId, setBusyOrderId] = useState('');
  const [trackedInfo, setTrackedInfo] = useState(null);

  const handleDispatchReverse = async (item) => {
    if (!onReverseTcsPickup) return;
    setBusyOrderId(item._id);
    try {
      await onReverseTcsPickup(item);
    } finally {
      setBusyOrderId('');
    }
  };

  const handleCancelCn = async (item) => {
    if (!onCancelTcsCn) return;
    setBusyOrderId(item._id);
    try {
      await onCancelTcsCn(item);
    } finally {
      setBusyOrderId('');
    }
  };

  const handleTrackCn = async (cn) => {
    if (!cn || !onTrackTcsCn) return;
    const res = await onTrackTcsCn(cn);
    if (res) setTrackedInfo(res);
  };

  const reasonDrivers = useMemo(() => {
    if (!disputes || disputes.length === 0) return [];
    const grouped = new Map();
    disputes.forEach((item) => {
      const reason = item.reason || 'Return Request';
      const entry = grouped.get(reason) || {
        id: reason.toLowerCase().replace(/\s+/g, '_'),
        reason,
        count: 0,
        impactPkr: 0,
      };
      entry.count += 1;
      entry.impactPkr += Number(item.amount || 0);
      grouped.set(reason, entry);
    });
    const total = disputes.length;
    return Array.from(grouped.values())
      .sort((a, b) => b.count - a.count)
      .map((entry, idx) => ({
        ...entry,
        share: Math.round((entry.count / total) * 100),
        severity: idx === 0 ? 'danger' : idx === 1 ? 'warning' : 'info',
      }));
  }, [disputes]);

  const totalCases = Number(
    returnsAnalytics?.totalReturnCases ??
      reasonDrivers.reduce((sum, item) => sum + item.count, 0)
  );
  const totalImpact = Number(
    returnsAnalytics?.totalReturnedGrossValue ??
      reasonDrivers.reduce((sum, item) => sum + item.impactPkr, 0)
  );

  const filteredDisputes = disputes.filter(
    (item) => statusFilter === 'All' || item.status === statusFilter
  );

  return (
    <div className="returns-page">
      <div className="returns-page__top-grid">
        <section className="returns-card">
          <div className="returns-card__head">
            <div>
              <div className="returns-card__title-row">
                <RotateCcw size={18} className="returns-card__icon" />
                <h2>Top Cancellation & Return Drivers</h2>
              </div>
              <p>
                Root-cause breakdown across {totalCases} returns & cancelled shipments
              </p>
            </div>
            <span className="returns-card__impact-pill tabular-nums">
              {formatCurrencyPKR(totalImpact)} GMV at risk
            </span>
          </div>

          {reasonDrivers.length === 0 ? (
            <div
              style={{
                padding: '32px 16px',
                textAlign: 'center',
                color: 'var(--text-tertiary)',
                fontSize: '0.84rem',
                borderRadius: 'var(--radius-md)',
                border: '1px dashed var(--border-subtle)',
                backgroundColor: 'var(--bg-canvas)',
              }}
            >
              No cancellations or return cases recorded yet.
            </div>
          ) : (
            <div className="reasons-list">
              {reasonDrivers.map((item, idx) => (
                <div
                  key={item.id}
                  className={`reason-row reason-row--delay-${idx % 5}`}
                >
                  <div className="reason-row__header">
                    <span className="reason-row__name">{item.reason}</span>
                    <div className="reason-row__stats tabular-nums">
                      <strong>{item.count} cases</strong>
                      <span>({item.share}%)</span>
                    </div>
                  </div>

                  <svg
                    className="reason-row__bar-svg"
                    viewBox="0 0 100 8"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <rect
                      x="0"
                      y="0"
                      width="100"
                      height="8"
                      rx="4"
                      className="reason-bar-track"
                    />
                    <rect
                      x="0"
                      y="0"
                      width={item.share}
                      height="8"
                      rx="4"
                      className={`reason-bar-fill reason-bar-fill--${item.severity}`}
                    />
                  </svg>

                  <div className="reason-row__impact tabular-nums">
                    Refund / Loss Exposure: {formatCurrencyPKR(item.impactPkr)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="returns-card returns-card--insights">
          <div className="returns-card__title-row">
            <Sparkles size={18} className="returns-card__icon" />
            <h2>AI Returns Mitigation Insights</h2>
          </div>

          <div className="insight-stack">
            {reasonDrivers.length === 0 ? (
              <div className="insight-box insight-box--info">
                <strong>No Return Patterns Yet</strong>
                <p>
                  Mitigation recommendations will appear automatically once return or cancellation cases are submitted.
                </p>
              </div>
            ) : (
              reasonDrivers.slice(0, 3).map((driver) => (
                <div
                  key={driver.id}
                  className={`insight-box insight-box--${driver.severity}`}
                >
                  <strong>
                    {driver.reason} ({driver.share}%)
                  </strong>
                  <p>
                    {driver.count} recorded case{driver.count === 1 ? '' : 's'} totaling{' '}
                    {formatCurrencyPKR(driver.impactPkr)} in exposure.
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="returns-card">
        <div className="returns-card__head">
          <div>
            <div className="returns-card__title-row">
              <AlertCircle size={18} className="returns-card__icon" />
              <h2>Active Return & Refund Dispute Queue</h2>
            </div>
            <p>
              Resolve COD & Online Payment claims and enforce vendor penalties
            </p>
          </div>

          <div className="returns-card__filters">
            {DISPUTE_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                className={`returns-filter-pill ${
                  statusFilter === filter ? 'is-active' : ''
                }`}
                onClick={() => setStatusFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        <div className="returns-table-wrap">
          {trackedInfo && (
            <div className="tcs-track-banner">
              <div className="tcs-track-banner__head">
                <strong>
                  <MapPin size={14} /> Live TCS Checkpoints — CN{' '}
                  {trackedInfo.shipmentinfo?.[0]?.consignmentno || ''}
                </strong>
                <button
                  type="button"
                  className="dispute-btn dispute-btn--inspect"
                  onClick={() => setTrackedInfo(null)}
                >
                  Close
                </button>
              </div>
              <p className="tcs-track-banner__summary">{trackedInfo.shipmentsummary}</p>
              <ul className="tcs-track-banner__list">
                {(trackedInfo.checkpoints || []).map((cp, idx) => (
                  <li key={`${cp.datetime}-${idx}`}>
                    <span className="tcs-cp-status">{cp.status}</span>
                    <span className="tcs-cp-meta">
                      {cp.datetime} {cp.recievedby ? `· ${cp.recievedby}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <table className="dispute-table">
            <thead>
              <tr>
                <th>Dispute &amp; Order</th>
                <th>Vendor Store</th>
                <th>Customer</th>
                <th>Return Reason</th>
                <th>TCS CN &amp; Logistics</th>
                <th>Claim Value</th>
                <th>AI Verdict</th>
                <th>Status</th>
                <th>Resolution</th>
              </tr>
            </thead>
            <tbody>
              {filteredDisputes.length === 0 ? (
                <tr>
                  <td colSpan="9" className="returns-empty-cell">
                    {disputes.length === 0
                      ? 'No return or refund disputes submitted yet.'
                      : 'No disputes match the selected filter.'}
                  </td>
                </tr>
              ) : (
                filteredDisputes.map((item) => {
                  const statusKey = item.status
                    .toLowerCase()
                    .replace(/\s+/g, '-');
                  const activeCn = item.tcsReverseCn || item.tcsConsignmentNumber;
                  const isBusy = busyOrderId === item._id;
                  return (
                    <tr key={item._id}>
                      <td>
                        <strong className="tabular-nums">{item._id}</strong>
                        <div className="dispute-table__sub tabular-nums">
                          {item.orderId} • {item.submittedAt}
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="dispute-table__vendor-btn"
                          onClick={() => onInspectVendor(item.vendorId)}
                        >
                          {item.vendorName}
                        </button>
                      </td>
                      <td>{item.customerName}</td>
                      <td>{item.reason}</td>
                      <td>
                        {activeCn ? (
                          <div className="tcs-cn-cell">
                            <button
                              type="button"
                              className="tcs-cn-pill tabular-nums"
                              onClick={() => handleTrackCn(activeCn)}
                              title="View live TCS checkpoints"
                            >
                              <Truck size={12} />
                              <span>CN: {activeCn}</span>
                            </button>
                            {item.tcsReverseCn && (
                              <span className="tcs-reverse-tag">Reverse Pickup Booked</span>
                            )}
                            {item.tcsCurrentStatus && (
                              <div className="dispute-table__sub">{item.tcsCurrentStatus}</div>
                            )}
                          </div>
                        ) : (
                          <span className="dispute-table__sub">No TCS CN booked</span>
                        )}
                      </td>
                      <td className="tabular-nums dispute-table__amount">
                        {formatCurrencyPKR(item.amount)}
                        <div className="dispute-table__sub">
                          {item.paymentMethod}
                        </div>
                      </td>
                      <td>
                        <span className="dispute-ai-badge">{item.aiVerdict}</span>
                      </td>
                      <td>
                        <span
                          className={`dispute-status dispute-status--${statusKey}`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <div className="dispute-actions">
                          <button
                            type="button"
                            className="dispute-btn dispute-btn--inspect"
                            onClick={() => onInspectVendor(item.vendorId)}
                            title="Inspect vendor history"
                          >
                            <Eye size={13} />
                          </button>
                          {!item.isCancellation && !item.tcsReverseCn && onReverseTcsPickup && (
                            <button
                              type="button"
                              className="dispute-btn dispute-btn--reverse"
                              onClick={() => handleDispatchReverse(item)}
                              disabled={isBusy}
                              title="Dispatch Reverse TCS Return Rider"
                            >
                              <Truck size={13} />
                              <span>{isBusy ? 'Booking...' : 'Reverse Rider'}</span>
                            </button>
                          )}
                          {item.tcsConsignmentNumber &&
                            item.status !== 'Resolved' &&
                            onCancelTcsCn && (
                              <button
                                type="button"
                                className="dispute-btn dispute-btn--cancel-cn"
                                onClick={() => handleCancelCn(item)}
                                disabled={isBusy}
                                title="Cancel TCS Consignment"
                              >
                                <XCircle size={13} />
                                <span>Cancel CN</span>
                              </button>
                            )}
                          {item.status !== 'Resolved' ? (
                            <button
                              type="button"
                              className="dispute-btn dispute-btn--resolve"
                              onClick={() => onResolveDispute(item._id)}
                            >
                              <CheckCircle2 size={13} />
                              Resolve Claim
                            </button>
                          ) : (
                            <span className="dispute-closed-text">Closed</span>
                          )}
                          {onDeleteOrder && (
                            <button
                              type="button"
                              className="dispute-btn dispute-btn--delete"
                              onClick={() => onDeleteOrder(item)}
                              title="Permanently delete order/return record"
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
      </section>
    </div>
  );
}
