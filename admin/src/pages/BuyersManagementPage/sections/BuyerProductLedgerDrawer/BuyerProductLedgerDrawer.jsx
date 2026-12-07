import { useState, useEffect } from 'react';
import {
  X,
  MessageCircle,
  ShieldCheck,
  ShieldAlert,
  ShoppingBag,
  Wallet,
  RotateCcw,
  Star,
  Store,
  Package,
  Calendar,
  AlertTriangle,
} from 'lucide-react';
import { formatCurrencyPKR, getInitials } from '../../../../utils/formatters';
import './BuyerProductLedgerDrawer.css';

const LEDGER_TABS = [
  { id: 'all', label: 'All Products' },
  { id: 'purchased', label: 'Purchased' },
  { id: 'returned', label: 'Returned' },
  { id: 'rated', label: 'Rated' },
];

const formatDateTime = (isoDate) => {
  if (!isoDate) return '—';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const getStatusToneClass = (status) => {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'delivered') return 'delivered';
  if (normalized === 'returned' || normalized === 'cancelled') return 'returned';
  if (normalized === 'shipped' || normalized === 'out for delivery') return 'shipped';
  return 'pending';
};

export default function BuyerProductLedgerDrawer({ buyer, onClose }) {
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    setActiveTab('all');
  }, [buyer?._id]);

  useEffect(() => {
    if (!buyer) return undefined;
    const handleEsc = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [buyer, onClose]);

  if (!buyer) return null;

  const history = Array.isArray(buyer.productHistory) ? buyer.productHistory : [];
  const filteredHistory = history.filter((item) => {
    if (activeTab === 'purchased') return Number(item.quantityPurchased || 0) > 0;
    if (activeTab === 'returned') {
      return item.purchaseStatus === 'Returned' || Boolean(item.returnRequested);
    }
    if (activeTab === 'rated') return item.ratingGiven !== null && item.ratingGiven !== undefined;
    return true;
  });

  return (
    <div
      className="buyer-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Product activity for ${buyer.name}`}
      onClick={onClose}
    >
      <aside className="buyer-drawer" onClick={(e) => e.stopPropagation()}>
        <header className="buyer-drawer__header">
          <div className="buyer-drawer__identity">
            <div className="buyer-drawer__avatar">{getInitials(buyer.name, 'BY')}</div>
            <div className="buyer-drawer__title-block">
              <div className="buyer-drawer__title-row">
                <h2 className="buyer-drawer__title">{buyer.name}</h2>
                {buyer.isWhatsAppVerified ? (
                  <span className="buyer-drawer__verified-pill">
                    <ShieldCheck size={12} />
                    <span>WhatsApp 2FA Verified</span>
                  </span>
                ) : (
                  <span className="buyer-drawer__unverified-pill">
                    <ShieldAlert size={12} />
                    <span>Unverified</span>
                  </span>
                )}
              </div>
              <p className="buyer-drawer__meta">
                <span>{buyer.email}</span>
                <span>•</span>
                <span className="buyer-drawer__wa-text">
                  <MessageCircle size={12} />
                  <span>{buyer.whatsappNumber || buyer.phone || 'No WhatsApp'}</span>
                </span>
              </p>
              <span className="buyer-drawer__joined">
                <Calendar size={11} />
                <span>Registered {formatDateTime(buyer.registeredAt || buyer.createdAt)}</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            className="buyer-drawer__close"
            onClick={onClose}
            aria-label="Close buyer ledger"
          >
            <X size={18} />
          </button>
        </header>

        <div className="buyer-drawer__body">
          <div className="buyer-drawer__kpis">
            <div className="buyer-drawer__kpi">
              <span className="buyer-drawer__kpi-label">
                <ShoppingBag size={13} /> Orders
              </span>
              <strong className="tabular-nums">{buyer.totalOrders ?? 0}</strong>
            </div>
            <div className="buyer-drawer__kpi">
              <span className="buyer-drawer__kpi-label">
                <Wallet size={13} /> Total Spend
              </span>
              <strong className="tabular-nums">
                {formatCurrencyPKR(buyer.totalSpentPKR || 0)}
              </strong>
            </div>
            <div className="buyer-drawer__kpi">
              <span className="buyer-drawer__kpi-label">
                <RotateCcw size={13} /> Returned
              </span>
              <strong className="tabular-nums">{buyer.totalReturnedItems ?? 0}</strong>
            </div>
            <div className="buyer-drawer__kpi">
              <span className="buyer-drawer__kpi-label">
                <Star size={13} /> Avg Rating
              </span>
              <strong className="tabular-nums">
                {buyer.averageRatingGiven !== null && buyer.averageRatingGiven !== undefined
                  ? `${Number(buyer.averageRatingGiven).toFixed(1)} ★`
                  : '—'}
              </strong>
            </div>
          </div>

          <div className="buyer-drawer__tabs-row">
            <h3 className="buyer-drawer__section-title">
              Product-by-Product Activity ({filteredHistory.length})
            </h3>
            <div className="buyer-drawer__tabs" role="tablist">
              {LEDGER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={`buyer-drawer__tab ${
                    activeTab === tab.id ? 'is-active' : ''
                  }`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="buyer-drawer__ledger-list">
            {filteredHistory.length === 0 ? (
              <div className="buyer-drawer__empty">
                <Package size={24} />
                <p>No product interactions recorded for this filter.</p>
              </div>
            ) : (
              filteredHistory.map((item) => {
                const statusClass = getStatusToneClass(item.purchaseStatus);
                const hasRating =
                  item.ratingGiven !== null && item.ratingGiven !== undefined;
                const isReturned =
                  item.purchaseStatus === 'Returned' || Boolean(item.returnRequested);

                return (
                  <article key={item.entryId} className="buyer-ledger-card">
                    <div className="buyer-ledger-card__top">
                      <div className="buyer-ledger-card__thumb-wrap">
                        {item.productImage ? (
                          <img
                            src={item.productImage}
                            alt={item.productTitle}
                            className="buyer-ledger-card__thumb"
                          />
                        ) : (
                          <Package size={18} className="buyer-ledger-card__thumb-icon" />
                        )}
                      </div>

                      <div className="buyer-ledger-card__main">
                        <div className="buyer-ledger-card__title-row">
                          <h4 className="buyer-ledger-card__title">{item.productTitle}</h4>
                          <span
                            className={`buyer-ledger-card__status buyer-ledger-card__status--${statusClass}`}
                          >
                            {item.purchaseStatus}
                          </span>
                        </div>

                        <div className="buyer-ledger-card__meta">
                          <span className="buyer-ledger-card__vendor">
                            <Store size={12} />
                            <span>{item.vendorStoreName}</span>
                          </span>
                          {item.trackingNumber && (
                            <span className="buyer-ledger-card__trk tabular-nums">
                              {item.trackingNumber}
                            </span>
                          )}
                          <span>{formatDateTime(item.purchasedAt)}</span>
                        </div>

                        <div className="buyer-ledger-card__pricing tabular-nums">
                          <span>Qty: {item.quantityPurchased ?? 0}</span>
                          <strong>{formatCurrencyPKR(item.pricePaid || 0)}</strong>
                        </div>
                      </div>
                    </div>

                    {isReturned && (
                      <div className="buyer-ledger-card__return-box">
                        <AlertTriangle size={14} />
                        <div>
                          <strong>
                            Return ({item.returnStatus || 'Requested'}):
                          </strong>{' '}
                          <span>{item.returnReason || 'Return requested by buyer'}</span>
                        </div>
                      </div>
                    )}

                    {hasRating && (
                      <div className="buyer-ledger-card__review-box">
                        <div className="buyer-ledger-card__review-head">
                          <div className="buyer-ledger-card__stars" aria-label={`Rated ${item.ratingGiven} out of 5`}>
                            {[1, 2, 3, 4, 5].map((starNum) => (
                              <Star
                                key={starNum}
                                size={13}
                                fill={starNum <= item.ratingGiven ? 'currentColor' : 'none'}
                                className={
                                  starNum <= item.ratingGiven
                                    ? 'buyer-ledger-star is-filled'
                                    : 'buyer-ledger-star'
                                }
                              />
                            ))}
                            <strong>{item.ratingGiven}/5</strong>
                          </div>
                          {item.emotionTag && (
                            <span className="buyer-ledger-card__emotion">
                              {item.emotionTag}
                            </span>
                          )}
                        </div>
                        {item.reviewComment && (
                          <p className="buyer-ledger-card__comment">
                            &ldquo;{item.reviewComment}&rdquo;
                          </p>
                        )}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
