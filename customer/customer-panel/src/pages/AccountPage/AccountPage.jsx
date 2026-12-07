import React, { useState, useEffect, useMemo } from 'react';
import {
  User,
  MapPin,
  CreditCard,
  Wallet,
  Package,
  RotateCcw,
  XCircle,
  Star,
  Heart,
  Store,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  ArrowLeft,
  Check,
  Truck,
  Ban,
} from 'lucide-react';
import {
  fetchAccountOverview,
  updateBuyerProfile,
  toggleFollowVendor,
  cancelSubOrder,
  requestSubOrderReturn,
  submitCustomerReview,
} from '../../services/api.js';
import { formatPKR } from '../../utils/formatters.js';
import './AccountPage.css';

const SIDEBAR_GROUPS = [
  {
    key: 'manage',
    label: 'Manage My Account',
    children: [
      { key: 'profile', label: 'My Profile' },
      { key: 'address', label: 'Address Book' },
      { key: 'payments', label: 'My Payment Options' },
      { key: 'wallet', label: 'Trusify Wallet' },
    ],
  },
  {
    key: 'orders',
    label: 'My Orders',
    children: [
      { key: 'returns', label: 'My Returns' },
      { key: 'cancellations', label: 'My Cancellations' },
    ],
  },
  {
    key: 'reviews',
    label: 'My Reviews',
    children: [],
  },
  {
    key: 'wishlist',
    label: 'My Wishlist & Followed Stores',
    children: [],
  },
];

const maskEmail = (email = '') => {
  const clean = String(email).trim();
  const atIndex = clean.indexOf('@');
  if (atIndex <= 2) return clean;
  const prefix = clean.slice(0, 2);
  const domain = clean.slice(atIndex);
  return `${prefix}${'*'.repeat(Math.min(10, Math.max(4, atIndex - 2)))}${domain}`;
};

const formatDateShort = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-GB');
};

const emptyAddressFromUser = (addr = {}, fallbackName = '', fallbackPhone = '') => ({
  fullName: addr.fullName || fallbackName || '',
  street: addr.street || '',
  city: addr.city || '',
  province: addr.province || '',
  postalCode: addr.postalCode || '',
  country: addr.country || 'Pakistan',
  phone: addr.phone || fallbackPhone || '',
});

