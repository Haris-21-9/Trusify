import { useState, useEffect } from 'react';
import { X, Truck, PackageCheck, Wand2, CheckCircle2, MapPin } from 'lucide-react';
import { COURIER_PARTNERS, formatPKR } from '../../constants/couriers';
import './DispatchModal.css';

export default function DispatchModal({
  order,
  isOpen,
  onClose,
  onSubmitDispatch,
  onMarkPacked,
}) {
  const [selectedCourier, setSelectedCourier] = useState('TCS');
  const [trackingId, setTrackingId] = useState('');
  const [dispatchNotes, setDispatchNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (order) {
      setSelectedCourier(order.courier || 'TCS');
      setTrackingId(order.trackingId || '');
      setDispatchNotes('');
      setErrorMsg('');
    }
  }, [order]);

  if (!isOpen || !order) return null;

  const generateSampleTracking = () => {
    const partner = COURIER_PARTNERS.find((c) => c.id === selectedCourier) || COURIER_PARTNERS[0];
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    setTrackingId(`${partner.samplePrefix}${randomSuffix}`);
    setErrorMsg('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const cleaned = trackingId.trim();
    if (cleaned.length < 6) {
      setErrorMsg('Please enter a valid courier tracking ID (minimum 6 characters).');
      return;
    }
    onSubmitDispatch({
      subOrderId: order.subOrderId,
      courier: selectedCourier,
      trackingId: cleaned.toUpperCase(),
      notes: dispatchNotes.trim(),
    });
  };

  return (
    <div className="dispatch-backdrop" role="presentation" onClick={onClose}>
      <div
        className="dispatch-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dispatch-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dispatch-header">
          <div>
            <span className="dispatch-eyebrow">Vendor Sub-Order Dispatch</span>
            <h2 id="dispatch-modal-title" className="dispatch-title tabular-nums">
              {order.subOrderId} · {order.masterOrderId}
            </h2>
          </div>
          <button
            type="button"
            className="dispatch-close-btn"
            onClick={onClose}
            aria-label="Close dispatch modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="dispatch-body">
          {/* Buyer & Item Summary */}
          <div className="dispatch-summary-card">
            <div className="summary-row">
              <div>
                <span className="summary-label">Recipient</span>
                <p className="summary-strong">{order.customerName}</p>
              </div>
              <div className="summary-destination">
                <MapPin size={14} />
                <span>{order.destination}</span>
              </div>
            </div>

            <div className="summary-items-list">
              {order.items.map((item) => (
                <div key={item.productId} className="summary-item-line">
                  <span className="item-qty-pill tabular-nums">{item.qty}×</span>
                  <span className="item-name-text">{item.name}</span>
                  <span className="item-price-text tabular-nums">
                    {formatPKR(item.unitPrice * item.qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="summary-payout-strip">
              <span>Net Vendor Payout</span>
              <strong className="tabular-nums">{formatPKR(order.netPayout)}</strong>
            </div>
          </div>

          {/* Step 1: Packing Confirmation if Pending */}
          {order.status === 'Pending' && (
            <div className="packing-banner">
              <div className="packing-banner-info">
                <PackageCheck size={18} />
                <div>
                  <strong>Order is currently Pending</strong>
                  <p>Mark parcel as packed first or dispatch directly with tracking.</p>
                </div>
              </div>
              <button
                type="button"
                className="pack-now-btn"
                onClick={() => onMarkPacked(order.subOrderId)}
              >
                Mark Packed
              </button>
            </div>
          )}

          {/* Step 2: Courier & Tracking Form */}
          <form className="dispatch-form" onSubmit={handleSubmit}>
            <div className="form-section">
              <label className="form-label">Select Courier Partner</label>
              <div className="courier-grid">
                {COURIER_PARTNERS.map((partner) => {
                  const isSelected = selectedCourier === partner.id;
                  return (
                    <button
                      key={partner.id}
                      type="button"
                      className={`courier-option-card ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => setSelectedCourier(partner.id)}
                    >
                      <div className="courier-option-top">
                        <span className="courier-short">{partner.id}</span>
                        {isSelected && <CheckCircle2 size={15} />}
                      </div>
                      <span className="courier-region">{partner.region}</span>
                      <span className="courier-eta">{partner.eta}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-section">
              <div className="label-action-row">
                <label htmlFor="tracking-id-input" className="form-label">
                  Waybill / Tracking Number
                </label>
                <button
                  type="button"
                  className="generate-id-btn"
                  onClick={generateSampleTracking}
                >
                  <Wand2 size={13} />
                  <span>Auto-Generate ID</span>
                </button>
              </div>
              <input
                id="tracking-id-input"
                type="text"
                className="dispatch-input tabular-nums"
                placeholder={`e.g. ${selectedCourier}-778392014`}
                value={trackingId}
                onChange={(e) => {
                  setTrackingId(e.target.value);
                  setErrorMsg('');
                }}
              />
              {errorMsg && <p className="dispatch-error-text">{errorMsg}</p>}
              <p className="dispatch-helper-text">
                Submitting syncs live courier status directly to the Customer&apos;s Trusify tracking modal.
              </p>
            </div>

            <div className="form-section">
              <label htmlFor="dispatch-notes-input" className="form-label">
                Handover Note (Optional)
              </label>
              <textarea
                id="dispatch-notes-input"
                rows={2}
                className="dispatch-textarea"
                placeholder="Fragile seal applied, handed over at evening pickup..."
                value={dispatchNotes}
                onChange={(e) => setDispatchNotes(e.target.value)}
              />
            </div>

            <div className="dispatch-footer-actions">
              <button type="button" className="btn-secondary-outline" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary-orange">
                <Truck size={16} />
                <span>Confirm &amp; Sync Tracking</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
