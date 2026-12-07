import React, { useState, useEffect } from 'react';
import {
  X,
  Truck,
  MapPin,
  CheckCircle2,
  Clock,
  RefreshCw,
  Loader2,
  Package,
} from 'lucide-react';
import { fetchTcsLiveTracking } from '../../services/api.js';
import './TcsTrackingDrawer.css';

export const TcsTrackingDrawer = ({ isOpen, consignmentNo, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState(null);

  const loadTracking = async (cn) => {
    if (!cn) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchTcsLiveTracking(cn);
      setDetail(res);
    } catch (err) {
      setError(err.message || 'Unable to load TCS tracking timeline.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !consignmentNo) return;
    loadTracking(consignmentNo);
  }, [isOpen, consignmentNo]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const shipment = detail?.shipmentinfo?.[0] || null;
  const delivery = detail?.deliveryinfo?.[0] || null;
  const checkpoints = Array.isArray(detail?.checkpoints) ? detail.checkpoints : [];

  return (
    <div
      className="tcs-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <aside className="tcs-drawer" onClick={(e) => e.stopPropagation()}>
        <header className="tcs-drawer__head">
          <div>
            <span className="tcs-drawer__eyebrow">TCS Express Live Tracking</span>
            <h3>CN: {consignmentNo}</h3>
          </div>
          <div className="tcs-drawer__head-actions">
            <button
              type="button"
              className="tcs-drawer__icon-btn"
              onClick={() => loadTracking(consignmentNo)}
              disabled={loading}
              aria-label="Refresh TCS tracking"
            >
              {loading ? <Loader2 size={16} className="tcs-drawer__spin" /> : <RefreshCw size={16} />}
            </button>
            <button
              type="button"
              className="tcs-drawer__icon-btn"
              onClick={onClose}
              aria-label="Close TCS drawer"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="tcs-drawer__body">
          {loading && !detail && (
            <div className="tcs-drawer__state">
              <Loader2 size={22} className="tcs-drawer__spin" />
              <span>Fetching live TCS checkpoints...</span>
            </div>
          )}

          {error && <div className="tcs-drawer__error">{error}</div>}

          {detail && (
            <>
              <div className="tcs-drawer__status-card">
                <div className="tcs-drawer__status-top">
                  <span className="tcs-drawer__badge">
                    <Truck size={13} />
                    {delivery?.status || 'In Transit'}
                  </span>
                  {detail.timezone && <small>{detail.timezone}</small>}
                </div>
                {detail.shipmentsummary && (
                  <p className="tcs-drawer__summary">{detail.shipmentsummary}</p>
                )}
                {shipment && (
                  <div className="tcs-drawer__route-grid">
                    <div>
                      <small>Origin</small>
                      <strong>{shipment.origin}</strong>
                    </div>
                    <div>
                      <small>Destination</small>
                      <strong>{shipment.destination}</strong>
                    </div>
                    <div>
                      <small>Reference</small>
                      <strong>{shipment.referenceno}</strong>
                    </div>
                  </div>
                )}
              </div>

              <div className="tcs-drawer__timeline-section">
                <h4>
                  <MapPin size={14} /> Checkpoints Timeline ({checkpoints.length})
                </h4>

                {checkpoints.length === 0 ? (
                  <div className="tcs-drawer__empty">
                    <Package size={18} />
                    <span>No courier scan checkpoints recorded yet.</span>
                  </div>
                ) : (
                  <ul className="tcs-drawer__timeline">
                    {checkpoints.map((cp, idx) => (
                      <li
                        key={`${cp.datetime}-${idx}`}
                        className={`tcs-drawer__step ${idx === 0 ? 'is-latest' : ''}`}
                      >
                        <div className="tcs-drawer__rail">
                          <span className="tcs-drawer__node">
                            {idx === 0 ? <CheckCircle2 size={14} /> : <Truck size={13} />}
                          </span>
                          {idx < checkpoints.length - 1 && <span className="tcs-drawer__line" />}
                        </div>
                        <div className="tcs-drawer__step-copy">
                          <strong>{cp.status}</strong>
                          <div className="tcs-drawer__step-meta">
                            <span>
                              <Clock size={11} /> {cp.datetime}
                            </span>
                            {cp.recievedby && <span>Station / Signed: {cp.recievedby}</span>}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
};
