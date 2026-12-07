import { useState } from 'react';
import { Truck, CreditCard, Banknote, PackageSearch, Trash2, MapPin } from 'lucide-react';
import { formatCurrencyPKR } from '../../../../utils/formatters';
import './RecentOrdersTable.css';

const ORDER_STATUSES = [
  'All',
  'Pending',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Returned',
];

const PAYMENT_METHODS = ['All', 'COD', 'Online Payment'];

export default function RecentOrdersTable({
  orders,
  searchQuery,
  onInspectVendor,
  onDeleteOrder,
  onTrackTcsCn,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [liveTrack, setLiveTrack] = useState(null);

  const handleOpenTrack = async (cn) => {
    if (!cn || !onTrackTcsCn) return;
    const data = await onTrackTcsCn(cn);
    if (data) setLiveTrack(data);
  };

  const query = searchQuery.trim().toLowerCase();

  const filteredOrders = orders.filter((order) => {
    const matchesStatus =
      statusFilter === 'All' || order.status === statusFilter;
    const matchesPayment =
      paymentFilter === 'All' || order.paymentMethod === paymentFilter;
    const matchesQuery =
      !query ||
      order._id.toLowerCase().includes(query) ||
      order.customerName.toLowerCase().includes(query) ||
      order.vendorName.toLowerCase().includes(query) ||
      order.trackingId.toLowerCase().includes(query);

    return matchesStatus && matchesPayment && matchesQuery;
  });

  const getStatusClass = (status) => {
    switch (status) {
      case 'Delivered':
        return 'status-pill--success';
      case 'Out for Delivery':
      case 'Shipped':
        return 'status-pill--info';
      case 'Pending':
        return 'status-pill--warning';
      case 'Returned':
        return 'status-pill--danger';
      default:
        return 'status-pill--neutral';
    }
  };

  return (
    <section
      className="orders-table-card"
      aria-label="Multi-Vendor Order & Logistics Oversight"
    >
      <div className="orders-table-card__header">
        <div>
          <div className="orders-table-card__title-row">
            <Truck size={18} className="orders-table-card__icon" />
            <h2 className="orders-table-card__title">
              Multi-Vendor Order & Logistics Pipeline
            </h2>
          </div>
          <p className="orders-table-card__subtitle">
            Real-time COD vs. Online Payment settlement, commission deductions & courier tracking
          </p>
        </div>

        <div className="orders-table-card__controls">
          <div className="orders-table-card__payment-pills">
            {PAYMENT_METHODS.map((method) => (
              <button
                key={method}
                type="button"
                className={`orders-table-card__pill ${
                  paymentFilter === method ? 'is-active' : ''
                }`}
                onClick={() => setPaymentFilter(method)}
              >
                {method}
              </button>
            ))}
          </div>

          <select
            className="orders-table-card__select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter orders by fulfillment status"
          >
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                Status: {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="orders-table-card__table-wrap">
        <table className="orders-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Vendor Store</th>
              <th>Payment</th>
              <th>Order Total</th>
              <th>Platform Fee</th>
              <th>Courier & Tracking</th>
              <th>Status</th>
              {onDeleteOrder && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={onDeleteOrder ? '9' : '8'} className="orders-table__empty">
                  <PackageSearch size={20} />
                  <span>
                    {orders.length === 0
                      ? 'No orders recorded yet.'
                      : 'No orders match the current status or search filter.'}
                  </span>
                </td>
              </tr>
            ) : (
              filteredOrders.map((order, idx) => (
                <tr
                  key={order._id}
                  className={`orders-table__row orders-table__row--delay-${
                    idx % 6
                  }`}
                >
                  <td>
                    <div className="orders-table__id tabular-nums">
                      {order._id}
                    </div>
                    <div className="orders-table__time">{order.createdAt}</div>
                  </td>
                  <td>
                    <div className="orders-table__customer">
                      {order.customerName}
                    </div>
                    <div className="orders-table__sub">{order.customerCity}</div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="orders-table__vendor-link"
                      onClick={() => onInspectVendor(order.vendorId)}
                    >
                      {order.vendorName}
                    </button>
                    <div className="orders-table__sub">{order.category}</div>
                  </td>
                  <td>
                    <span
                      className={`payment-badge ${
                        order.paymentMethod === 'COD'
                          ? 'payment-badge--cod'
                          : 'payment-badge--online'
                      }`}
                    >
                      {order.paymentMethod === 'COD' ? (
                        <Banknote size={13} />
                      ) : (
                        <CreditCard size={13} />
                      )}
                      {order.paymentMethod}
                    </span>
                  </td>
                  <td className="tabular-nums orders-table__amount">
                    {formatCurrencyPKR(order.amount)}
                  </td>
                  <td className="tabular-nums">
                    <span className="orders-table__commission">
                      {formatCurrencyPKR(order.commissionAmount)}
                    </span>
                    <div className="orders-table__sub">
                      ({order.commissionRate}%)
                    </div>
                  </td>
                  <td>
                    <div className="orders-table__courier">{order.courier}</div>
                    <code className="orders-table__tracking tabular-nums">
                      {order.trackingId}
                    </code>
                    {order.tcsConsignmentNumber && (
                      <div className="orders-table__tcs-row">
                        <button
                          type="button"
                          className="orders-table__tcs-btn tabular-nums"
                          onClick={() => handleOpenTrack(order.tcsConsignmentNumber)}
                        >
                          <MapPin size={11} />
                          <span>CN: {order.tcsConsignmentNumber}</span>
                        </button>
                        {order.tcsCostCenterCode && (
                          <span className="orders-table__cc-tag">CC {order.tcsCostCenterCode}</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td>
                    <span
                      className={`status-pill ${getStatusClass(order.status)}`}
                    >
                      {order.status}
                    </span>
                  </td>
                  {onDeleteOrder && (
                    <td>
                      <button
                        type="button"
                        className="orders-table__delete-btn"
                        onClick={() => onDeleteOrder(order)}
                        title="Permanently delete order"
                        aria-label={`Delete order ${order.trackingId || order._id}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 30,
                          height: 30,
                          borderRadius: 8,
                          border: '1px solid rgba(239,68,68,0.3)',
                          background: '#fef2f2',
                          color: '#dc2626',
                          cursor: 'pointer',
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {liveTrack && (
        <div className="orders-tcs-panel">
          <div className="orders-tcs-panel__head">
            <strong>
              <Truck size={14} /> Live TCS Checkpoints — CN{' '}
              {liveTrack.shipmentinfo?.[0]?.consignmentno || ''}
            </strong>
            <button
              type="button"
              className="orders-tcs-panel__close"
              onClick={() => setLiveTrack(null)}
            >
              Close
            </button>
          </div>
          <p className="orders-tcs-panel__summary">{liveTrack.shipmentsummary}</p>
          <ul className="orders-tcs-panel__list">
            {(liveTrack.checkpoints || []).map((cp, idx) => (
              <li key={`${cp.datetime}-${idx}`}>
                <span>{cp.status}</span>
                <small>
                  {cp.datetime} {cp.recievedby ? `· ${cp.recievedby}` : ''}
                </small>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
