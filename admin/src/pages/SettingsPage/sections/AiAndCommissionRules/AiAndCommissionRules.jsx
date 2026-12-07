import { Percent, Sparkles, Wallet, CalendarDays, MessageCircle } from 'lucide-react';
import './AiAndCommissionRules.css';

export default function AiAndCommissionRules({ values, onChange }) {
  return (
    <section className="settings-section-card">
      <div className="settings-section-card__head">
        <div className="settings-section-card__title-row">
          <Sparkles size={17} className="settings-section-card__icon" />
          <h3>AI CRM & Commission Rules</h3>
        </div>
        <p>Default global marketplace fee deduction, payout release schedule & AI auto-flagging sensitivity</p>
      </div>

      <div className="ai-commission-grid">
        <label className="settings-field">
          <span className="settings-field__label">
            <Percent size={13} /> Default Global Commission (%)
          </span>
          <input
            type="number"
            min={0}
            max={50}
            step={0.5}
            className="settings-field__input tabular-nums"
            value={values.defaultCommissionRate ?? 10}
            onChange={(e) =>
              onChange('defaultCommissionRate', Number(e.target.value))
            }
          />
        </label>

        <label className="settings-field">
          <span className="settings-field__label">
            <Wallet size={13} /> Minimum Payout Threshold ({values.currency || 'PKR'})
          </span>
          <input
            type="number"
            min={0}
            step={500}
            className="settings-field__input tabular-nums"
            value={values.minPayoutThreshold ?? 5000}
            onChange={(e) =>
              onChange('minPayoutThreshold', Number(e.target.value))
            }
          />
        </label>

        <label className="settings-field">
          <span className="settings-field__label">
            <CalendarDays size={13} /> Monthly Vendor Payout Day (1–28)
          </span>
          <input
            type="number"
            min={1}
            max={28}
            className="settings-field__input tabular-nums"
            value={values.monthlyPayoutDay}
            onChange={(e) => onChange('monthlyPayoutDay', Number(e.target.value))}
          />
        </label>

        <div className="settings-toggle-box">
          <div className="settings-toggle-box__copy">
            <span className="settings-toggle-box__title">
              AI Negative-Sentiment Auto-Flagging
            </span>
            <small>
              Automatically escalate vendors when customer review sentiment drops below threshold
            </small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(values.aiAutoFlagEnabled)}
            className={`settings-switch ${
              values.aiAutoFlagEnabled ? 'is-on' : ''
            }`}
            onClick={() =>
              onChange('aiAutoFlagEnabled', !values.aiAutoFlagEnabled)
            }
          >
            <span className="settings-switch__thumb" />
          </button>
        </div>

        <div className="settings-toggle-box">
          <div className="settings-toggle-box__copy">
            <span className="settings-toggle-box__title">
              <MessageCircle size={14} /> WhatsApp 2FA Sign-In for Sellers
            </span>
            <small>
              Require 6-digit WhatsApp OTP confirmation for every seller portal sign-in
            </small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={values.enforceSellerWhatsapp2FA !== false}
            className={`settings-switch ${
              values.enforceSellerWhatsapp2FA !== false ? 'is-on' : ''
            }`}
            onClick={() =>
              onChange(
                'enforceSellerWhatsapp2FA',
                !(values.enforceSellerWhatsapp2FA !== false)
              )
            }
          >
            <span className="settings-switch__thumb" />
          </button>
        </div>
      </div>

      <div className="ai-sensitivity-box">
        <div className="ai-sensitivity-box__head">
          <div>
            <strong>AI Auto-Flag Sensitivity Threshold</strong>
            <p>
              Vendors with rolling AI sentiment score below this threshold are flagged for compliance review
            </p>
          </div>
          <span className="ai-sensitivity-box__badge tabular-nums">
            {values.aiSentimentThreshold ?? 65}% Score
          </span>
        </div>

        <input
          type="range"
          min={30}
          max={95}
          step={1}
          className="ai-sensitivity-box__slider"
          value={values.aiSentimentThreshold ?? 65}
          onChange={(e) =>
            onChange('aiSentimentThreshold', Number(e.target.value))
          }
          disabled={!values.aiAutoFlagEnabled}
          aria-label="AI auto-flag sensitivity threshold"
        />

        <div className="ai-sensitivity-box__scale tabular-nums">
          <span>30% (Lenient)</span>
          <span>65% (Balanced)</span>
          <span>95% (Strict)</span>
        </div>
      </div>
    </section>
  );
}
