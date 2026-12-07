import React, { useState, useEffect } from 'react';
import {
  X,
  Search,
  PackageCheck,
  Box,
  Truck,
  MapPin,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import './TrackingModal.css';

const STEP_ICONS = [PackageCheck, Box, Truck, MapPin];

export const TrackingModal = ({
  isOpen,
  onClose,
  orders,
  initialTrackingId,
  onLookupOrder,
  onOpenTcsTracking,
}) => {
  const defaultOrder = orders[0] || null;
  const [trackingInput, setTrackingInput] = useState(defaultOrder?.trackingId || '');
  const [selectedOrder, setSelectedOrder] = useState(defaultOrder);
  const [notFoundId, setNotFoundId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialTrackingId) {
      const match = orders.find(
        (o) => o.trackingId.toUpperCase() === initialTrackingId.toUpperCase()
      );
      setTrackingInput(initialTrackingId);
      setSelectedOrder(match || defaultOrder);
      setNotFoundId('');
    } else if (!selectedOrder && defaultOrder) {
      setTrackingInput(defaultOrder.trackingId);
      setSelectedOrder(defaultOrder);
    }
  }, [isOpen, initialTrackingId, orders, defaultOrder, selectedOrder]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLookup = async (idToFind) => {
    const normalized = idToFind.trim().toUpperCase();
    setTrackingInput(normalized);
    setIsLoading(true);

    try {
      const found = await onLookupOrder(normalized);
      if (found) {
        setSelectedOrder(found);
        setNotFoundId('');
      } else {
        setSelectedOrder(null);
        setNotFoundId(normalized);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (trackingInput.trim()) {
      handleLookup(trackingInput);
    }
  };

  return (
    <div className="tracking-modal__backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="tracking-modal" onClick={(e) => e.stopPropagation()}>
        <div className="tracking-modal__header">
          <div>
            <span className="tracking-modal__eyebrow">Real-Time Courier Sync</span>
            <h2 className="tracking-modal__title">Track Your Trusify Parcel</h2>
          </div>
          <button
            type="button"
            className="tracking-modal__close"
            onClick={onClose}
            aria-label="Close order tracker"
          >
            <X size={20} />
          </button>
        </div>

        <form className="tracking-modal__search" onSubmit={handleSubmit}>
          <div className="tracking-modal__input-wrap">
            <Search size={17} className="tracking-modal__search-icon" />
            <input
              type="text"
              className="tracking-modal__input"
              placeholder="Enter Tracking ID (e.g. TRK-98421)"
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value)}
            />
          </div>
          <button type="submit" className="tracking-modal__submit" disabled={isLoading}>
            {isLoading ? 'Locating...' : 'Locate Parcel'}
          </button>
        </form>

        {orders.length > 0 && (
          <div className="tracking-modal__chips">
            <span className="tracking-modal__chips-label">Recent orders:</span>
            {orders.slice(0, 5).map((order) => (
              <button
                key={order.trackingId}
                type="button"
                className={`tracking-modal__chip ${
                  selectedOrder?.trackingId === order.trackingId
                    ? 'tracking-modal__chip--active'
                    : ''
                }`}
                onClick={() => handleLookup(order.trackingId)}
              >
                {order.trackingId}
              </button>
            ))}
          </div>
        )}

        {selectedOrder ? (
          <div className="tracking-modal__result">
            <div className="tracking-modal__summary">
              <div className="tracking-modal__summary-main">
                <div className="tracking-modal__id-row">
                  <span className="tracking-modal__id">{selectedOrder.trackingId}</span>
                  <span className="tracking-modal__verified">
                    <ShieldCheck size={13} />
                    <span>{selectedOrder.vendorName}</span>
                  </span>
                  {(selectedOrder.tcsReverseCn || selectedOrder.tcsConsignmentNumber) && (
                    <button
                      type="button"
                      className="tracking-modal__tcs-btn"
                      onClick={() =>
                        onOpenTcsTracking?.(
                          selectedOrder.tcsReverseCn || selectedOrder.tcsConsignmentNumber
                        )
                      }
                    >
                      <Truck size={12} />
                      <span>
                        Live TCS CN: {selectedOrder.tcsReverseCn || selectedOrder.tcsConsignmentNumber}
                      </span>
                    </button>
                  )}
                </div>
                <p className="tracking-modal__item">{selectedOrder.itemSummary}</p>
              </div>
              <div className="tracking-modal__eta-box">
                <span className="tracking-modal__eta-label">Estimated Arrival</span>
                <span className="tracking-modal__eta-value">{selectedOrder.eta}</span>
                <span className="tracking-modal__courier">{selectedOrder.courier}</span>
              </div>
            </div>

            <div className="tracking-timeline">
              {selectedOrder.steps.map((step, index) => {
                const Icon = STEP_ICONS[index] || PackageCheck;
                const isCompleted = index < selectedOrder.currentStepIndex;
                const isCurrent = index === selectedOrder.currentStepIndex;
                const stateClass = isCompleted
                  ? 'tracking-step--done'
                  : isCurrent
                    ? 'tracking-step--active'
                    : 'tracking-step--pending';

                return (
                  <div key={step.title} className={`tracking-step ${stateClass}`}>
                    <div className="tracking-step__rail">
                      <div className="tracking-step__node">
                        {isCompleted ? <CheckCircle2 size={16} /> : <Icon size={16} />}
                      </div>
                      {index < selectedOrder.steps.length - 1 && (
                        <div className="tracking-step__line" />
                      )}
                    </div>
                    <div className="tracking-step__content">
                      <div className="tracking-step__top">
                        <h4 className="tracking-step__title">{step.title}</h4>
                        <span className="tracking-step__time">
                          <Clock size={12} />
                          <span>{step.time}</span>
                        </span>
                      </div>
                      <p className="tracking-step__detail">{step.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="tracking-modal__empty">
            <p className="tracking-modal__empty-title">
              {notFoundId
                ? `No parcel found for "${notFoundId}"`
                : 'Enter a Tracking ID to locate your parcel'}
            </p>
            <p className="tracking-modal__empty-sub">
              {notFoundId
                ? 'Verify the tracking number (e.g. TRK-XXXXXX-PK) and try again.'
                : 'Your recent Trusify shipments will also appear here once placed.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
