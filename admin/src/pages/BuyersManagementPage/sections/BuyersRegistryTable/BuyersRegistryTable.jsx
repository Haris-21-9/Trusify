import {
  MessageCircle,
  ShieldCheck,
  ShieldAlert,
  Star,
  RotateCcw,
  ArrowRight,
  Users,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { formatCurrencyPKR, getInitials } from '../../../../utils/formatters';
import './BuyersRegistryTable.css';

const formatDateShort = (isoDate) => {
  if (!isoDate) return '—';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export default function BuyersRegistryTable({
  buyers = [],
  onInspectBuyer,
  onDeleteBuyer,
}) {
  return (
    <div className="buyers-table-wrap">
      <table className="buyers-table">
        <thead>
          <tr>
            <th>Buyer Identity</th>
            <th>Email &amp; Phone</th>
            <th>Verification</th>
            <th>Orders &amp; Items</th>
            <th>Total Spend</th>
            <th>Returns</th>
            <th>Avg Rating</th>
            <th>Product Ledger</th>
          </tr>
        </thead>
        <tbody>
          {buyers.length === 0 ? (
            <tr>
              <td colSpan="8" className="buyers-table__empty">
                <Users size={22} />
                <span>No registered buyers match your current filter selection.</span>
              </td>
            </tr>
          ) : (
            buyers.map((buyer) => {
              const verified = Boolean(buyer.isEmailVerified || buyer.isWhatsAppVerified);
              const avgRating = buyer.averageRatingGiven;
              const returnedCount = Number(buyer.totalReturnedItems || 0);

              return (
                <tr key={buyer._id} className="buyers-table__row">
                  <td>
                    <div className="buyer-id-cell">
                      <div className="buyer-id-cell__avatar" aria-hidden="true">
                        {getInitials(buyer.name, 'BY')}
                      </div>
                      <div className="buyer-id-cell__meta">
                        <strong className="buyer-id-cell__name">{buyer.name}</strong>
                        <span className="buyer-id-cell__date">
                          Joined {formatDateShort(buyer.registeredAt || buyer.createdAt)} ·{' '}
                          <span className={`buyer-visit-tag ${buyer.isFirstTimeVisitor ? 'is-first' : 'is-repeat'}`}>
                            {buyer.isFirstTimeVisitor
                              ? 'First-Time Visitor'
                              : `Returning (${buyer.visitCount || 2} visits)`}
                          </span>
                        </span>
                      </div>
                    </div>
                  </td>

                  <td>
                    <div className="buyer-contact-cell">
                      <span className="buyer-contact-cell__email">{buyer.email || '—'}</span>
                      <span className="buyer-contact-cell__wa tabular-nums">
                        <MessageCircle size={12} />
                        <span>{buyer.whatsappNumber || buyer.phone || 'Not provided'}</span>
                      </span>
                    </div>
                  </td>

                  <td>
                    {verified ? (
                      <span className="buyer-verify-pill buyer-verify-pill--verified">
                        <ShieldCheck size={13} />
                        <span>✓ Email Verified</span>
                      </span>
                    ) : (
                      <span className="buyer-verify-pill buyer-verify-pill--unverified">
                        <ShieldAlert size={13} />
                        <span>Pending OTP</span>
                      </span>
                    )}
                  </td>

                  <td>
                    <div className="buyer-orders-cell tabular-nums">
                      <strong>{buyer.totalOrders ?? 0} orders</strong>
                      <span>
                        <ShoppingBag size={11} />
                        <span>{buyer.totalItemsPurchased ?? 0} items</span>
                      </span>
                    </div>
                  </td>

                  <td>
                    <strong className="buyer-spend tabular-nums">
                      {formatCurrencyPKR(buyer.totalSpentPKR || 0)}
                    </strong>
                  </td>

                  <td>
                    <span
                      className={`buyer-returns-pill tabular-nums ${
                        returnedCount > 0 ? 'is-flagged' : ''
                      }`}
                    >
                      <RotateCcw size={12} />
                      <span>{returnedCount}</span>
                    </span>
                  </td>

                  <td>
                    {avgRating !== null && avgRating !== undefined ? (
                      <div className="buyer-rating-cell tabular-nums">
                        <Star size={13} fill="currentColor" className="buyer-rating-star" />
                        <strong>{Number(avgRating).toFixed(1)}</strong>
                        <span>({buyer.totalRatedItems || 0})</span>
                      </div>
                    ) : (
                      <span className="buyer-rating-empty">No ratings</span>
                    )}
                  </td>

                  <td>
                    <div className="buyer-actions-cell">
                      <button
                        type="button"
                        className="buyer-inspect-btn"
                        onClick={() => onInspectBuyer(buyer)}
                      >
                        <span>Inspect Products</span>
                        <ArrowRight size={14} />
                      </button>
                      {onDeleteBuyer && (
                        <button
                          type="button"
                          className="buyer-delete-btn"
                          onClick={() => onDeleteBuyer(buyer)}
                          title="Permanently delete buyer & cascading records"
                          aria-label={`Delete ${buyer.name}`}
                        >
                          <Trash2 size={14} />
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
