import { Truck, Banknote, CreditCard, Lock, MessageCircle } from 'lucide-react';
import './LogisticsAndSecurity.css';

const AVAILABLE_COURIERS = [
  { id: 'TCS', label: 'TCS Express' },
  { id: 'Leopards', label: 'Leopards Courier' },
  { id: 'PostEx', label: 'PostEx' },
  { id: 'DHL', label: 'DHL International' },
];

export default function LogisticsAndSecurity({
  values,
  passwordDraft,
  onChange,
  onPasswordChange,
}) {
  const activeCouriers = Array.isArray(values.activeCouriers)
    ? values.activeCouriers
    : [];

  const handleToggleCourier = (courierId) => {
    const exists = activeCouriers.includes(courierId);
    const next = exists
      ? activeCouriers.filter((item) => item !== courierId)
      : [...activeCouriers, courierId];
    onChange('activeCouriers', next);
  };

  return (
    <section className="settings-section-card">
      <div className="settings-section-card__head">
        <div className="settings-section-card__title-row">
          <Truck size={17} className="settings-section-card__icon" />
          <h3>Logistics, Payments & Admin Security</h3>
        </div>
        <p>Enabled courier integrations, COD/Online checkout methods & Super Admin security controls</p>
      </div>

      <div className="logistics-couriers-block">
        <span className="settings-field__label">Enabled Courier Partners</span>
        <div className="logistics-couriers-grid">
          {AVAILABLE_COURIERS.map((courier) => {
            const active = activeCouriers.includes(courier.id);
            return (
              <button
                key={courier.id}
                type="button"
                className={`courier-toggle-pill ${active ? 'is-active' : ''}`}
                onClick={() => handleToggleCourier(courier.id)}
                aria-pressed={active}
              >
                <span className="courier-toggle-pill__dot" />
                <span>{courier.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="logistics-security-grid">
        <div className="settings-toggle-box">
          <div className="settings-toggle-box__copy">
            <span className="settings-toggle-box__title">
              <Banknote size={14} /> Cash on Delivery (COD)
            </span>
            <small>Allow buyers to pay cash at doorstep across enabled couriers</small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(values.codEnabled)}
            className={`settings-switch ${values.codEnabled ? 'is-on' : ''}`}
            onClick={() => onChange('codEnabled', !values.codEnabled)}
          >
            <span className="settings-switch__thumb" />
          </button>
        </div>

        <div className="settings-toggle-box">
          <div className="settings-toggle-box__copy">
            <span className="settings-toggle-box__title">
              <CreditCard size={14} /> Online Payments
            </span>
            <small>Enable debit/credit cards and digital wallet settlements</small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(values.onlinePaymentEnabled)}
            className={`settings-switch ${
              values.onlinePaymentEnabled ? 'is-on' : ''
            }`}
            onClick={() =>
              onChange('onlinePaymentEnabled', !values.onlinePaymentEnabled)
            }
          >
            <span className="settings-switch__thumb" />
          </button>
        </div>

        <div className="settings-toggle-box">
          <div className="settings-toggle-box__copy">
            <span className="settings-toggle-box__title">
              <MessageCircle size={14} /> WhatsApp 2FA Sign-In for Buyers
            </span>
            <small>Require 6-digit WhatsApp OTP confirmation when buyers sign in</small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={values.enforceBuyerWhatsapp2FA !== false}
            className={`settings-switch ${
              values.enforceBuyerWhatsapp2FA !== false ? 'is-on' : ''
            }`}
            onClick={() =>
              onChange(
                'enforceBuyerWhatsapp2FA',
                !(values.enforceBuyerWhatsapp2FA !== false)
              )
            }
          >
            <span className="settings-switch__thumb" />
          </button>
        </div>

        <label className="settings-field">
          <span className="settings-field__label">
            Session Timeout (minutes)
          </span>
          <input
            type="number"
            min={15}
            max={1440}
            className="settings-field__input tabular-nums"
            value={values.sessionTimeoutMinutes}
            onChange={(e) =>
              onChange('sessionTimeoutMinutes', Number(e.target.value))
            }
          />
        </label>

        <label className="settings-field">
          <span className="settings-field__label">
            <Lock size={13} /> Current Admin Password
          </span>
          <input
            type="password"
            autoComplete="current-password"
            className="settings-field__input"
            value={passwordDraft.currentPassword}
            onChange={(e) => onPasswordChange('currentPassword', e.target.value)}
            placeholder="Enter current password to change"
          />
        </label>

        <label className="settings-field">
          <span className="settings-field__label">
            <Lock size={13} /> New Admin Password
          </span>
          <input
            type="password"
            autoComplete="new-password"
            className="settings-field__input"
            value={passwordDraft.newPassword}
            onChange={(e) => onPasswordChange('newPassword', e.target.value)}
            placeholder="Minimum 6 characters (optional)"
          />
        </label>
      </div>
    </section>
  );
}
