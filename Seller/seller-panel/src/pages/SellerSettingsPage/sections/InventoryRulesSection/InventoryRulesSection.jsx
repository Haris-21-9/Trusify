import { SlidersHorizontal } from 'lucide-react';
import './InventoryRulesSection.css';

const PREFERRED_COURIERS = [
  'TCS Express',
  'Leopards Courier',
  'PostEx',
  'DHL',
];

export default function InventoryRulesSection({ formState, onChange }) {
  return (
    <section className="settings-card stagger-2" aria-label="Inventory and Dispatch Preferences">
      <div className="settings-card-header">
        <div className="settings-card-icon is-amber">
          <SlidersHorizontal size={18} />
        </div>
        <div>
          <h2 className="settings-card-title">Inventory &amp; Dispatch Preferences</h2>
          <p className="settings-card-subtitle">
            Set stock warning thresholds, default courier partner, and buyer return policy
          </p>
        </div>
      </div>

      <div className="settings-form-grid settings-form-grid--3">
        <div className="settings-field">
          <label htmlFor="low-stock-threshold">Low-Stock Alert Threshold (Units)</label>
          <input
            id="low-stock-threshold"
            type="number"
            min="1"
            max="100"
            className="tabular-nums"
            value={formState.lowStockThreshold}
            onChange={(e) =>
              onChange(
                'lowStockThreshold',
                Math.min(100, Math.max(1, Number(e.target.value) || 1))
              )
            }
          />
          <span className="settings-field-hint">
            Alert triggered when any active SKU reaches ≤ {formState.lowStockThreshold} units.
          </span>
        </div>

        <div className="settings-field">
          <label htmlFor="default-courier">Default Preferred Courier</label>
          <select
            id="default-courier"
            value={formState.defaultCourier}
            onChange={(e) => onChange('defaultCourier', e.target.value)}
          >
            {PREFERRED_COURIERS.map((courier) => (
              <option key={courier} value={courier}>
                {courier}
              </option>
            ))}
          </select>
          <span className="settings-field-hint">
            Pre-selected during sub-order waybill dispatch.
          </span>
        </div>

        <div className="settings-field">
          <label htmlFor="return-window">Buyer Return Window</label>
          <select
            id="return-window"
            value={formState.returnPolicyDays}
            onChange={(e) => onChange('returnPolicyDays', Number(e.target.value))}
          >
            <option value={7}>7 Days</option>
            <option value={14}>14 Days</option>
          </select>
          <span className="settings-field-hint">
            Displayed on your storefront product cards &amp; escrow terms.
          </span>
        </div>
      </div>

      <div className="auto-reply-strip">
        <div>
          <span className="auto-reply-title">AI Smart Review Auto-Drafting</span>
          <p className="auto-reply-sub">
            Pre-populate courteous follow-up templates when responding to buyer emotion alerts.
          </p>
        </div>
        <label className="seller-switch" aria-label="Toggle AI Smart Review Auto-Drafting">
          <input
            type="checkbox"
            checked={formState.autoReplyEnabled}
            onChange={(e) => onChange('autoReplyEnabled', e.target.checked)}
          />
          <span className="seller-switch-track" />
        </label>
      </div>
    </section>
  );
}
