import { Store, Palmtree } from 'lucide-react';
import './StoreProfileSection.css';

export default function StoreProfileSection({ formState, onChange }) {
  return (
    <section className="settings-card stagger-2" aria-label="Store Identity and Status">
      <div className="settings-card-header">
        <div className="settings-card-icon">
          <Store size={18} />
        </div>
        <div>
          <h2 className="settings-card-title">Store Identity &amp; Availability</h2>
          <p className="settings-card-subtitle">
            Manage how your store appears to customers and toggle storefront order acceptance
          </p>
        </div>
      </div>

      <div className="settings-form-grid">
        <div className="settings-field">
          <label htmlFor="seller-store-name">Store Display Name</label>
          <input
            id="seller-store-name"
            type="text"
            placeholder="e.g. Aurelia Craft & Tech"
            value={formState.storeName}
            onChange={(e) => onChange('storeName', e.target.value)}
          />
        </div>

        <div className="settings-field">
          <label htmlFor="seller-pickup-address">Pickup / Warehouse Address</label>
          <input
            id="seller-pickup-address"
            type="text"
            placeholder="e.g. Plot 14, Industrial Area, Lahore"
            value={formState.pickupAddress}
            onChange={(e) => onChange('pickupAddress', e.target.value)}
          />
        </div>

        <div className="settings-field settings-field--full">
          <label htmlFor="seller-store-desc">Store Tagline / Description</label>
          <textarea
            id="seller-store-desc"
            rows={3}
            placeholder="Describe your store specialty, craftsmanship, and dispatch promise..."
            value={formState.storeDescription}
            onChange={(e) => onChange('storeDescription', e.target.value)}
          />
        </div>
      </div>

      <div className="vacation-toggle-strip">
        <div className="vacation-toggle-info">
          <div className={`vacation-badge ${formState.isStoreOpen ? 'is-open' : 'is-paused'}`}>
            {formState.isStoreOpen ? <Store size={15} /> : <Palmtree size={15} />}
            <span>{formState.isStoreOpen ? 'Store Open' : 'Vacation Mode'}</span>
          </div>
          <p className="vacation-helper">
            {formState.isStoreOpen
              ? 'Your storefront is live and accepting customer sub-orders.'
              : 'Vacation Mode enabled — storefront listings are temporarily paused.'}
          </p>
        </div>

        <label className="seller-switch" aria-label="Toggle Store Open or Vacation Mode">
          <input
            type="checkbox"
            checked={formState.isStoreOpen}
            onChange={(e) => onChange('isStoreOpen', e.target.checked)}
          />
          <span className="seller-switch-track" />
        </label>
      </div>
    </section>
  );
}
