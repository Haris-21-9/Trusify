import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  ShoppingBag,
  Store,
  ShieldCheck,
  Plus,
  Minus,
  Trash2,
  Banknote,
  CreditCard,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Truck,
  MapPin,
  AlertCircle,
} from 'lucide-react';
import { formatPKR } from '../../utils/formatters.js';
import './CartDrawer.css';

const FREE_SHIPPING_THRESHOLD = 75;
const round2 = (num) => Math.round((Number(num || 0) + Number.EPSILON) * 100) / 100;

const CartThumbnail = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="cart-item__thumb-fallback" aria-label="Item preview unavailable">
        <svg viewBox="0 0 64 64" className="cart-item__thumb-svg" aria-hidden="true">
          <rect x="6" y="10" width="52" height="44" rx="8" fill="#E2E8F0" />
          <circle cx="23" cy="25" r="5" fill="#CBD5E1" />
          <path d="M12 46 L27 31 L37 40 L45 34 L54 46 Z" fill="#94A3B8" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className="cart-item__thumb"
      onError={() => setFailed(true)}
    />
  );
};

export const CartDrawer = ({
  isOpen,
  onClose,
  cart,
  currentUser = null,
  isBuyerAuthenticated = false,
  onRequireAuthForCheckout,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onOpenTracking,
}) => {
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderPlacedInfo, setOrderPlacedInfo] = useState(null);
  const [checkoutError, setCheckoutError] = useState('');
  const [shippingFullName, setShippingFullName] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [shippingStreet, setShippingStreet] = useState('');
  const [shippingCity, setShippingCity] = useState('Lahore');

  useEffect(() => {
    if (!currentUser) return;
    setShippingFullName((prev) => prev || currentUser.name || '');
    setShippingPhone((prev) => prev || currentUser.whatsappNumber || currentUser.phone || '');
    setShippingStreet((prev) => prev || currentUser.address?.street || '');
    setShippingCity((prev) => prev || currentUser.address?.city || 'Lahore');
  }, [currentUser]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [isOpen, onClose]);

  const groupedByVendor = useMemo(() => {
    const map = new Map();
    cart.forEach((item) => {
      const key = item.vendorName || 'Trusify Verified Store';
      if (!map.has(key)) {
        map.set(key, { vendorName: key, items: [], subtotal: 0 });
      }
      const group = map.get(key);
      group.items.push(item);
      group.subtotal = round2(group.subtotal + Number(item.price || 0) * item.quantity);
    });
    return Array.from(map.values());
  }, [cart]);

  const totals = useMemo(() => {
    const raw = cart.reduce(
      (acc, item) => {
        const unitPrice = round2(item.price || 0);
        const origPrice = round2(item.originalPrice || 0);
        const lineSubtotal = round2(unitPrice * item.quantity);
        const unitSavings = origPrice > unitPrice ? round2(origPrice - unitPrice) : 0;
        acc.subtotal = round2(acc.subtotal + lineSubtotal);
        acc.savings = round2(acc.savings + unitSavings * item.quantity);
        acc.count += item.quantity;
        return acc;
      },
      { subtotal: 0, savings: 0, count: 0 }
    );
    return raw;
  }, [cart]);

  if (!isOpen) return null;

  const freeShippingRemaining = Math.max(0, round2(FREE_SHIPPING_THRESHOLD - totals.subtotal));
  const freeShippingProgress = Math.min(
    100,
    Math.round((totals.subtotal / FREE_SHIPPING_THRESHOLD) * 100)
  );
  const shippingCost = totals.subtotal >= FREE_SHIPPING_THRESHOLD || totals.subtotal === 0 ? 0 : 4.99;
  const grandTotal = round2(totals.subtotal + shippingCost);

  const handleCheckout = async () => {
    if (cart.length === 0 || isSubmitting) return;
    setCheckoutError('');
    if (!isBuyerAuthenticated && onRequireAuthForCheckout) {
      onRequireAuthForCheckout(cart, totals.count);
      return;
    }

    const fullName = shippingFullName.trim();
    const phone = shippingPhone.trim();
    const street = shippingStreet.trim();
    const city = shippingCity.trim();
    if (!fullName || !phone || !street || !city) {
      setCheckoutError('Please complete your delivery name, phone, street address, and city.');
      return;
    }

    setIsSubmitting(true);
    try {
      const createdOrder = await onPlaceOrder({
        items: cart,
        paymentMethod,
        shippingAddress: { fullName, phone, street, city, country: 'Pakistan' },
      });
      setOrderPlacedInfo({
        trackingId: createdOrder.trackingId,
        total: createdOrder.total ?? grandTotal,
        savings: createdOrder.savings ?? totals.savings,
        payment: paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'Online Payment',
        vendorCount: createdOrder.vendorCount ?? groupedByVendor.length,
      });
    } catch (error) {
      setCheckoutError(error.message || 'Failed to place order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setOrderPlacedInfo(null);
    onClose();
  };

  return (
    <div className="cart-drawer__backdrop" onClick={handleClose} role="dialog" aria-modal="true">
      <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="cart-drawer__header">
          <div className="cart-drawer__title-group">
            <ShoppingBag size={20} className="cart-drawer__title-icon" />
            <div>
              <h2 className="cart-drawer__title">Your Cart ({totals.count})</h2>
              <p className="cart-drawer__subtitle">
                Multi-vendor checkout with buyer escrow
              </p>
            </div>
          </div>
          <button
            type="button"
            className="cart-drawer__close"
            onClick={handleClose}
            aria-label="Close cart"
          >
            <X size={20} />
          </button>
        </div>

        {cart.length > 0 && !orderPlacedInfo && (
          <div className="cart-shipping-bar">
            <div className="cart-shipping-bar__top">
              <Truck size={15} className="cart-shipping-bar__icon" />
              {freeShippingRemaining === 0 ? (
                <span>
                  Unlocked <strong>FREE Express Shipping</strong> across all sellers!
                </span>
              ) : (
                <span>
                  Add <strong>{formatPKR(freeShippingRemaining)}</strong> more for Free Express Shipping
                </span>
              )}
            </div>
            <progress
              className="cart-shipping-bar__progress"
              value={freeShippingProgress}
              max={100}
            />
          </div>
        )}

        <div className="cart-drawer__scroll">
          <div className="cart-drawer__body">
            {orderPlacedInfo ? (
              <div className="cart-drawer__success">
                <div className="cart-drawer__success-icon">
                  <CheckCircle2 size={36} />
                </div>
                <h3>Order Confirmed!</h3>
                <span className="cart-drawer__tracking-pill">
                  Tracking ID: {orderPlacedInfo.trackingId}
                </span>
                <p>
                  Split cleanly across <strong>{orderPlacedInfo.vendorCount}</strong> verified{' '}
                  {orderPlacedInfo.vendorCount === 1 ? 'seller' : 'sellers'} via{' '}
                  <strong>{orderPlacedInfo.payment}</strong>.
                </p>
                <div className="cart-drawer__success-card">
                  <div>
                    <span>Paid / Payable</span>
                    <strong>{formatPKR(orderPlacedInfo.total)}</strong>
                  </div>
                  <div>
                    <span>Total Saved</span>
                    <strong className="cart-drawer__savings-text">
                      {formatPKR(orderPlacedInfo.savings)}
                    </strong>
                  </div>
                </div>
                <button
                  type="button"
                  className="cart-drawer__track-btn"
                  onClick={() => {
                    const id = orderPlacedInfo.trackingId;
                    handleClose();
                    onOpenTracking(id);
                  }}
                >
                  <span>Track {orderPlacedInfo.trackingId} Live</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            ) : cart.length === 0 ? (
              <div className="cart-drawer__empty">
                <div className="cart-drawer__empty-circle">
                  <ShoppingBag size={34} />
                </div>
                <h3>Your cart is empty</h3>
                <p>
                  Explore AI-verified deals and add items from multiple trusted sellers into one seamless checkout.
                </p>
                <button
                  type="button"
                  className="cart-drawer__continue-btn"
                  onClick={handleClose}
                >
                  Browse Deals
                </button>
              </div>
            ) : (
              <div className="cart-drawer__products-scroll">
                <div className="cart-drawer__groups">
                  {groupedByVendor.map((group) => (
                    <section key={group.vendorName} className="cart-vendor">
                      <div className="cart-vendor__header">
                        <div className="cart-vendor__name">
                          <Store size={15} />
                          <span>{group.vendorName}</span>
                          <ShieldCheck size={14} className="cart-vendor__verified" />
                        </div>
                        <span className="cart-vendor__subtotal">
                          {formatPKR(group.subtotal)}
                        </span>
                      </div>

                      <div className="cart-vendor__items">
                        {group.items.map((item) => {
                          const itemPrice = round2(item.price || 0);
                          const itemOrig = round2(item.originalPrice || 0);
                          const itemDiscount =
                            item.discount > 0
                              ? item.discount
                              : itemOrig > itemPrice && itemOrig > 0
                                ? Math.round(((itemOrig - itemPrice) / itemOrig) * 100)
                                : 0;

                          return (
                            <div key={item.id} className="cart-item">
                              <CartThumbnail src={item.image} alt={item.title} />

                              <div className="cart-item__info">
                                <h4 className="cart-item__title">{item.title}</h4>
                                <div className="cart-item__prices">
                                  <span className="cart-item__price">
                                    {formatPKR(itemPrice)}
                                  </span>
                                  {itemOrig > itemPrice && (
                                    <span className="cart-item__orig">
                                      {formatPKR(itemOrig)}
                                    </span>
                                  )}
                                  {itemDiscount > 0 && (
                                    <span className="cart-item__discount-tag">
                                      -{itemDiscount}%
                                    </span>
                                  )}
                                </div>

                                <div className="cart-item__controls">
                                  <div className="cart-item__qty">
                                    <button
                                      type="button"
                                      onClick={() => onUpdateQty(item.id, -1)}
                                      aria-label="Decrease quantity"
                                    >
                                      <Minus size={13} />
                                    </button>
                                    <span>{item.quantity}</span>
                                    <button
                                      type="button"
                                      onClick={() => onUpdateQty(item.id, 1)}
                                      aria-label="Increase quantity"
                                    >
                                      <Plus size={13} />
                                    </button>
                                  </div>

                                  <button
                                    type="button"
                                    className="cart-item__remove"
                                    onClick={() => onRemoveItem(item.id)}
                                    aria-label="Remove item"
                                  >
                                    <Trash2 size={14} />
                                    <span>Remove</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              </div>
            )}
          </div>

          {cart.length > 0 && !orderPlacedInfo && (
            <div className="cart-drawer__footer">
              {totals.savings > 0 && (
                <div className="cart-drawer__savings-banner">
                  <Sparkles size={15} />
                  <span>
                    You&apos;re saving <strong>{formatPKR(totals.savings)}</strong> on this order!
                  </span>
                </div>
              )}

              <div className="cart-drawer__shipping-form">
                <span className="cart-drawer__payment-label">
                  <MapPin size={13} /> Delivery Address
                </span>
                <div className="cart-drawer__shipping-grid">
                  <input
                    type="text"
                    placeholder="Recipient Full Name"
                    value={shippingFullName}
                    onChange={(e) => setShippingFullName(e.target.value)}
                  />
                  <input
                    type="tel"
                    placeholder="Phone / WhatsApp"
                    value={shippingPhone}
                    onChange={(e) => setShippingPhone(e.target.value)}
                  />
                  <input
                    type="text"
                    className="cart-drawer__shipping-street"
                    placeholder="Street address, house/apt no."
                    value={shippingStreet}
                    onChange={(e) => setShippingStreet(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="City (e.g. Lahore)"
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                  />
                </div>
              </div>

              {checkoutError && (
                <div className="cart-drawer__error" role="alert">
                  <AlertCircle size={14} />
                  <span>{checkoutError}</span>
                </div>
              )}

              <div className="cart-drawer__payment">
                <span className="cart-drawer__payment-label">Payment Method</span>
                <div className="cart-drawer__payment-toggle">
                  <button
                    type="button"
                    className={`cart-drawer__pay-option ${
                      paymentMethod === 'cod' ? 'cart-drawer__pay-option--active' : ''
                    }`}
                    onClick={() => setPaymentMethod('cod')}
                  >
                    <Banknote size={15} />
                    <span>Cash on Delivery (COD)</span>
                  </button>
                  <button
                    type="button"
                    className={`cart-drawer__pay-option ${
                      paymentMethod === 'online' ? 'cart-drawer__pay-option--active' : ''
                    }`}
                    onClick={() => setPaymentMethod('online')}
                  >
                    <CreditCard size={15} />
                    <span>Online Payment</span>
                  </button>
                </div>
              </div>

              <div className="cart-drawer__summary-rows">
                <div className="cart-drawer__row">
                  <span>Subtotal ({groupedByVendor.length} sellers)</span>
                  <span>{formatPKR(totals.subtotal)}</span>
                </div>
                <div className="cart-drawer__row">
                  <span>Express Shipping</span>
                  <span className={shippingCost === 0 ? 'cart-drawer__free' : ''}>
                    {shippingCost === 0 ? 'FREE' : formatPKR(shippingCost)}
                  </span>
                </div>
                <div className="cart-drawer__row cart-drawer__row--total">
                  <span>Total Payable</span>
                  <span>{formatPKR(grandTotal)}</span>
                </div>
              </div>

              <div className="cart-drawer__action-row">
                <button
                  type="button"
                  className="cart-drawer__explore-btn"
                  onClick={handleClose}
                >
                  Explore More Products
                </button>
                <button
                  type="button"
                  className="cart-drawer__checkout-btn"
                  onClick={handleCheckout}
                  disabled={isSubmitting}
                >
                  <span>
                    {isSubmitting
                      ? 'Placing Order...'
                      : `Checkout (${paymentMethod === 'cod' ? 'COD' : 'Online'}) • ${formatPKR(grandTotal)}`}
                  </span>
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
