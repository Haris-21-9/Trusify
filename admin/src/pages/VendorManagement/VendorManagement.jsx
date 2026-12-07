import { useState } from 'react';
import {
  Store,
  CheckCircle2,
  AlertTriangle,
  Ban,
  Eye,
  MapPin,
  Star,
  Search,
} from 'lucide-react';
import { formatCurrencyPKR, getInitials } from '../../utils/formatters';
import './VendorManagement.css';

const STATUS_TABS = ['All', 'Approved', 'Pending', 'Flagged', 'Suspended'];

export default function VendorManagement({
  vendors,
  searchQuery,
  onUpdateStatus,
  onInspectVendor,
}) {
  const [statusTab, setStatusTab] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [localSearch, setLocalSearch] = useState('');

  const categories = [
    'All',
    ...Array.from(
      new Set(vendors.map((vendor) => vendor.category).filter(Boolean))
    ),
  ];

  const effectiveQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredVendors = vendors.filter((vendor) => {
    const matchesStatus = statusTab === 'All' || vendor.status === statusTab;
    const matchesCategory =
      categoryFilter === 'All' || vendor.category === categoryFilter;
    const matchesQuery =
      !effectiveQuery ||
      (vendor.storeName || '').toLowerCase().includes(effectiveQuery) ||
      (vendor.ownerName || '').toLowerCase().includes(effectiveQuery) ||
      (vendor.city || '').toLowerCase().includes(effectiveQuery) ||
      (vendor.category || '').toLowerCase().includes(effectiveQuery);

    return matchesStatus && matchesCategory && matchesQuery;
  });

  const counts = {
    All: vendors.length,
    Approved: vendors.filter((v) => v.status === 'Approved').length,
    Pending: vendors.filter((v) => v.status === 'Pending').length,
    Flagged: vendors.filter((v) => v.status === 'Flagged').length,
    Suspended: vendors.filter((v) => v.status === 'Suspended').length,
  };

  return (
    <div className="vendor-mgmt">
      <div className="vendor-mgmt__summary-grid">
        <div className="vendor-mgmt__stat-card">
          <span>Approved Stores</span>
          <strong className="tabular-nums text-success">
            {counts.Approved}
          </strong>
        </div>
        <div className="vendor-mgmt__stat-card">
          <span>Pending KYC Review</span>
          <strong className="tabular-nums text-warning">
            {counts.Pending}
          </strong>
        </div>
        <div className="vendor-mgmt__stat-card">
          <span>AI Flagged Vendors</span>
          <strong className="tabular-nums text-danger">
            {counts.Flagged}
          </strong>
        </div>
        <div className="vendor-mgmt__stat-card">
          <span>Suspended Accounts</span>
          <strong className="tabular-nums">{counts.Suspended}</strong>
        </div>
      </div>

      <section className="vendor-mgmt__card">
        <div className="vendor-mgmt__toolbar">
          <div className="vendor-mgmt__tabs" role="tablist">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusTab === tab}
                className={`vendor-mgmt__tab ${
                  statusTab === tab ? 'is-active' : ''
                }`}
                onClick={() => setStatusTab(tab)}
              >
                {tab}
                <span className="vendor-mgmt__tab-count tabular-nums">
                  {counts[tab]}
                </span>
              </button>
            ))}
          </div>

          <div className="vendor-mgmt__filters">
            <div className="vendor-mgmt__search-box">
              <Search size={15} className="vendor-mgmt__search-icon" />
              <input
                type="search"
                className="vendor-mgmt__search-input"
                placeholder="Filter by store, owner, city..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
              />
            </div>

            <select
              className="vendor-mgmt__select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter vendors by category"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="vendor-mgmt__table-wrap">
          <table className="vendor-table">
            <thead>
              <tr>
                <th>Vendor Store</th>
                <th>Category & City</th>
                <th>Gross Sales</th>
                <th>AI Sentiment</th>
                <th>Return Rate</th>
                <th>Status</th>
                <th>Admin Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredVendors.length === 0 ? (
                <tr>
                  <td colSpan="7" className="vendor-table__empty">
                    <Store size={20} />
                    <span>
                      {vendors.length === 0
                        ? 'No vendors registered yet.'
                        : 'No vendors match your current filter selection.'}
                    </span>
                  </td>
                </tr>
              ) : (
                filteredVendors.map((vendor, idx) => {
                  const score = Number(vendor.sentimentScore ?? 0);
                  const tone =
                    score >= 85
                      ? 'success'
                      : score >= 65
                      ? 'warning'
                      : 'danger';
                  const statusClass = (vendor.status || 'Pending').toLowerCase();
                  const storeName = vendor.storeName || 'Unnamed Store';

                  return (
                    <tr
                      key={vendor._id}
                      className={`vendor-table__row vendor-table__row--delay-${
                        idx % 6
                      }`}
                    >
                      <td>
                        <div className="vendor-table__store-cell">
                          <div className="vendor-table__avatar">
                            {getInitials(storeName, 'ST')}
                          </div>
                          <div>
                            <div className="vendor-table__store-name">
                              {storeName}
                            </div>
                            <div className="vendor-table__owner">
                              {vendor.ownerName || '—'} •{' '}
                              <span className="tabular-nums">
                                {vendor.totalOrders ?? 0} orders
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="vendor-table__cat">{vendor.category || 'General'}</div>
                        <div className="vendor-table__city">
                          <MapPin size={12} /> {vendor.city || '—'}
                        </div>
                      </td>

                      <td>
                        <div className="vendor-table__sales tabular-nums">
                          {formatCurrencyPKR(vendor.grossSales)}
                        </div>
                        <div className="vendor-table__rating tabular-nums">
                          <Star size={12} /> {vendor.rating ?? 0} rating
                        </div>
                      </td>

                      <td>
                        <div className="vendor-table__sentiment-wrap">
                          <div className="vendor-table__sentiment-head tabular-nums">
                            <span>{score}%</span>
                          </div>
                          <svg
                            className="vendor-table__meter"
                            viewBox="0 0 100 8"
                            aria-hidden="true"
                          >
                            <rect
                              x="0"
                              y="0"
                              width="100"
                              height="8"
                              rx="4"
                              className="meter-track"
                            />
                            <rect
                              x="0"
                              y="0"
                              width={score}
                              height="8"
                              rx="4"
                              className={`meter-fill meter-fill--${tone}`}
                            />
                          </svg>
                        </div>
                      </td>

                      <td className="tabular-nums vendor-table__return">
                        {vendor.returnRate || '0%'}
                      </td>

                      <td>
                        <span
                          className={`vendor-status vendor-status--${statusClass}`}
                        >
                          {vendor.status}
                        </span>
                      </td>

                      <td>
                        <div className="vendor-table__actions">
                          <button
                            type="button"
                            className="vendor-action-btn vendor-action-btn--inspect"
                            onClick={() => onInspectVendor(vendor._id)}
                            title="Inspect store & AI logs"
                          >
                            <Eye size={14} />
                            Inspect
                          </button>

                          {vendor.status !== 'Approved' && (
                            <button
                              type="button"
                              className="vendor-action-btn vendor-action-btn--approve"
                              onClick={() =>
                                onUpdateStatus(vendor._id, 'Approved')
                              }
                              title="Approve vendor"
                            >
                              <CheckCircle2 size={14} />
                              Approve
                            </button>
                          )}

                          {vendor.status !== 'Flagged' && (
                            <button
                              type="button"
                              className="vendor-action-btn vendor-action-btn--flag"
                              onClick={() =>
                                onUpdateStatus(vendor._id, 'Flagged')
                              }
                              title="Flag vendor for quality review"
                            >
                              <AlertTriangle size={14} />
                              Flag
                            </button>
                          )}

                          {vendor.status !== 'Suspended' && (
                            <button
                              type="button"
                              className="vendor-action-btn vendor-action-btn--suspend"
                              onClick={() =>
                                onUpdateStatus(vendor._id, 'Suspended')
                              }
                              title="Suspend vendor"
                            >
                              <Ban size={14} />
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
      </section>
    </div>
  );
}