export const AccountPage = ({
  activeTab = 'manage',
  onSelectTab,
  currentUser,
  onUserUpdated,
  allProducts = [],
  wishlist = [],
  onToggleWishlist,
  onAddToCart,
  onOpenTracking,
  onOpenTcsTracking,
  onFilterByVendor,
  onBackToStore,
  onToast,
}) => {
  const [overview, setOverview] = useState({
    user: currentUser,
    orders: [],
    returns: [],
    reviews: [],
    verifiedStores: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    phone: '',
    marketingEmails: false,
  });

  // Address forms state
  const [shippingForm, setShippingForm] = useState(() => emptyAddressFromUser());
  const [billingForm, setBillingForm] = useState(() => emptyAddressFromUser());

  // Payment preferences form state
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [paymentNote, setPaymentNote] = useState('');

  // Orders & Reviews interactive states
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [actionOrder, setActionOrder] = useState(null);
  const [actionMode, setActionMode] = useState(''); // 'cancel' | 'return'
  const [actionReasonCategory, setActionReasonCategory] = useState('Delivery Timeline');
  const [actionReasonText, setActionReasonText] = useState('');

  const [reviewDraft, setReviewDraft] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const syncFormsFromUser = (u) => {
    if (!u) return;
    setProfileForm({
      name: u.name || '',
      email: u.email || '',
      phone: u.phone || u.whatsappNumber || '',
      marketingEmails: Boolean(u.marketingEmails),
    });
    const fallbackPhone = u.phone || u.whatsappNumber || '';
    setShippingForm(emptyAddressFromUser(u.address, u.name, fallbackPhone));
    setBillingForm(
      emptyAddressFromUser(
        u.billingAddress?.street ? u.billingAddress : u.address,
        u.name,
        fallbackPhone
      )
    );
    setPaymentMethod(u.paymentPreferences?.defaultMethod || 'COD');
    setPaymentNote(u.paymentPreferences?.savedNote || '');
  };

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await fetchAccountOverview();
      if (res?.success) {
        setOverview({
          user: res.user || currentUser,
          orders: Array.isArray(res.orders) ? res.orders : [],
          returns: Array.isArray(res.returns) ? res.returns : [],
          reviews: Array.isArray(res.reviews) ? res.reviews : [],
          verifiedStores: Array.isArray(res.verifiedStores) ? res.verifiedStores : [],
        });
        if (res.user) {
          syncFormsFromUser(res.user);
          onUserUpdated?.(res.user);
        }
      }
    } catch (err) {
      onToast?.(err.message || 'Unable to load account details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    syncFormsFromUser(currentUser);
    loadOverview();
  }, [currentUser?._id]);

  const user = overview.user || currentUser || {};

  // Flatten MasterOrders -> SubOrders for Daraz-style order tables
  const allSubOrders = useMemo(() => {
    const list = [];
    for (const master of overview.orders) {
      const subs = Array.isArray(master.subOrderIds) ? master.subOrderIds : [];
      for (const sub of subs) {
        if (!sub) continue;
        list.push({
          ...sub,
          masterOrderNumber: master.orderNumber,
          placedAt: sub.createdAt || master.createdAt,
          paymentMethod: master.paymentMethod || 'COD',
        });
      }
    }
    return list;
  }, [overview.orders]);

  const cancelledSubOrders = useMemo(
    () => allSubOrders.filter((s) => s.status === 'Cancelled'),
    [allSubOrders]
  );

  const deliveredPendingReviewItems = useMemo(() => {
    const reviewedProductIds = new Set(
      overview.reviews.map((r) => String(r.productId?._id || r.productId || ''))
    );
    const pending = [];
    for (const sub of allSubOrders) {
      if (sub.status !== 'Delivered') continue;
      for (const item of sub.items || []) {
        const pid = String(item.productId || '');
        if (!pid || reviewedProductIds.has(pid)) continue;
        pending.push({
          subOrderId: sub._id,
          trackingNumber: sub.trackingNumber,
          productId: pid,
          title: item.title,
          imageUrl: item.imageUrl,
          unitPrice: item.unitPrice,
          sellerName: sub.sellerId?.storeName || sub.sellerName || 'Verified Vendor',
          placedAt: sub.placedAt,
        });
      }
    }
    return pending;
  }, [allSubOrders, overview.reviews]);

  const wishlistProducts = useMemo(() => {
    const set = new Set(wishlist.map((id) => String(id)));
    return allProducts.filter((p) => set.has(String(p._id || p.id)));
  }, [allProducts, wishlist]);

  const followedStoreIds = useMemo(() => {
    const list = Array.isArray(user.followedStores) ? user.followedStores : [];
    return new Set(list.map((s) => String(s._id || s)));
  }, [user.followedStores]);

  const handleToggleMarketing = async (checked) => {
    setProfileForm((prev) => ({ ...prev, marketingEmails: checked }));
    try {
      const res = await updateBuyerProfile({ marketingEmails: checked });
      if (res?.user) {
        setOverview((prev) => ({ ...prev, user: { ...prev.user, ...res.user } }));
        onUserUpdated?.(res.user);
      }
      onToast?.(checked ? 'Subscribed to marketing updates' : 'Marketing email preference saved');
    } catch (err) {
      onToast?.(err.message || 'Failed to update preference.');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateBuyerProfile({
        name: profileForm.name,
        email: profileForm.email,
        phone: profileForm.phone,
        marketingEmails: profileForm.marketingEmails,
      });
      if (res?.user) {
        setOverview((prev) => ({ ...prev, user: { ...prev.user, ...res.user } }));
        onUserUpdated?.(res.user);
      }
      onToast?.('Personal profile updated successfully');
      onSelectTab('manage');
    } catch (err) {
      onToast?.(err.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAddresses = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateBuyerProfile({
        address: shippingForm,
        billingAddress: billingForm,
      });
      if (res?.user) {
        setOverview((prev) => ({ ...prev, user: { ...prev.user, ...res.user } }));
        onUserUpdated?.(res.user);
      }
      onToast?.('Shipping & billing addresses saved');
      onSelectTab('manage');
    } catch (err) {
      onToast?.(err.message || 'Failed to save addresses.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePaymentPreference = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateBuyerProfile({
        paymentPreferences: {
          defaultMethod: paymentMethod,
          savedNote: paymentNote,
        },
      });
      if (res?.user) {
        setOverview((prev) => ({ ...prev, user: { ...prev.user, ...res.user } }));
        onUserUpdated?.(res.user);
      }
      onToast?.(`Default payment option set to ${paymentMethod}`);
    } catch (err) {
      onToast?.(err.message || 'Failed to save payment options.');
    } finally {
      setSaving(false);
    }
  };

  const handleOrderActionSubmit = async (e) => {
    e.preventDefault();
    if (!actionOrder || !actionReasonText.trim()) return;
    setSaving(true);
    try {
      if (actionMode === 'cancel') {
        await cancelSubOrder(actionOrder._id, {
          reasonCategory: actionReasonCategory,
          reason: actionReasonText.trim(),
        });
        onToast?.(`Order ${actionOrder.trackingNumber} cancelled`);
      } else {
        await requestSubOrderReturn(actionOrder._id, {
          reasonCategory: actionReasonCategory,
          reason: actionReasonText.trim(),
        });
        onToast?.(`Return requested for ${actionOrder.trackingNumber}`);
      }
      setActionOrder(null);
      setActionMode('');
      setActionReasonText('');
      await loadOverview();
    } catch (err) {
      onToast?.(err.message || 'Could not update order.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewDraft || !reviewComment.trim()) return;
    setSaving(true);
    try {
      await submitCustomerReview({
        productId: reviewDraft.productId,
        subOrderId: reviewDraft.subOrderId,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      onToast?.('Review submitted — AI Trust Score updated!');
      setReviewDraft(null);
      setReviewComment('');
      setReviewRating(5);
      await loadOverview();
    } catch (err) {
      onToast?.(err.message || 'Failed to submit review.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFollow = async (sellerId) => {
    try {
      const res = await toggleFollowVendor(sellerId);
      if (res?.success) {
        setOverview((prev) => ({
          ...prev,
          user: { ...prev.user, followedStores: res.followedStores },
        }));
        onToast?.(res.following ? 'Added store to Followed Stores' : 'Unfollowed store');
      }
    } catch (err) {
      onToast?.(err.message || 'Failed to update followed stores.');
    }
  };

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'All') return allSubOrders;
    return allSubOrders.filter((s) => s.status === orderStatusFilter);
  }, [allSubOrders, orderStatusFilter]);

  const renderAddressBlock = (heading, addr = {}) => {
    const hasAddress = Boolean(addr.street || addr.city);
    return (
      <div className="account-addr-block">
        <span className="account-addr-block__label">{heading}</span>
        {hasAddress ? (
          <>
            <strong className="account-addr-block__name">
              {addr.fullName || user.name || 'Buyer'}
            </strong>
            <p className="account-addr-block__line">{addr.street || 'Street address pending'}</p>
            <p className="account-addr-block__line">
              {[addr.province, addr.city, addr.country || 'Pakistan'].filter(Boolean).join(' - ')}
            </p>
            <p className="account-addr-block__line">
              {addr.phone || user.phone || user.whatsappNumber || 'Phone not added'}
            </p>
          </>
        ) : (
          <p className="account-addr-block__empty">
            No address saved yet. Click EDIT to set your {heading.toLowerCase()}.
          </p>
        )}
      </div>
    );
  };

  const renderManageOverview = () => (
    <div className="account-section">
      <div className="account-page-header">
        <h1 className="account-page-title">Manage My Account</h1>
        <button type="button" className="account-back-store-btn" onClick={onBackToStore}>
          <ArrowLeft size={15} />
          <span>Continue Shopping</span>
        </button>
      </div>

      <div className="account-overview-grid">
        <div className="account-card">
          <div className="account-card__head">
            <h2>Personal Profile</h2>
            <button
              type="button"
              className="account-inline-action"
              onClick={() => onSelectTab('profile')}
            >
              EDIT
            </button>
          </div>
          <div className="account-profile-summary">
            <p className="account-profile-summary__name">{user.name || 'Buyer'}</p>
            <p className="account-profile-summary__meta">{maskEmail(user.email)}</p>
            {(user.phone || user.whatsappNumber) && (
              <p className="account-profile-summary__meta">
                {user.phone || user.whatsappNumber}
              </p>
            )}
            <label className="account-checkbox">
              <input
                type="checkbox"
                checked={profileForm.marketingEmails}
                onChange={(e) => handleToggleMarketing(e.target.checked)}
              />
              <span>Receive marketing emails</span>
            </label>
          </div>
        </div>

        <div className="account-card">
          <div className="account-card__head">
            <h2>Address Book</h2>
            <button
              type="button"
              className="account-inline-action"
              onClick={() => onSelectTab('address')}
            >
              EDIT
            </button>
          </div>
          <div className="account-address-columns">
            {renderAddressBlock('DEFAULT SHIPPING ADDRESS', user.address)}
            {renderAddressBlock(
              'DEFAULT BILLING ADDRESS',
              user.billingAddress?.street ? user.billingAddress : user.address
            )}
          </div>
        </div>
      </div>

      <div className="account-card account-orders-card">
        <div className="account-card__head">
          <h2>Recent Orders</h2>
          {allSubOrders.length > 0 && (
            <button
              type="button"
              className="account-inline-action"
              onClick={() => onSelectTab('orders')}
            >
              VIEW ALL
            </button>
          )}
        </div>

        {loading ? (
          <div className="account-empty">Loading your recent orders...</div>
        ) : allSubOrders.length === 0 ? (
          <div className="account-empty">
            <p>You have not placed any orders yet.</p>
            <button type="button" className="account-primary-btn" onClick={onBackToStore}>
              Explore Marketplace Deals
            </button>
          </div>
        ) : (
          <div className="account-table-wrap">
            <table className="account-orders-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Placed On</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {allSubOrders.slice(0, 5).map((sub) => (
                  <tr key={sub._id}>
                    <td className="account-orders-table__id">{sub.trackingNumber}</td>
                    <td>{formatDateShort(sub.placedAt)}</td>
                    <td>
                      <div className="account-orders-table__items">
                        {(sub.items || []).slice(0, 3).map((item, idx) =>
                          item.imageUrl ? (
                            <img
                              key={`${sub._id}-${idx}`}
                              src={item.imageUrl}
                              alt={item.title}
                              className="account-orders-table__thumb"
                            />
                          ) : (
                            <span
                              key={`${sub._id}-${idx}`}
                              className="account-orders-table__thumb-fallback"
                            >
                              <Package size={15} />
                            </span>
                          )
                        )}
                      </div>
                    </td>
                    <td className="account-orders-table__total">{formatPKR(sub.subtotal)}</td>
                    <td className="account-orders-table__action">
                      <button
                        type="button"
                        className="account-inline-action"
                        onClick={() =>
                          onOpenTracking
                            ? onOpenTracking(sub.trackingNumber)
                            : onSelectTab('orders')
                        }
                      >
                        MANAGE
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  const renderProfilePage = () => (
    <div className="account-section">
      <h1 className="account-page-title">My Profile</h1>
      <form className="account-card account-form" onSubmit={handleSaveProfile}>
        <div className="account-form-grid">
          <div className="account-field">
            <label htmlFor="buyer-name">Full Name</label>
            <input
              id="buyer-name"
              type="text"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="account-field">
            <label htmlFor="buyer-email">Email Address</label>
            <input
              id="buyer-email"
              type="email"
              required
              value={profileForm.email}
              onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
            />
          </div>
          <div className="account-field">
            <label htmlFor="buyer-phone">Mobile / WhatsApp Number</label>
            <input
              id="buyer-phone"
              type="text"
              placeholder="+92 300 0000000"
              value={profileForm.phone}
              onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>
          <div className="account-field account-field--status">
            <span className="account-field__label">Verification Status</span>
            <div className="account-verified-row">
              <ShieldCheck size={16} />
              <span>
                {user.isWhatsAppVerified
                  ? 'WhatsApp 2FA Verified Buyer'
                  : 'Standard Buyer Account'}
              </span>
            </div>
          </div>
        </div>
        <label className="account-checkbox">
          <input
            type="checkbox"
            checked={profileForm.marketingEmails}
            onChange={(e) =>
              setProfileForm((p) => ({ ...p, marketingEmails: e.target.checked }))
            }
          />
          <span>Receive curated flash-drop and trusted vendor deal alerts</span>
        </label>
        <div className="account-form-actions">
          <button type="submit" className="account-primary-btn" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );

  const renderAddressPage = () => (
    <div className="account-section">
      <h1 className="account-page-title">Address Book</h1>
      <form className="account-card account-form" onSubmit={handleSaveAddresses}>
        <div className="account-dual-forms">
          <div className="account-subform">
            <h3>Default Shipping Address</h3>
            <div className="account-field">
              <label>Recipient Name</label>
              <input
                type="text"
                value={shippingForm.fullName}
                onChange={(e) => setShippingForm((s) => ({ ...s, fullName: e.target.value }))}
              />
            </div>
            <div className="account-field">
              <label>Street / House / Colony</label>
              <input
                type="text"
                placeholder="House #, Street, Area"
                value={shippingForm.street}
                onChange={(e) => setShippingForm((s) => ({ ...s, street: e.target.value }))}
              />
            </div>
            <div className="account-form-grid">
              <div className="account-field">
                <label>City</label>
                <input
                  type="text"
                  value={shippingForm.city}
                  onChange={(e) => setShippingForm((s) => ({ ...s, city: e.target.value }))}
                />
              </div>
              <div className="account-field">
                <label>Province</label>
                <input
                  type="text"
                  value={shippingForm.province}
                  onChange={(e) => setShippingForm((s) => ({ ...s, province: e.target.value }))}
                />
              </div>
            </div>
            <div className="account-field">
              <label>Contact Phone</label>
              <input
                type="text"
                value={shippingForm.phone}
                onChange={(e) => setShippingForm((s) => ({ ...s, phone: e.target.value }))}
              />
            </div>
          </div>

          <div className="account-subform">
            <div className="account-subform__head">
              <h3>Default Billing Address</h3>
              <button
                type="button"
                className="account-inline-action"
                onClick={() => setBillingForm({ ...shippingForm })}
              >
                COPY SHIPPING
              </button>
            </div>
            <div className="account-field">
              <label>Billing Name</label>
              <input
                type="text"
                value={billingForm.fullName}
                onChange={(e) => setBillingForm((b) => ({ ...b, fullName: e.target.value }))}
              />
            </div>
            <div className="account-field">
              <label>Street / House / Colony</label>
              <input
                type="text"
                placeholder="House #, Street, Area"
                value={billingForm.street}
                onChange={(e) => setBillingForm((b) => ({ ...b, street: e.target.value }))}
              />
            </div>
            <div className="account-form-grid">
              <div className="account-field">
                <label>City</label>
                <input
                  type="text"
                  value={billingForm.city}
                  onChange={(e) => setBillingForm((b) => ({ ...b, city: e.target.value }))}
                />
              </div>
              <div className="account-field">
                <label>Province</label>
                <input
                  type="text"
                  value={billingForm.province}
                  onChange={(e) => setBillingForm((b) => ({ ...b, province: e.target.value }))}
                />
              </div>
            </div>
            <div className="account-field">
              <label>Contact Phone</label>
              <input
                type="text"
                value={billingForm.phone}
                onChange={(e) => setBillingForm((b) => ({ ...b, phone: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <div className="account-form-actions">
          <button type="submit" className="account-primary-btn" disabled={saving}>
            {saving ? 'Saving...' : 'Save Addresses'}
          </button>
        </div>
      </form>
    </div>
  );

  const renderPaymentsPage = () => (
    <div className="account-section">
      <h1 className="account-page-title">My Payment Options</h1>
      <form className="account-card account-form" onSubmit={handleSavePaymentPreference}>
        <p className="account-subcopy">
          Select your preferred default checkout option across multi-vendor Trusify carts.
        </p>
        <div className="account-payment-options">
          {[
            {
              id: 'COD',
              title: 'Cash on Delivery (COD)',
              desc: 'Pay in PKR upon courier parcel delivery with OTP verification.',
            },
            {
              id: 'Escrow Pay',
              title: 'Trusify 14-Day Buyer Escrow',
              desc: 'Funds held securely until courier confirms successful delivery.',
            },
            {
              id: 'Card',
              title: 'Visa / Mastercard Checkout',
              desc: 'Encrypted checkout with zero hidden platform surcharge.',
            },
          ].map((opt) => (
            <label
              key={opt.id}
              className={`account-payment-tile ${
                paymentMethod === opt.id ? 'account-payment-tile--active' : ''
              }`}
            >
              <input
                type="radio"
                name="defaultPaymentMethod"
                value={opt.id}
                checked={paymentMethod === opt.id}
                onChange={() => setPaymentMethod(opt.id)}
              />
              <div>
                <strong>{opt.title}</strong>
                <span>{opt.desc}</span>
              </div>
            </label>
          ))}
        </div>

        <div className="account-field">
          <label htmlFor="payment-note">Delivery / Billing Instruction (Optional)</label>
          <input
            id="payment-note"
            type="text"
            placeholder="e.g. Call on WhatsApp before doorstep COD delivery"
            value={paymentNote}
            onChange={(e) => setPaymentNote(e.target.value)}
          />
        </div>

        <div className="account-form-actions">
          <button type="submit" className="account-primary-btn" disabled={saving}>
            {saving ? 'Saving...' : 'Save Payment Option'}
          </button>
        </div>
      </form>
    </div>
  );

  const renderWalletPage = () => {
    const refundedTotal = overview.returns
      .filter((r) => ['Approved', 'Refunded', 'Completed'].includes(r.status))
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);

    return (
      <div className="account-section">
        <h1 className="account-page-title">Trusify Wallet</h1>
        <div className="account-wallet-stats">
          <div className="account-card account-stat-card">
            <span className="account-stat-card__label">Available Wallet Balance</span>
            <strong className="account-stat-card__value">
              {formatPKR(Number(user.walletBalance || 0) + refundedTotal)}
            </strong>
            <span className="account-stat-card__note">Instant refund credits &amp; escrow releases</span>
          </div>
          <div className="account-card account-stat-card">
            <span className="account-stat-card__label">Total Deal Savings</span>
            <strong className="account-stat-card__value account-stat-card__value--emerald">
              {formatPKR(user.estimatedSavings || 0)}
            </strong>
            <span className="account-stat-card__note">Saved across Flash Drops &amp; bundles</span>
          </div>
          <div className="account-card account-stat-card">
            <span className="account-stat-card__label">Orders Placed</span>
            <strong className="account-stat-card__value">{allSubOrders.length}</strong>
            <span className="account-stat-card__note">Protected by 14-Day Buyer Escrow</span>
          </div>
        </div>

        <div className="account-card">
          <div className="account-card__head">
            <h2>Order &amp; Escrow Activity</h2>
          </div>
          {allSubOrders.length === 0 ? (
            <div className="account-empty">No wallet or order transactions yet.</div>
          ) : (
            <div className="account-table-wrap">
              <table className="account-orders-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Date</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {allSubOrders.map((sub) => (
                    <tr key={sub._id}>
                      <td className="account-orders-table__id">{sub.trackingNumber}</td>
                      <td>{formatDateShort(sub.placedAt)}</td>
                      <td>{sub.paymentMethod}</td>
                      <td>{sub.status}</td>
                      <td className="account-orders-table__total">{formatPKR(sub.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderOrdersListPage = () => (
    <div className="account-section">
      <div className="account-page-header">
        <h1 className="account-page-title">My Orders</h1>
        <div className="account-filter-pills">
          {['All', 'Pending', 'Packed', 'Shipped', 'Delivered', 'Cancelled'].map((status) => (
            <button
              key={status}
              type="button"
              className={`account-pill ${orderStatusFilter === status ? 'account-pill--active' : ''}`}
              onClick={() => setOrderStatusFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {actionOrder && (
        <form className="account-card account-action-form" onSubmit={handleOrderActionSubmit}>
          <h3>
            {actionMode === 'cancel' ? 'Cancel Order' : 'Request Return'} —{' '}
            {actionOrder.trackingNumber}
          </h3>
          <div className="account-form-grid">
            <div className="account-field">
              <label>Reason Category</label>
              <select
                value={actionReasonCategory}
                onChange={(e) => setActionReasonCategory(e.target.value)}
              >
                <option value="Delivery Timeline">Delivery Timeline</option>
                <option value="Changed Mind">Changed Mind</option>
                <option value="Defective Hardware">Defective / Damaged Item</option>
                <option value="Wrong Item">Wrong Item Received</option>
              </select>
            </div>
            <div className="account-field">
              <label>Details</label>
              <input
                type="text"
                required
                placeholder="Explain your reason briefly..."
                value={actionReasonText}
                onChange={(e) => setActionReasonText(e.target.value)}
              />
            </div>
          </div>
          <div className="account-form-actions">
            <button type="submit" className="account-primary-btn" disabled={saving}>
              {saving ? 'Submitting...' : 'Confirm'}
            </button>
            <button
              type="button"
              className="account-secondary-btn"
              onClick={() => {
                setActionOrder(null);
                setActionMode('');
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {filteredOrders.length === 0 ? (
        <div className="account-card account-empty">
          <p>No orders found for &ldquo;{orderStatusFilter}&rdquo;.</p>
          <button type="button" className="account-primary-btn" onClick={onBackToStore}>
            Browse Products
          </button>
        </div>
      ) : (
        <div className="account-order-cards">
          {filteredOrders.map((sub) => (
            <div key={sub._id} className="account-card account-order-card">
              <div className="account-order-card__top">
                <div>
                  <span className="account-order-card__num">{sub.trackingNumber}</span>
                  <span className="account-order-card__date">
                    Placed on {formatDateShort(sub.placedAt)} ·{' '}
                    {sub.sellerId?.storeName || sub.sellerName || 'Verified Seller'}
                  </span>
                </div>
                <span className={`account-status-badge account-status-badge--${sub.status.toLowerCase().replace(/\s+/g, '-')}`}>
                  {sub.status}
                </span>
              </div>

              <div className="account-order-card__items">
                {(sub.items || []).map((item, idx) => (
                  <div key={`${sub._id}-item-${idx}`} className="account-order-item">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.title} className="account-order-item__img" />
                    ) : (
                      <span className="account-order-item__fallback">
                        <Package size={18} />
                      </span>
                    )}
                    <div className="account-order-item__info">
                      <strong>{item.title}</strong>
                      <span>
                        Qty: {item.quantity} × {formatPKR(item.unitPrice)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="account-order-card__footer">
                <div className="account-order-card__total">
                  <span>Subtotal:</span>
                  <strong>{formatPKR(sub.subtotal)}</strong>
                </div>
                <div className="account-order-card__actions">
                  <button
                    type="button"
                    className="account-secondary-btn"
                    onClick={() => onOpenTracking?.(sub.trackingNumber)}
                  >
                    <Truck size={14} />
                    <span>Track Parcel</span>
                  </button>
                  {sub.tcsConsignmentNumber && onOpenTcsTracking && (
                    <button
                      type="button"
                      className="account-secondary-btn"
                      onClick={() => onOpenTcsTracking(sub.tcsConsignmentNumber)}
                    >
                      TCS: {sub.tcsConsignmentNumber}
                    </button>
                  )}
                  {['Pending', 'Packed'].includes(sub.status) && (
                    <button
                      type="button"
                      className="account-danger-btn"
                      onClick={() => {
                        setActionOrder(sub);
                        setActionMode('cancel');
                        setActionReasonCategory('Delivery Timeline');
                        setActionReasonText('');
                      }}
                    >
                      <Ban size={14} />
                      <span>Cancel</span>
                    </button>
                  )}
                  {sub.status === 'Delivered' && (
                    <button
                      type="button"
                      className="account-secondary-btn"
                      onClick={() => {
                        setActionOrder(sub);
                        setActionMode('return');
                        setActionReasonCategory('Defective Hardware');
                        setActionReasonText('');
                      }}
                    >
                      <RotateCcw size={14} />
                      <span>Return</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderReturnsPage = () => (
    <div className="account-section">
      <h1 className="account-page-title">My Returns</h1>
      <div className="account-card">
        {overview.returns.length === 0 ? (
          <div className="account-empty">
            <p>You have no return requests right now.</p>
            <button
              type="button"
              className="account-secondary-btn"
              onClick={() => onSelectTab('orders')}
            >
              View Delivered Orders
            </button>
          </div>
        ) : (
          <div className="account-table-wrap">
            <table className="account-orders-table">
              <thead>
                <tr>
                  <th>Order / Tracking #</th>
                  <th>Vendor</th>
                  <th>Reason</th>
                  <th>Refund Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {overview.returns.map((ret) => (
                  <tr key={ret._id}>
                    <td className="account-orders-table__id">{ret.trackingNumber || ret._id}</td>
                    <td>{ret.sellerId?.storeName || ret.sellerName || 'Verified Seller'}</td>
                    <td>{ret.reason}</td>
                    <td className="account-orders-table__total">{formatPKR(ret.amount || 0)}</td>
                    <td>{ret.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  const renderCancellationsPage = () => (
    <div className="account-section">
      <h1 className="account-page-title">My Cancellations</h1>
      {cancelledSubOrders.length === 0 ? (
        <div className="account-card account-empty">
          <p>You have no cancelled orders.</p>
        </div>
      ) : (
        <div className="account-order-cards">
          {cancelledSubOrders.map((sub) => (
            <div key={sub._id} className="account-card account-order-card">
              <div className="account-order-card__top">
                <div>
                  <span className="account-order-card__num">{sub.trackingNumber}</span>
                  <span className="account-order-card__date">
                    Placed on {formatDateShort(sub.placedAt)} ·{' '}
                    {sub.sellerId?.storeName || sub.sellerName || 'Verified Seller'}
                  </span>
                </div>
                <span className="account-status-badge account-status-badge--cancelled">
                  Cancelled
                </span>
              </div>
              <div className="account-order-card__items">
                {(sub.items || []).map((item, idx) => (
                  <div key={`${sub._id}-c-${idx}`} className="account-order-item">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.title} className="account-order-item__img" />
                    ) : (
                      <span className="account-order-item__fallback">
                        <Package size={18} />
                      </span>
                    )}
                    <div className="account-order-item__info">
                      <strong>{item.title}</strong>
                      <span>
                        Qty: {item.quantity} × {formatPKR(item.unitPrice)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderReviewsPage = () => (
    <div className="account-section">
      <h1 className="account-page-title">My Reviews</h1>

      {reviewDraft && (
        <form className="account-card account-action-form" onSubmit={handleSubmitReview}>
          <h3>Write Verified Review — {reviewDraft.title}</h3>
          <div className="account-rating-row">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className={`account-star-btn ${star <= reviewRating ? 'account-star-btn--active' : ''}`}
                onClick={() => setReviewRating(star)}
                aria-label={`Rate ${star} stars`}
              >
                <Star size={18} />
              </button>
            ))}
          </div>
          <div className="account-field">
            <label>Your Experience</label>
            <input
              type="text"
              required
              placeholder="Share product quality, packaging, and delivery feedback..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
            />
          </div>
          <div className="account-form-actions">
            <button type="submit" className="account-primary-btn" disabled={saving}>
              {saving ? 'Posting...' : 'Submit Review'}
            </button>
            <button
              type="button"
              className="account-secondary-btn"
              onClick={() => setReviewDraft(null)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {deliveredPendingReviewItems.length > 0 && (
        <div className="account-card">
          <div className="account-card__head">
            <h2>To Be Reviewed ({deliveredPendingReviewItems.length})</h2>
          </div>
          <div className="account-review-list">
            {deliveredPendingReviewItems.map((item) => (
              <div
                key={`${item.subOrderId}-${item.productId}`}
                className="account-review-row"
              >
                <div className="account-order-item">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.title} className="account-order-item__img" />
                  ) : (
                    <span className="account-order-item__fallback">
                      <Package size={18} />
                    </span>
                  )}
                  <div className="account-order-item__info">
                    <strong>{item.title}</strong>
                    <span>
                      {item.sellerName} · Delivered ({formatPKR(item.unitPrice)})
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="account-primary-btn"
                  onClick={() => {
                    setReviewDraft(item);
                    setReviewRating(5);
                    setReviewComment('');
                  }}
                >
                  Write Review
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="account-card">
        <div className="account-card__head">
          <h2>Review History ({overview.reviews.length})</h2>
        </div>
        {overview.reviews.length === 0 ? (
          <div className="account-empty">You have not written any product reviews yet.</div>
        ) : (
          <div className="account-review-list">
            {overview.reviews.map((rev) => (
              <div key={rev._id} className="account-review-history-item">
                <div className="account-review-history-item__top">
                  <strong>{rev.productId?.title || 'Verified Product'}</strong>
                  <span className="account-review-stars">
                    {'★'.repeat(rev.rating || 5)}
                    {'☆'.repeat(Math.max(0, 5 - (rev.rating || 5)))}
                  </span>
                </div>
                <p className="account-review-history-item__comment">{rev.comment}</p>
                <span className="account-review-history-item__meta">
                  {rev.sellerId?.storeName || 'Verified Vendor'} · {formatDateShort(rev.createdAt)} ·
                  AI Sentiment: {rev.emotionTag || 'Verified'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderWishlistAndStoresPage = () => (
    <div className="account-section">
      <h1 className="account-page-title">My Wishlist &amp; Followed Stores</h1>

      <div className="account-card">
        <div className="account-card__head">
          <h2>Saved Wishlist Items ({wishlistProducts.length})</h2>
        </div>
        {wishlistProducts.length === 0 ? (
          <div className="account-empty">
            <p>Your wishlist is empty. Tap the heart icon on any product to save it here.</p>
            <button type="button" className="account-primary-btn" onClick={onBackToStore}>
              Discover Products
            </button>
          </div>
        ) : (
          <div className="account-wishlist-grid">
            {wishlistProducts.map((product) => (
              <div key={product.id} className="account-wishlist-card">
                <img
                  src={product.image}
                  alt={product.title}
                  className="account-wishlist-card__img"
                />
                <div className="account-wishlist-card__body">
                  <strong>{product.title}</strong>
                  <span>{product.vendorName}</span>
                  <span className="account-wishlist-card__price">
                    {formatPKR(product.price)}
                  </span>
                </div>
                <div className="account-wishlist-card__actions">
                  <button
                    type="button"
                    className="account-primary-btn"
                    onClick={() => onAddToCart?.(product, 1)}
                  >
                    <ShoppingCart size={14} />
                    <span>Add to Cart</span>
                  </button>
                  <button
                    type="button"
                    className="account-secondary-btn"
                    onClick={() => onToggleWishlist?.(product.id)}
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="account-card">
        <div className="account-card__head">
          <h2>Verified Stores ({overview.verifiedStores.length})</h2>
        </div>
        {overview.verifiedStores.length === 0 ? (
          <div className="account-empty">No verified stores loaded yet.</div>
        ) : (
          <div className="account-stores-grid">
            {overview.verifiedStores.map((store) => {
              const isFollowing = followedStoreIds.has(String(store._id));
              const trust = Math.round(
                Number(store.aiTrustScore || store.sentimentScore || 95)
              );
              return (
                <div key={store._id} className="account-store-card">
                  <div className="account-store-card__info">
                    <div className="account-store-card__icon">
                      <Store size={18} />
                    </div>
                    <div>
                      <strong>{store.storeName || store.name}</strong>
                      <span>
                        {store.categoryFocus || 'Multi-Category'} · {trust}% AI Trust
                      </span>
                    </div>
                  </div>
                  <div className="account-store-card__actions">
                    <button
                      type="button"
                      className={isFollowing ? 'account-following-btn' : 'account-secondary-btn'}
                      onClick={() => handleToggleFollow(store._id)}
                    >
                      {isFollowing && <Check size={13} />}
                      <span>{isFollowing ? 'Following' : 'Follow'}</span>
                    </button>
                    {onFilterByVendor && (
                      <button
                        type="button"
                        className="account-inline-action"
                        onClick={() => onFilterByVendor(store.storeName || store.name)}
                      >
                        SHOP
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  const renderActiveContent = () => {
    switch (activeTab) {
      case 'profile':
        return renderProfilePage();
      case 'address':
        return renderAddressPage();
      case 'payments':
        return renderPaymentsPage();
      case 'wallet':
        return renderWalletPage();
      case 'orders':
        return renderOrdersListPage();
      case 'returns':
        return renderReturnsPage();
      case 'cancellations':
        return renderCancellationsPage();
      case 'reviews':
        return renderReviewsPage();
      case 'wishlist':
        return renderWishlistAndStoresPage();
      case 'manage':
      default:
        return renderManageOverview();
    }
  };

  return (
    <section className="account-page">
      <div className="account-page__container">
        <aside className="account-sidebar" aria-label="Account navigation">
          <div className="account-sidebar__hello">
            Hello, <strong>{user.name || user.email?.split('@')[0] || 'Buyer'}</strong>
          </div>

          <nav className="account-sidebar__nav">
            {SIDEBAR_GROUPS.map((group) => (
              <div key={group.key} className="account-sidebar__group">
                <button
                  type="button"
                  className={`account-sidebar__parent ${
                    activeTab === group.key ? 'account-sidebar__item--active' : ''
                  }`}
                  onClick={() => onSelectTab(group.key)}
                >
                  {group.label}
                </button>
                {group.children.length > 0 && (
                  <div className="account-sidebar__children">
                    {group.children.map((child) => (
                      <button
                        key={child.key}
                        type="button"
                        className={`account-sidebar__child ${
                          activeTab === child.key ? 'account-sidebar__item--active' : ''
                        }`}
                        onClick={() => onSelectTab(child.key)}
                      >
                        {child.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            <button
              type="button"
              className="account-sidebar__store-link"
              onClick={onBackToStore}
            >
              Browse Trusify Storefront
            </button>
          </nav>
        </aside>

        <div className="account-main">{renderActiveContent()}</div>
      </div>
    </section>
  );
};
