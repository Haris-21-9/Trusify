import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Users,
  ShieldCheck,
  ShoppingBag,
  RotateCcw,
  Search,
  RefreshCw,
} from 'lucide-react';
import {
  fetchAdminBuyersApi,
  deleteBuyerApi,
  getAuthToken,
} from '../../api/adminApi';
import BuyersRegistryTable from './sections/BuyersRegistryTable/BuyersRegistryTable';
import BuyerProductLedgerDrawer from './sections/BuyerProductLedgerDrawer/BuyerProductLedgerDrawer';
import ConfirmActionModal from '../../components/ConfirmActionModal/ConfirmActionModal';
import './BuyersManagementPage.css';

const FILTER_PILLS = [
  { id: 'all', label: 'All Buyers' },
  { id: 'verified', label: 'WhatsApp Verified' },
  { id: 'returns', label: 'Has Returns' },
  { id: 'reviewers', label: 'Top Reviewers' },
];

export default function BuyersManagementPage({
  buyers: initialBuyers = [],
  summary: initialSummary = null,
  searchQuery = '',
  selectedBuyerId = null,
  onSelectBuyerId,
  onSyncBuyers,
  onBuyerDeleted,
  onShowToast,
}) {
  const [buyers, setBuyers] = useState(initialBuyers);
  const [summary, setSummary] = useState(initialSummary);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [localSearch, setLocalSearch] = useState('');
  const [inspectedBuyer, setInspectedBuyer] = useState(null);
  const [buyerToDelete, setBuyerToDelete] = useState(null);
  const [deletingBuyer, setDeletingBuyer] = useState(false);

  const onShowToastRef = useRef(onShowToast);
  const onSyncBuyersRef = useRef(onSyncBuyers);
  useEffect(() => {
    onShowToastRef.current = onShowToast;
    onSyncBuyersRef.current = onSyncBuyers;
  }, [onShowToast, onSyncBuyers]);

  const loadBuyers = useCallback(async ({ silent = false } = {}) => {
    if (!getAuthToken()) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetchAdminBuyersApi();
      if (res?.success && Array.isArray(res.buyers)) {
        setBuyers(res.buyers);
        setSummary(res.summary || null);
        if (onSyncBuyersRef.current) {
          onSyncBuyersRef.current(res.buyers, res.summary || null);
        }
      }
    } catch (err) {
      if (!silent && onShowToastRef.current) {
        onShowToastRef.current(err.message || 'Failed to load buyers directory.', 'danger');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBuyers();
  }, [loadBuyers]);

  useEffect(() => {
    if (Array.isArray(initialBuyers) && initialBuyers.length > 0 && buyers.length === 0) {
      setBuyers(initialBuyers);
    }
  }, [initialBuyers, buyers.length]);

  useEffect(() => {
    if (!selectedBuyerId || buyers.length === 0) return;
    const match = buyers.find((b) => String(b._id) === String(selectedBuyerId));
    if (match) {
      setInspectedBuyer(match);
    }
  }, [selectedBuyerId, buyers]);

  const effectiveQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filterCounts = useMemo(
    () => ({
      all: buyers.length,
      verified: buyers.filter((b) => b.isWhatsAppVerified).length,
      returns: buyers.filter((b) => Number(b.totalReturnedItems || 0) > 0).length,
      reviewers: buyers.filter((b) => Number(b.totalRatedItems || 0) > 0).length,
    }),
    [buyers]
  );

  const filteredBuyers = useMemo(() => {
    return buyers.filter((buyer) => {
      if (activeFilter === 'verified' && !buyer.isWhatsAppVerified) return false;
      if (activeFilter === 'returns' && Number(buyer.totalReturnedItems || 0) === 0) {
        return false;
      }
      if (activeFilter === 'reviewers' && Number(buyer.totalRatedItems || 0) === 0) {
        return false;
      }

      if (!effectiveQuery) return true;

      const matchesIdentity =
        (buyer.name || '').toLowerCase().includes(effectiveQuery) ||
        (buyer.email || '').toLowerCase().includes(effectiveQuery) ||
        (buyer.whatsappNumber || '').toLowerCase().includes(effectiveQuery) ||
        (buyer.phone || '').toLowerCase().includes(effectiveQuery);

      if (matchesIdentity) return true;

      const history = Array.isArray(buyer.productHistory) ? buyer.productHistory : [];
      return history.some(
        (item) =>
          (item.productTitle || '').toLowerCase().includes(effectiveQuery) ||
          (item.vendorStoreName || '').toLowerCase().includes(effectiveQuery)
      );
    });
  }, [buyers, activeFilter, effectiveQuery]);

  const kpis = useMemo(() => {
    const totalBuyers = summary?.totalBuyers ?? buyers.length;
    const verifiedCount =
      summary?.whatsAppVerifiedBuyers ??
      buyers.filter((b) => b.isWhatsAppVerified).length;
    const itemsPurchased =
      summary?.totalItemsPurchased ??
      buyers.reduce((sum, b) => sum + Number(b.totalItemsPurchased || 0), 0);
    const returnedItems =
      summary?.totalReturnedItems ??
      buyers.reduce((sum, b) => sum + Number(b.totalReturnedItems || 0), 0);
    const ratedItems =
      summary?.totalRatedItems ??
      buyers.reduce((sum, b) => sum + Number(b.totalRatedItems || 0), 0);

    return {
      totalBuyers,
      verifiedCount,
      itemsPurchased,
      returnedItems,
      ratedItems,
    };
  }, [summary, buyers]);

  const handleCloseDrawer = () => {
    setInspectedBuyer(null);
    if (onSelectBuyerId) onSelectBuyerId(null);
  };

  const handleConfirmDeleteBuyer = async () => {
    if (!buyerToDelete?._id || deletingBuyer) return;
    setDeletingBuyer(true);
    try {
      const res = await deleteBuyerApi(buyerToDelete._id);
      if (inspectedBuyer?._id === buyerToDelete._id) {
        handleCloseDrawer();
      }
      await loadBuyers({ silent: true });
      if (onBuyerDeleted) await onBuyerDeleted(buyerToDelete._id);
      if (onShowToast) {
        onShowToast(
          res?.message || `Deleted buyer ${buyerToDelete.name} and cascading records.`,
          'success'
        );
      }
      setBuyerToDelete(null);
    } catch (err) {
      if (onShowToast) {
        onShowToast(err.message || 'Failed to delete buyer.', 'danger');
      }
    } finally {
      setDeletingBuyer(false);
    }
  };

  return (
    <div className="buyers-mgmt-page">
      <section className="buyers-mgmt-kpis" aria-label="Buyer Directory Metrics">
        <div className="buyers-kpi-card">
          <div className="buyers-kpi-card__top">
            <span>Total Registered Buyers</span>
            <Users size={16} className="buyers-kpi-icon" />
          </div>
          <strong className="tabular-nums">{kpis.totalBuyers}</strong>
          <small>Customer accounts across Trusify</small>
        </div>

        <div className="buyers-kpi-card">
          <div className="buyers-kpi-card__top">
            <span>WhatsApp 2FA Verified</span>
            <ShieldCheck size={16} className="buyers-kpi-icon is-emerald" />
          </div>
          <strong className="tabular-nums">{kpis.verifiedCount}</strong>
          <small>OTP-authenticated shopper profiles</small>
        </div>

        <div className="buyers-kpi-card">
          <div className="buyers-kpi-card__top">
            <span>Total Items Purchased</span>
            <ShoppingBag size={16} className="buyers-kpi-icon is-orange" />
          </div>
          <strong className="tabular-nums">{kpis.itemsPurchased}</strong>
          <small>Verified units ordered across vendors</small>
        </div>

        <div className="buyers-kpi-card">
          <div className="buyers-kpi-card__top">
            <span>Returned / Rated Items</span>
            <RotateCcw size={16} className="buyers-kpi-icon is-amber" />
          </div>
          <strong className="tabular-nums">
            {kpis.returnedItems} / {kpis.ratedItems}
          </strong>
          <small>
            {kpis.returnedItems} returned · {kpis.ratedItems} product reviews
          </small>
        </div>
      </section>

      <section className="buyers-directory-card">
        <div className="buyers-directory-header">
          <div>
            <h2>Buyers Directory &amp; Product Activity</h2>
            <p>
              Inspect WhatsApp 2FA verification, purchase volume, return reasons, and per-product ratings across every buyer
            </p>
          </div>

          <button
            type="button"
            className="buyers-dir-refresh-btn"
            onClick={() => loadBuyers()}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'is-spinning' : ''} />
            <span>{loading ? 'Syncing...' : 'Sync Live'}</span>
          </button>
        </div>

        <div className="buyers-directory-toolbar">
          <div className="buyers-directory-tabs" role="tablist">
            {FILTER_PILLS.map((pill) => (
              <button
                key={pill.id}
                type="button"
                role="tab"
                aria-selected={activeFilter === pill.id}
                className={`buyers-dir-tab ${
                  activeFilter === pill.id ? 'is-active' : ''
                }`}
                onClick={() => setActiveFilter(pill.id)}
              >
                <span>{pill.label}</span>
                <span className="buyers-dir-tab-count tabular-nums">
                  {filterCounts[pill.id]}
                </span>
              </button>
            ))}
          </div>

          <div className="buyers-directory-search">
            <Search size={15} className="buyers-dir-search-icon" />
            <input
              type="search"
              className="buyers-dir-search-input"
              placeholder="Search buyer, WhatsApp, or product..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
            />
          </div>
        </div>

        <BuyersRegistryTable
          buyers={filteredBuyers}
          onInspectBuyer={(buyer) => {
            setInspectedBuyer(buyer);
            if (onSelectBuyerId) onSelectBuyerId(buyer._id);
          }}
          onDeleteBuyer={setBuyerToDelete}
        />
      </section>

      <BuyerProductLedgerDrawer buyer={inspectedBuyer} onClose={handleCloseDrawer} />

      <ConfirmActionModal
        isOpen={Boolean(buyerToDelete)}
        tone="danger"
        loading={deletingBuyer}
        title={`Delete Buyer "${buyerToDelete?.name || ''}"?`}
        message="This permanently removes the buyer account from MongoDB and cascades to delete all of their MasterOrders, SubOrders, ReturnRequests, Reviews, Smart Closet items, Trade-In requests, and Visitor Sessions."
        confirmLabel="Delete Buyer Permanently"
        onCancel={() => setBuyerToDelete(null)}
        onConfirm={handleConfirmDeleteBuyer}
      />
    </div>
  );
}
