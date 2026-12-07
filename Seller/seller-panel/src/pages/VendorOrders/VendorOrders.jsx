import { useState } from 'react';
import {
  Search,
  PackageCheck,
  Truck,
  CheckCircle2,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  MapPin,
  Printer,
  XCircle,
} from 'lucide-react';
import './VendorOrders.css';
import { formatPKR } from '../../constants/couriers';

const PIPELINE_TABS = ['All', 'Pending', 'Packed', 'Shipped', 'Delivered', 'Returned'];

export default function VendorOrders({
  subOrders,
  searchQuery: externalSearch = '',
  onMarkPacked,
  onOpenDispatch,
  onMarkDelivered,
  onOpenTcsModal,
  onPrintTcsPdf,
  onCancelTcsCn,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState(subOrders[0]?.subOrderId || null);

  const countByStatus = (status) =>
    status === 'All'
      ? subOrders.length
      : subOrders.filter((o) => o.status === status).length;

  const filteredOrders = subOrders.filter((order) => {
    const matchesStatus = statusFilter === 'All' || order.status === statusFilter;
    const q = (searchQuery || externalSearch).trim().toLowerCase();
    const matchesQuery =
      !q ||
      order.subOrderId.toLowerCase().includes(q) ||
      order.masterOrderId.toLowerCase().includes(q) ||
      order.customerName.toLowerCase().includes(q) ||
      (order.trackingId && order.trackingId.toLowerCase().includes(q));
    return matchesStatus && matchesQuery;
  });

  const getStatusClass = (status) => {
    if (status === 'Pending') return 'is-pending';
    if (status === 'Packed') return 'is-packed';
    if (status === 'Shipped') return 'is-shipped';
    if (status === 'Delivered') return 'is-delivered';
    return 'is-returned';
  };

  return (
    <div className="vendor-orders-page">
      {/* Pipeline Filter Header */}
      <div className="orders-pipeline-bar stagger-1">
        <div className="pipeline-tabs-list" role="tablist" aria-label="Order fulfillment stages">
          {PIPELINE_TABS.map((stage) => (
            <button
              key={stage}
              type="button"
              role="tab"
              aria-selected={statusFilter === stage}
              className={`pipeline-tab-btn ${statusFilter === stage ? 'is-active' : ''}`}
              onClick={() => setStatusFilter(stage)}
            >
              <span>{stage}</span>
              <span className="pipeline-tab-count tabular-nums">{countByStatus(stage)}</span>
            </button>
          ))}
        </div>

        <div className="orders-search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search order, customer, tracking ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Sub-Order Cards List */}
      <div className="orders-stack stagger-2">
        {filteredOrders.map((order) => {
          const isExpanded = expandedOrderId === order.subOrderId;

          return (
            <article key={order.subOrderId} className="pipeline-order-card">
              <div className="pipeline-card-main">
                <div className="order-col-id">
                  <div className="id-top-line">
                    <span className="pipeline-subid tabular-nums">{order.subOrderId}</span>
                    <span className={`pipeline-status-pill ${getStatusClass(order.status)}`}>
                      {order.status}
                    </span>
                  </div>
                  <span className="pipeline-masterid tabular-nums">
                    Master: {order.masterOrderId} · {order.orderedAt}
                  </span>
                </div>

                <div className="order-col-buyer">
                  <span className="buyer-name-text">{order.customerName}</span>
                  <span className="buyer-city-line">
                    <MapPin size={12} />
                    {order.destination}
                  </span>
                </div>

                <div className="order-col-items">
                  {order.items.map((item) => (
                    <span key={item.productId} className="pipeline-item-line">
                      <strong className="tabular-nums">{item.qty}×</strong> {item.name}
                    </span>
                  ))}
                </div>

                <div className="order-col-financials">
                  <span className="pipeline-net tabular-nums">{formatPKR(order.netPayout)}</span>
                  <span className="pipeline-gross tabular-nums">
                    Gross {formatPKR(order.grossAmount)} (-{formatPKR(order.commissionAmount)})
                  </span>
                </div>

                <div className="order-col-courier">
                  {order.tcsConsignmentNumber ? (
                    <div className="tracking-pill-group">
                      <span className="tcs-cn-badge tabular-nums">
                        TCS CN: {order.tcsConsignmentNumber}
                      </span>
                      <span className="tracking-code-text tabular-nums">
                        {order.tcsCurrentStatus || order.trackingId}
                      </span>
                    </div>
                  ) : order.trackingId ? (
                    <div className="tracking-pill-group">
                      <span className="courier-name-chip">{order.courier}</span>
                      <span className="tracking-code-text tabular-nums">{order.trackingId}</span>
                    </div>
                  ) : (
                    <span className="awaiting-tracking-text">{order.slaLabel}</span>
                  )}
                </div>

                <div className="order-col-actions">
                  {order.status === 'Pending' && (
                    <button
                      type="button"
                      className="pipeline-btn-secondary"
                      onClick={() => onMarkPacked(order.subOrderId)}
                    >
                      <PackageCheck size={14} />
                      <span>Pack</span>
                    </button>
                  )}

                  {(order.status === 'Pending' || order.status === 'Packed') && (
                    <>
                      {onOpenTcsModal && (
                        <button
                          type="button"
                          className="pipeline-btn-tcs"
                          onClick={() => onOpenTcsModal(order)}
                          title="Book TCS Express Rider & Generate Official CN"
                        >
                          <Truck size={14} />
                          <span>Book TCS Rider</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="pipeline-btn-orange"
                        onClick={() => onOpenDispatch(order)}
                      >
                        <Truck size={14} />
                        <span>Dispatch</span>
                      </button>
                    </>
                  )}

                  {order.tcsConsignmentNumber && (
                    <>
                      {onPrintTcsPdf && (
                        <button
                          type="button"
                          className="pipeline-btn-tcs-outline"
                          onClick={() => onPrintTcsPdf(order.tcsConsignmentNumber)}
                          title="Print Official 6x4 TCS Thermal Label PDF"
                        >
                          <Printer size={13} />
                          <span>6x4 PDF</span>
                        </button>
                      )}
                      {onOpenTcsModal && (
                        <button
                          type="button"
                          className="pipeline-btn-tcs-outline"
                          onClick={() => onOpenTcsModal(order)}
                          title="Live TCS Tracking Checkpoints"
                        >
                          <MapPin size={13} />
                          <span>Live TCS</span>
                        </button>
                      )}
                      {order.status !== 'Delivered' &&
                        order.tcsCurrentStatus !== 'Booking Cancelled' &&
                        onCancelTcsCn && (
                          <button
                            type="button"
                            className="pipeline-btn-tcs-danger"
                            onClick={() => onCancelTcsCn(order)}
                            title="Cancel unpicked TCS Pickup"
                          >
                            <XCircle size={13} />
                            <span>Cancel CN</span>
                          </button>
                        )}
                    </>
                  )}

                  {order.status === 'Shipped' && (
                    <button
                      type="button"
                      className="pipeline-btn-emerald"
                      onClick={() => onMarkDelivered(order.subOrderId)}
                    >
                      <CheckCircle2 size={14} />
                      <span>Mark Delivered</span>
                    </button>
                  )}

                  {order.status === 'Returned' && (
                    <span className="returned-note-tag">
                      <RotateCcw size={13} />
                      Exchange
                    </span>
                  )}

                  <button
                    type="button"
                    className="expand-logs-btn"
                    onClick={() =>
                      setExpandedOrderId(isExpanded ? null : order.subOrderId)
                    }
                    aria-expanded={isExpanded}
                    title="Toggle tracking logs"
                  >
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="tracking-logs-panel">
                  <span className="logs-heading">Live Sub-Order Tracking &amp; Sync Logs</span>
                  <ul className="logs-timeline">
                    {order.trackingLogs.map((log, idx) => (
                      <li key={idx} className="log-entry">
                        <span className="log-dot" />
                        <span className="log-time tabular-nums">{log.time}</span>
                        <span className="log-event">{log.event}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          );
        })}

        {filteredOrders.length === 0 && (
          <div className="orders-empty-card">
            <Truck size={26} />
            <p>No vendor sub-orders found in &ldquo;{statusFilter}&rdquo;.</p>
          </div>
        )}
      </div>
    </div>
  );
}
