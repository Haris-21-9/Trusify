import { Bell, Truck, Package, MessageSquareHeart } from 'lucide-react';
import './SellerAlertPrefs.css';

const ALERT_OPTIONS = [
  {
    key: 'newSubOrderAlerts',
    title: 'New Sub-Order Alerts',
    description: 'Receive immediate in-app and email alerts whenever a customer checks out items from your store.',
    icon: Truck,
  },
  {
    key: 'lowStockAlerts',
    title: 'Low-Stock Inventory Warnings',
    description: 'Automatically trigger store alerts when any active SKU drops to or below your threshold.',
    icon: Package,
  },
  {
    key: 'negativeReviewAlerts',
    title: 'Negative Review AI Emotion Alerts',
    description: 'Flag frustrated buyer reviews immediately so you can resolve sizing or shipping issues fast.',
    icon: MessageSquareHeart,
  },
];

export default function SellerAlertPrefs({ alertPrefs, onTogglePref }) {
  return (
    <section className="settings-card stagger-3" aria-label="Seller Notification Preferences">
      <div className="settings-card-header">
        <div className="settings-card-icon is-emerald">
          <Bell size={18} />
        </div>
        <div>
          <h2 className="settings-card-title">Seller Alert Preferences</h2>
          <p className="settings-card-subtitle">
            Choose which store events generate seller-scoped notifications and email summaries
          </p>
        </div>
      </div>

      <div className="alert-prefs-list">
        {ALERT_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const enabled = alertPrefs?.[opt.key] !== false;

          return (
            <div key={opt.key} className="alert-pref-row">
              <div className="alert-pref-left">
                <div className="alert-pref-icon">
                  <Icon size={16} />
                </div>
                <div>
                  <span className="alert-pref-title">{opt.title}</span>
                  <p className="alert-pref-desc">{opt.description}</p>
                </div>
              </div>

              <label className="seller-switch" aria-label={opt.title}>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => onTogglePref(opt.key, e.target.checked)}
                />
                <span className="seller-switch-track" />
              </label>
            </div>
          );
        })}
      </div>
    </section>
  );
}
