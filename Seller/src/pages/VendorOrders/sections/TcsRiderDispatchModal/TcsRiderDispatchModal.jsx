import { useState, useEffect } from 'react';
import {
  X,
  Truck,
  Printer,
  MapPin,
  XCircle,
  CheckCircle2,
  Package,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { formatPKR } from '../../../../constants/couriers';
import {
  bookTcsRider,
  cancelTcsPickup,
  trackTcsShipment,
  openTcsLabelPdf,
} from '../../../../api/sellerApi';
import './TcsRiderDispatchModal.css';

const SERVICE_OPTIONS = [
  { code: 'O', label: 'Overnight (O) — Next Business Day' },
  { code: 'D', label: 'Second Day Economy (D)' },
  { code: 'S', label: 'Same Day Express (S)' },
];

const PRINT_TYPES = [
  { value: 3, label: '6x4 Thermal Label (Printtype 3)' },
  { value: 2, label: 'Single Copy A4 (Printtype 2)' },
  { value: 1, label: '3 Copies per Page (Printtype 1)' },
  { value: 4, label: '3 Labels per Page (Printtype 4)' },
];

export default function TcsRiderDispatchModal({
  isOpen,
  order,
  vendorId,
  costCenterCode = '',
  onClose,
  onOrderSynced,
  onShowToast,
}) {
  const [weightinkg, setWeightinkg] = useState(0.5);
  const [pieces, setPieces] = useState(1);
  const [servicecode, setServicecode] = useState('O');
  const [fragile, setFragile] = useState(false);
  const [remarks, setRemarks] = useState('Trusify Multi-Vendor Dispatch');
  const [printType, setPrintType] = useState(3);
  const [submitting, setSubmitting] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [loadingTrack, setLoadingTrack] = useState(false);
  const [trackingDetail, setTrackingDetail] = useState(null);

  useEffect(() => {
    if (!order) return;
    const totalQty = Array.isArray(order.items)
      ? order.items.reduce((s, item) => s + Number(item.qty || 1), 0)
      : 1;
    setWeightinkg(Number(order.tcsWeightKg || Math.max(0.5, totalQty * 0.5)));
    setPieces(Number(order.tcsPieces || Math.max(1, totalQty)));
    setServicecode(order.tcsServiceCode || 'O');
    setFragile(Boolean(order.tcsFragile));
    setTrackingDetail(null);
  }, [order]);

  if (!isOpen || !order) return null;

  const activeCn = order.tcsConsignmentNumber || '';
  const isBookedAndActive =
    Boolean(activeCn) && order.tcsCurrentStatus !== 'Booking Cancelled';

  const handleBookRider = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await bookTcsRider(vendorId, order._id || order.subOrderId, {
        weightinkg: Math.max(0.5, Number(weightinkg) || 0.5),
        pieces: Math.max(1, Number(pieces) || 1),
        servicecode,
        fragile,
        remarks,
        costcentercode: costCenterCode || order.tcsCostCenterCode || 'TRF-01',
      });
      onOrderSynced?.(order.subOrderId, res.subOrder);
      onShowToast?.(res?.message || `TCS Rider booked. CN: ${res.consignmentNo}`);
    } catch (err) {
      onShowToast?.(err.message || 'Failed to book TCS Rider.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrintPdf = async () => {
    if (!activeCn) return;
    setPrinting(true);
    try {
      await openTcsLabelPdf(activeCn, printType);
      onShowToast?.(`Opened TCS ${activeCn}.pdf shipping label.`);
    } catch (err) {
      onShowToast?.(err.message || 'Failed to download TCS PDF label.');
    } finally {
      setPrinting(false);
    }
  };

  const handleCancelPickup = async () => {
    if (!activeCn) return;
    setCancelling(true);
    try {
      const res = await cancelTcsPickup(order._id || order.subOrderId);
      onOrderSynced?.(order.subOrderId, res.subOrder);
      onShowToast?.(res?.message || `Cancelled TCS CN ${activeCn}`);
    } catch (err) {
      onShowToast?.(err.message || 'Failed to cancel TCS pickup.');
    } finally {
      setCancelling(false);
    }
  };

  const handleRefreshTracking = async () => {
    if (!activeCn) return;
    setLoadingTrack(true);
    try {
      const res = await trackTcsShipment(activeCn);
      setTrackingDetail(res);
    } catch (err) {
      onShowToast?.(err.message || 'Failed to load live TCS checkpoints.');
    } finally {
      setLoadingTrack(false);
    }
  };

  const checkpoints =
    trackingDetail?.checkpoints || order.tcsCheckpoints || [];

  return (
    <div className="tcs-modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="tcs-modal" onClick={(e) => e.stopPropagation()}>
        <header className="tcs-modal__head">
          <div>
            <span className="tcs-modal__eyebrow">TCS Express E-Com v1.0</span>
            <h3>
              {isBookedAndActive
                ? `TCS Waybill & Live Rider Tracking`
                : `Book TCS COD Rider & Generate CN`}
            </h3>
          </div>
          <button type="button" className="tcs-modal__close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>

        <div className="tcs-modal__summary">
          <div>
            <strong>{order.subOrderId}</strong>
            <span>
              {order.customerName} · {order.destination}
            </span>
          </div>
          <div className="tcs-modal__cod">
            <small>Order Value</small>
            <strong>{formatPKR(order.grossAmount)}</strong>
          </div>
        </div>

        {isBookedAndActive ? (
          <div className="tcs-booked-body">
            <div className="tcs-cn-banner">
              <div>
                <span className="tcs-cn-banner__label">Official TCS Consignment Note</span>
                <div className="tcs-cn-banner__value tabular-nums">{activeCn}</div>
                <small>
                  Status: {trackingDetail?.deliveryinfo?.[0]?.status || order.tcsCurrentStatus || 'Booked'}
                </small>
              </div>
              <span className="tcs-cn-verified">
                <CheckCircle2 size={14} /> Active CN
              </span>
            </div>

            <div className="tcs-label-bar">
              <select
                value={printType}
                onChange={(e) => setPrintType(Number(e.target.value))}
                className="tcs-modal__select"
              >
                {PRINT_TYPES.map((pt) => (
                  <option key={pt.value} value={pt.value}>
                    {pt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="tcs-modal-btn tcs-modal-btn--dark"
                onClick={handlePrintPdf}
                disabled={printing}
              >
                <Printer size={14} />
                <span>{printing ? 'Generating PDF...' : 'Print 6x4 Label PDF'}</span>
              </button>
            </div>

            <div className="tcs-checkpoints-box">
              <div className="tcs-checkpoints-box__head">
                <strong>
                  <MapPin size={14} /> Live TCS Checkpoints Timeline
                </strong>
                <button
                  type="button"
                  className="tcs-modal-btn tcs-modal-btn--ghost"
                  onClick={handleRefreshTracking}
                  disabled={loadingTrack}
                >
                  {loadingTrack ? <Loader2 size={13} className="tcs-modal-spin" /> : <MapPin size={13} />}
                  <span>{loadingTrack ? 'Syncing...' : 'Refresh Live Tracking'}</span>
                </button>
              </div>

              {trackingDetail?.shipmentsummary && (
                <p className="tcs-summary-note">{trackingDetail.shipmentsummary}</p>
              )}

              {checkpoints.length === 0 ? (
                <p className="tcs-empty-cp">Click Refresh Live Tracking to query TCS checkpoints.</p>
              ) : (
                <ul className="tcs-cp-list">
                  {checkpoints.map((cp, idx) => (
                    <li key={`${cp.datetime}-${idx}`}>
                      <span className="tcs-cp-dot" />
                      <div>
                        <strong>{cp.status}</strong>
                        <small>
                          {cp.datetime} {cp.recievedby ? `· ${cp.recievedby}` : ''}
                        </small>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {order.status !== 'Delivered' && (
              <div className="tcs-modal__footer">
                <button
                  type="button"
                  className="tcs-modal-btn tcs-modal-btn--danger"
                  onClick={handleCancelPickup}
                  disabled={cancelling}
                >
                  <XCircle size={14} />
                  <span>{cancelling ? 'Cancelling...' : 'Cancel TCS Pickup'}</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <form className="tcs-book-form" onSubmit={handleBookRider}>
            {!costCenterCode && (
              <div className="tcs-cc-notice">
                <AlertTriangle size={14} />
                <span>
                  No custom Cost Center saved yet — booking will use default Cost Center (`TRF-01`). You can register your warehouse in Store Settings.
                </span>
              </div>
            )}

            <div className="tcs-book-grid">
              <label className="tcs-book-field">
                <span>Weight in KG (min 0.5)</span>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={weightinkg}
                  onChange={(e) => setWeightinkg(e.target.value)}
                />
              </label>

              <label className="tcs-book-field">
                <span>Parcel Pieces (`pieces`)</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={pieces}
                  onChange={(e) => setPieces(e.target.value)}
                />
              </label>

              <label className="tcs-book-field tcs-book-field--full">
                <span>TCS Service Code (`servicecode`)</span>
                <select
                  value={servicecode}
                  onChange={(e) => setServicecode(e.target.value)}
                >
                  {SERVICE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="tcs-book-field tcs-book-field--full">
                <span>Dispatch Remarks (`remarks`)</span>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </label>
            </div>

            <label className="tcs-fragile-check">
              <input
                type="checkbox"
                checked={fragile}
                onChange={(e) => setFragile(e.target.checked)}
              />
              <Package size={14} />
              <span>Mark shipment as Fragile (`fragile: true`)</span>
            </label>

            <div className="tcs-modal__footer">
              <button type="button" className="tcs-modal-btn tcs-modal-btn--ghost" onClick={onClose}>
                Cancel
              </button>
              <button
                type="submit"
                className="tcs-modal-btn tcs-modal-btn--orange"
                disabled={submitting}
              >
                {submitting ? <Loader2 size={14} className="tcs-modal-spin" /> : <Truck size={14} />}
                <span>{submitting ? 'Booking Rider...' : 'Book TCS Rider & Generate CN'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
