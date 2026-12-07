import {
  Percent,
  Wallet,
  Send,
  Minus,
  Plus,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { formatCurrencyPKR } from '../../utils/formatters';
import './CommissionEngine.css';

export default function CommissionEngine({
  commissions,
  vendors,
  onChangeRate,
  onResetRates,
  onReleaseVendorPayout,
  onTriggerMonthlySettlement,
}) {
  const rateByCategory = commissions.reduce((acc, item) => {
    acc[item.category] = item.rate;
    return acc;
  }, {});

  const totalVolume = commissions.reduce(
    (sum, item) => sum + item.monthlyVolume,
    0
  );
  const projectedPlatformFee = commissions.reduce(
    (sum, item) => sum + Math.round((item.monthlyVolume * item.rate) / 100),
    0
  );
  const pendingPayoutVendors = vendors.filter(
    (vendor) => vendor.payoutStatus === 'Pending'
  );
  const totalPendingPayouts = pendingPayoutVendors.reduce(
    (sum, vendor) => sum + vendor.pendingPayout,
    0
  );

  return (
    <div className="commission-engine">
      <div className="commission-engine__kpi-strip">
        <div className="commission-engine__summary-card">
          <span>Category Gross Volume (MTD)</span>
          <strong className="tabular-nums">
            {formatCurrencyPKR(totalVolume)}
          </strong>
        </div>

        <div className="commission-engine__summary-card">
          <span>Projected Commission Revenue</span>
          <strong className="tabular-nums commission-engine__accent">
            {formatCurrencyPKR(projectedPlatformFee)}
          </strong>
        </div>

        <div className="commission-engine__summary-card">
          <span>Pending Monthly Vendor Payouts</span>
          <strong className="tabular-nums">
            {formatCurrencyPKR(totalPendingPayouts)}
          </strong>
        </div>

        <div className="commission-engine__summary-action">
          <button
            type="button"
            className="commission-engine__settle-all-btn"
            onClick={onTriggerMonthlySettlement}
            disabled={pendingPayoutVendors.length === 0}
          >
            <Send size={16} />
            {pendingPayoutVendors.length > 0
              ? `Release Monthly Payouts (${pendingPayoutVendors.length})`
              : vendors.length === 0
              ? 'No Pending Payouts'
              : 'All Eligible Payouts Released'}
          </button>
        </div>
      </div>

      <section className="commission-engine__card">
        <div className="commission-engine__card-head">
          <div>
            <div className="commission-engine__title-row">
              <Percent size={18} className="commission-engine__icon" />
              <h2>Category Commission Policy Editor</h2>
            </div>
            <p>
              Adjust category fee percentages in real time—updates projected platform deductions across vendor settlements
            </p>
          </div>

          <button
            type="button"
            className="commission-engine__reset-btn"
            onClick={onResetRates}
          >
            <RotateCcw size={14} />
            Reset Default Rates
          </button>
        </div>

        {commissions.length === 0 ? (
          <div
            style={{
              padding: '28px 16px',
              textAlign: 'center',
              color: 'var(--text-tertiary)',
              fontSize: '0.84rem',
              borderRadius: 'var(--radius-md)',
              border: '1px dashed var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)',
            }}
          >
            No category commission rules configured yet. Categories will appear automatically as vendors onboard.
          </div>
        ) : (
          <div className="commission-engine__rates-grid">
            {commissions.map((item, idx) => {
              const feeEarned = Math.round(
                (item.monthlyVolume * item.rate) / 100
              );
              return (
                <article
                  key={item._id}
                  className={`rate-card rate-card--delay-${idx % 5}`}
                >
                  <div className="rate-card__top">
                    <div>
                      <h3 className="rate-card__category">{item.category}</h3>
                      <span className="rate-card__meta tabular-nums">
                        {item.activeVendors} stores • {item.ordersCount} orders
                      </span>
                    </div>

                    <span className="rate-card__badge tabular-nums">
                      {item.rate}% Fee
                    </span>
                  </div>

                  <div className="rate-card__controls">
                    <button
                      type="button"
                      className="rate-card__stepper"
                      onClick={() =>
                        onChangeRate(
                          item._id,
                          Math.max(item.minRate, item.rate - 1)
                        )
                      }
                      aria-label={`Decrease ${item.category} commission`}
                    >
                      <Minus size={14} />
                    </button>

                    <input
                      type="range"
                      className="rate-card__slider"
                      min={item.minRate}
                      max={item.maxRate}
                      step={0.5}
                      value={item.rate}
                      onChange={(e) =>
                        onChangeRate(item._id, Number(e.target.value))
                      }
                      aria-label={`${item.category} commission percentage`}
                    />

                    <button
                      type="button"
                      className="rate-card__stepper"
                      onClick={() =>
                        onChangeRate(
                          item._id,
                          Math.min(item.maxRate, item.rate + 1)
                        )
                      }
                      aria-label={`Increase ${item.category} commission`}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div className="rate-card__footer tabular-nums">
                    <div>
                      <span>Category GMV</span>
                      <strong>{formatCurrencyPKR(item.monthlyVolume)}</strong>
                    </div>
                    <div className="rate-card__earned">
                      <span>Net Commission</span>
                      <strong>{formatCurrencyPKR(feeEarned)}</strong>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="commission-engine__card">
        <div className="commission-engine__card-head">
          <div>
            <div className="commission-engine__title-row">
              <Wallet size={18} className="commission-engine__icon" />
              <h2>Monthly Vendor Settlement Ledger</h2>
            </div>
            <p>
              Automated net-of-commission payout schedule for Trusify multi-vendor stores
            </p>
          </div>
        </div>

        <div className="commission-engine__table-wrap">
          <table className="payout-table">
            <thead>
              <tr>
                <th>Vendor Store</th>
                <th>Category</th>
                <th>Gross Sales</th>
                <th>Applied Fee</th>
                <th>Commission Deducted</th>
                <th>Net Payout Due</th>
                <th>Settlement Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {vendors.length === 0 ? (
                <tr>
                  <td
                    colSpan="8"
                    style={{
                      textAlign: 'center',
                      padding: '32px 16px',
                      color: 'var(--text-tertiary)',
                    }}
                  >
                    No vendor settlements recorded yet.
                  </td>
                </tr>
              ) : (
                vendors.map((vendor) => {
                  const activeRate =
                    rateByCategory[vendor.category] ?? vendor.commissionRate;
                  const deducted = Math.round(
                    (vendor.grossSales * activeRate) / 100
                  );
                  const statusKey = (vendor.payoutStatus || 'Pending')
                    .toLowerCase()
                    .replace(/\s+/g, '-');

                  return (
                    <tr key={vendor._id}>
                      <td>
                        <strong>{vendor.storeName}</strong>
                        <div className="payout-table__sub">{vendor.ownerName}</div>
                      </td>
                      <td>{vendor.category}</td>
                      <td className="tabular-nums">
                        {formatCurrencyPKR(vendor.grossSales)}
                      </td>
                      <td className="tabular-nums payout-table__rate">
                        {activeRate}%
                      </td>
                      <td className="tabular-nums payout-table__deducted">
                        {formatCurrencyPKR(deducted)}
                      </td>
                      <td className="tabular-nums payout-table__net">
                        {formatCurrencyPKR(vendor.pendingPayout)}
                      </td>
                      <td>
                        <span
                          className={`payout-pill payout-pill--${statusKey}`}
                        >
                          {vendor.payoutStatus}
                        </span>
                      </td>
                      <td>
                        {vendor.payoutStatus === 'Pending' ? (
                          <button
                            type="button"
                            className="payout-release-btn"
                            onClick={() => onReleaseVendorPayout(vendor._id)}
                          >
                            <Send size={13} />
                            Disburse
                          </button>
                        ) : vendor.payoutStatus === 'Paid' ? (
                          <span className="payout-done-label">
                            <CheckCircle2 size={14} /> Settled
                          </span>
                        ) : (
                          <span className="payout-hold-label">Held (Suspended)</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
