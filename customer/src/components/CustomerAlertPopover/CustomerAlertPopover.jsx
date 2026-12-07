import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Bell,
  Package,
  Truck,
  CheckCheck,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import axiosClient from '../../api/axiosConfig.js';
import './CustomerAlertPopover.css';

const formatRelativeTime = (isoDate) => {
  if (!isoDate) return '';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return '';
  const mins = Math.floor((Date.now() - dt.getTime()) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return dt.toLocaleDateString('en-PK', { month: 'short', day: 'numeric' });
};

export const CustomerAlertPopover = ({ currentUser, onOpenTracking }) => {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const popoverRef = useRef(null);

  const customerId = currentUser?._id || currentUser?.id || '';

  const loadNotifications = useCallback(async () => {
    const token =
      localStorage.getItem('trusify_customer_token') ||
      localStorage.getItem('trusify_token');
    if (!token || !customerId) return;

    setLoading(true);
    try {
      const res = await axiosClient.get(
        `/notifications?role=customer&userId=${encodeURIComponent(customerId)}`
      );
      if (res.data?.success) {
        setNotifications(
          Array.isArray(res.data.notifications) ? res.data.notifications : []
        );
        setUnreadCount(Number(res.data.unreadCount || 0));
      }
    } catch {
      // Keep clean empty state if offline
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    if (!currentUser) {
      setNotifications([]);
      setUnreadCount(0);
      return undefined;
    }
    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, [currentUser, loadNotifications]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!currentUser) return null;

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);
    try {
      await axiosClient.patch('/notifications/read-all', {
        role: 'customer',
        userId: customerId,
      });
    } catch {
      // Ignore network errors
    }
  };

  const handleInspect = async (item) => {
    setOpen(false);
    if (!item.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        await axiosClient.patch(`/notifications/${item._id}/read`, {
          isRead: true,
          role: 'customer',
          userId: customerId,
        });
      } catch {
        // Ignore network errors
      }
    }

    if (onOpenTracking) {
      onOpenTracking(item.referenceId || '');
    }
  };

  return (
    <div className="customer-alert-wrap" ref={popoverRef}>
      <button
        type="button"
        className={`navbar__icon-btn customer-alert-btn ${
          open ? 'is-open' : ''
        }`}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Order notifications"
        aria-expanded={open}
        title="Order & Parcel Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="navbar__badge navbar__badge--orange">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="customer-alert-popover"
          role="dialog"
          aria-label="Customer Notifications"
        >
          <div className="customer-alert-popover__head">
            <div className="customer-alert-popover__title">
              <Bell size={15} />
              <span>Order Alerts</span>
              {unreadCount > 0 && (
                <span className="customer-alert-popover__pill">
                  {unreadCount} new
                </span>
              )}
            </div>
            <button
              type="button"
              className="customer-alert-popover__mark-all"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
            >
              <CheckCheck size={13} />
              Mark All Read
            </button>
          </div>

          <div className="customer-alert-popover__list">
            {loading && notifications.length === 0 ? (
              <div className="customer-alert-popover__empty">
                <span>Loading order alerts...</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="customer-alert-popover__empty">
                <CheckCircle2 size={20} />
                <strong>No order updates yet</strong>
                <span>Order confirmations and courier dispatch alerts appear here.</span>
              </div>
            ) : (
              notifications.map((item) => {
                const isSuccess = item.severity === 'success' || item.type === 'order';
                const Icon = item.type === 'dispatch' ? Truck : Package;

                return (
                  <div
                    key={item._id}
                    className={`customer-alert-item ${
                      !item.isRead ? 'is-unread' : ''
                    }`}
                  >
                    <div
                      className={`customer-alert-item__icon ${
                        isSuccess ? 'is-success' : 'is-accent'
                      }`}
                    >
                      <Icon size={14} />
                    </div>
                    <div className="customer-alert-item__body">
                      <div className="customer-alert-item__top">
                        <span className="customer-alert-item__tag">
                          {!item.isRead && (
                            <i className="customer-alert-item__dot" />
                          )}
                          {item.type === 'dispatch' ? 'Shipment' : 'Order Update'}
                        </span>
                        <span className="customer-alert-item__time">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>
                      <strong className="customer-alert-item__title">
                        {item.title}
                      </strong>
                      <p className="customer-alert-item__msg">{item.message}</p>
                      <button
                        type="button"
                        className="customer-alert-item__inspect"
                        onClick={() => handleInspect(item)}
                      >
                        <span>Inspect</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
