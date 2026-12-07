import { PackageCheck, Truck, Clock, ArrowRight } from 'lucide-react';
import { formatPKR } from '../../../../constants/couriers';
import './IncomingSubOrders.css';

export default function IncomingSubOrders({
  subOrders,
  onMarkPacked,
  onOpenDispatch,
  onViewAllOrders,
}) {
  const actionableQueue = subOrders.filter(
    (order) => order.status === 'Pending' || order.status === 'Packed'
  );

  return (
    <section
      className="incoming-orders-panel stagger-5"
      aria-label="Incoming Vendor Sub-Orders"
    >
      <div className="section-card-header">
        <div className="section-title-group">
          <div className="section-icon-pill is-orange">
            <Truck size={17} />
          </div>
          <div>
            <h2 className="section-heading">Incoming Vendor Sub-Orders</h2>
            <p className="section-subheading">
              Scoped exclusively to your store&apos;s items — pack and attach courier tracking
            </p>
          </div>
        </div>

        <button type="button" className="view-pipeline-btn" onClick={onViewAllOrders}>
          <span>Full Fulfillment Pipeline</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {actionableQueue.length === 0 ? (
        <div className="empty-queue-box">
          <PackageCheck size={24} />
          <p>
            {subOrders.length === 0
              ? 'No incoming sub-orders yet. Orders placed by customers will appear here.'
              : 'All active sub-orders have been dispatched! Check pipeline for tracking logs.'}
          </p>
        </div>
      ) : (
        <div className="suborders-table-wrap">
          <table className="suborders-table">
            <thead>
              <tr>
                <th>Sub-Order</th>
                <th>Customer &amp; Destination</th>
                <th>Vendor Items</th>
                <th>Net Payout</th>
                <th>Status &amp; SLA</th>
                <th className="align-right">Fulfillment Actions</th>
              </tr>
            </thead>
            <tbody>
              {actionableQueue.map((order, idx) => (
                <tr key={order.subOrderId} className={`order-row stagger-${(idx % 4) + 1}`}>
                  <td>
                    <div className="order-id-cell">
                      <span className="suborder-code tabular-nums">{order.subOrderId}</span>
                      <span className="master-code tabular-nums">{order.masterOrderId}</span>
                    </div>
                  </td>
                  <td>
                    <div className="customer-cell">
                      <span className="customer-name-strong">{order.customerName}</span>
                      <span className="customer-dest">{order.destination}</span>
                    </div>
                  </td>
                  <td>
                    <div className="items-cell">
                      {order.items.map((item) => (
                        <span key={item.productId} className="item-summary-line">
                          <strong className="tabular-nums">{item.qty}×</strong> {item.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div className="payout-cell">
                      <span className="net-amount tabular-nums">{formatPKR(order.netPayout)}</span>
                      <span className="fee-deducted tabular-nums">
                        -{formatPKR(order.commissionAmount)} fee
                      </span>
                    </div>
                  </td>
                  <td>
                    <div className="status-sla-cell">
                      <span
                        className={`order-status-pill ${
                          order.status === 'Pending' ? 'is-pending' : 'is-packed'
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="sla-hint">
                        <Clock size={11} />
                        {order.slaLabel}
                      </span>
                    </div>
                  </td>
                  <td className="align-right">
                    <div className="order-actions-row">
                      {order.status === 'Pending' && (
                        <button
                          type="button"
                          className="btn-mark-packed"
                          onClick={() => onMarkPacked(order.subOrderId)}
                        >
                          <PackageCheck size={14} />
                          <span>Mark Packed</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-dispatch-courier"
                        onClick={() => onOpenDispatch(order)}
                      >
                        <Truck size={14} />
                        <span>Dispatch Courier</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
