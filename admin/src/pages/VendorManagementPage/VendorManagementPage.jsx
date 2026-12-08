import { useState, useEffect, useCallback, useRef } from 'react';
import {
  UserPlus,
  Search,
  RefreshCw,
  ShieldCheck,
  KeyRound,
  RotateCw,
  Users,
} from 'lucide-react';
import {
  fetchManagedVendorsApi,
  provisionVendorApi,
  updateVendorCredentialsApi,
  launchVendorTerminalApi,
  deleteVendorApi,
  getAuthToken,
} from '../../api/adminApi';
import VendorCredentialsTable from './sections/VendorCredentialsTable/VendorCredentialsTable';
import ProvisionVendorModal from './sections/ProvisionVendorModal/ProvisionVendorModal';
import ConfirmActionModal from '../../components/ConfirmActionModal/ConfirmActionModal';
import './VendorManagementPage.css';

const STATUS_TABS = ['All', 'Approved', 'Pending', 'Flagged', 'Suspended'];

export default function VendorManagementPage({
  vendors: overviewVendors = [],
  searchQuery = '',
  onUpdateStatus,
  onInspectVendor,
  onShowToast,
  onSyncVendorsList,
  onVendorDeleted,
}) {
  const [managedVendors, setManagedVendors] = useState(overviewVendors);
  const [loading, setLoading] = useState(false);
  const [savingCredentials, setSavingCredentials] = useState(false);
  const [launchingVendorId, setLaunchingVendorId] = useState(null);
  const [statusTab, setStatusTab] = useState('All');
  const [localSearch, setLocalSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [vendorToDelete, setVendorToDelete] = useState(null);
  const [deletingVendor, setDeletingVendor] = useState(false);

  const onShowToastRef = useRef(onShowToast);
  const onSyncVendorsListRef = useRef(onSyncVendorsList);
  useEffect(() => {
    onShowToastRef.current = onShowToast;
    onSyncVendorsListRef.current = onSyncVendorsList;
  }, [onShowToast, onSyncVendorsList]);

  const loadManagedVendors = useCallback(async ({ silent = false } = {}) => {
    if (!getAuthToken()) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetchManagedVendorsApi();
      if (res?.success && Array.isArray(res.vendors)) {
        setManagedVendors(res.vendors);
        if (onSyncVendorsListRef.current) onSyncVendorsListRef.current(res.vendors);
      }
    } catch (err) {
      if (!silent && onShowToastRef.current) {
        onShowToastRef.current(
          err.message || 'Unable to load vendor credential directory.',
          'danger'
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadManagedVendors();
  }, [loadManagedVendors]);

  // Keep local list synchronized when status, financials, or new vendors arrive from overview polling
  useEffect(() => {
    if (!overviewVendors || overviewVendors.length === 0) return;
    setManagedVendors((prev) => {
      if (prev.length === 0) return overviewVendors;
      const overviewMap = new Map(overviewVendors.map((v) => [v._id, v]));
      const merged = prev.map((v) => {
        const fresh = overviewMap.get(v._id);
        return fresh
          ? {
              ...v,
              status: fresh.status,
              grossSales: fresh.grossSales,
              totalOrders: fresh.totalOrders,
              pendingPayout: fresh.pendingPayout,
              rating: fresh.rating,
              returnRate: fresh.returnRate,
            }
          : v;
      });
      const existingIds = new Set(prev.map((v) => v._id));
      const added = overviewVendors.filter((v) => !existingIds.has(v._id));
      return added.length > 0 ? [...added, ...merged] : merged;
    });
  }, [overviewVendors]);

  const effectiveQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredVendors = managedVendors.filter((vendor) => {
    const matchesStatus = statusTab === 'All' || vendor.status === statusTab;
    const vendorId = String(vendor.vendorUserId || '').toLowerCase();
    const matchesQuery =
      !effectiveQuery ||
      vendorId.includes(effectiveQuery) ||
      (vendor.storeName || '').toLowerCase().includes(effectiveQuery) ||
      (vendor.ownerName || vendor.name || '').toLowerCase().includes(effectiveQuery) ||
      (vendor.email || '').toLowerCase().includes(effectiveQuery) ||
      (vendor.city || '').toLowerCase().includes(effectiveQuery);

    return matchesStatus && matchesQuery;
  });

  const counts = {
    All: managedVendors.length,
    Approved: managedVendors.filter((v) => v.status === 'Approved').length,
    Pending: managedVendors.filter((v) => v.status === 'Pending').length,
    Flagged: managedVendors.filter((v) => v.status === 'Flagged').length,
    Suspended: managedVendors.filter((v) => v.status === 'Suspended').length,
    sellerResets: managedVendors.filter((v) => v.passwordResetBy === 'seller').length,
    provisioned: managedVendors.filter((v) => Boolean(v.issuedPassword)).length,
  };

  const handleOpenProvisionModal = () => {
    setEditingVendor(null);
    setModalOpen(true);
  };

  const handleOpenEditCredentials = (vendor) => {
    setEditingVendor(vendor);
    setModalOpen(true);
  };

  const handleSaveCredentials = async (payload, vendorId) => {
    setSavingCredentials(true);
    try {
      const res = vendorId
        ? await updateVendorCredentialsApi(vendorId, payload)
        : await provisionVendorApi(payload);

      if (res?.vendor) {
        setManagedVendors((prev) => {
          const exists = prev.some((v) => v._id === res.vendor._id);
          const nextList = exists
            ? prev.map((v) => (v._id === res.vendor._id ? res.vendor : v))
            : [res.vendor, ...prev];
          if (onSyncVendorsList) onSyncVendorsList(nextList);
          return nextList;
        });
      }
      await loadManagedVendors({ silent: true });
      setModalOpen(false);
      setEditingVendor(null);
      if (onShowToast) {
        onShowToast(
          res?.message || 'Vendor credentials saved and synced.',
          'success'
        );
      }
      return true;
    } catch (err) {
      if (onShowToast) {
        onShowToast(err.message || 'Failed to save vendor credentials.', 'danger');
      }
      return false;
    } finally {
      setSavingCredentials(false);
    }
  };

  const handleLaunchTerminal = async (vendor) => {
    if (!vendor?._id || launchingVendorId) return;
    const isLocalhost =
      typeof window !== 'undefined' &&
      ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
    const sellerOrigin =
      import.meta.env?.VITE_SELLER_URL ||
      (isLocalhost ? 'http://localhost:3002' : 'https://trusify-seller.vercel.app');
    const targetTab = window.open('about:blank', '_blank');

    setLaunchingVendorId(vendor._id);
    try {
      const res = await launchVendorTerminalApi(vendor._id, sellerOrigin);
      const baseUrl = res?.launchUrl;
      if (baseUrl) {
        const sep = baseUrl.includes('?') ? '&' : '?';
        const finalUrl = `${baseUrl}${sep}adminUrl=${encodeURIComponent(window.location.origin)}`;
        if (targetTab && !targetTab.closed) {
          targetTab.location.href = finalUrl;
        } else {
          window.open(finalUrl, '_blank', 'noopener,noreferrer');
        }
        if (onShowToast) {
          onShowToast(`Opened ${vendor.storeName || 'vendor'} Seller Terminal.`, 'success');
        }
      } else {
        if (targetTab && !targetTab.closed) targetTab.close();
        if (onShowToast) onShowToast('Launch URL was not returned by server.', 'danger');
      }
    } catch (err) {
      if (targetTab && !targetTab.closed) targetTab.close();
      if (onShowToast) {
        onShowToast(err.message || 'Failed to launch vendor terminal.', 'danger');
      }
    } finally {
      setLaunchingVendorId(null);
    }
  };

  const handleConfirmDeleteVendor = async () => {
    if (!vendorToDelete?._id || deletingVendor) return;
    setDeletingVendor(true);
    try {
      const res = await deleteVendorApi(vendorToDelete._id);
      const nextList = managedVendors.filter((v) => v._id !== vendorToDelete._id);
      setManagedVendors(nextList);
      if (onSyncVendorsList) onSyncVendorsList(nextList);
      if (onVendorDeleted) await onVendorDeleted(vendorToDelete._id);
      if (onShowToast) {
        onShowToast(
          res?.message || `Deleted ${vendorToDelete.storeName} and all cascading records.`,
          'success'
        );
      }
      setVendorToDelete(null);
    } catch (err) {
      if (onShowToast) {
        onShowToast(err.message || 'Failed to delete vendor.', 'danger');
      }
    } finally {
      setDeletingVendor(false);
    }
  };

  return (
    <div className="vendor-mgmt-page">
      {/* Top KPI Summary Cards */}
      <section className="vendor-mgmt-kpis" aria-label="Vendor Directory Metrics">
        <div className="vendor-kpi-box">
          <div className="vendor-kpi-box__top">
            <span>Registered Vendors</span>
            <Users size={16} className="vendor-kpi-icon" />
          </div>
          <strong className="tabular-nums">{counts.All}</strong>
          <small>{counts.Approved} Approved active storefronts</small>
        </div>

        <div className="vendor-kpi-box">
          <div className="vendor-kpi-box__top">
            <span>Provisioned Credentials</span>
            <KeyRound size={16} className="vendor-kpi-icon is-orange" />
          </div>
          <strong className="tabular-nums">{counts.provisioned}</strong>
          <small>Synced bcrypt + issued password records</small>
        </div>

        <div className="vendor-kpi-box">
          <div className="vendor-kpi-box__top">
            <span>Reset by Seller Audit</span>
            <RotateCw size={16} className="vendor-kpi-icon is-amber" />
          </div>
          <strong className="tabular-nums">{counts.sellerResets}</strong>
          <small>Self-service vendor password syncs</small>
        </div>

        <div className="vendor-kpi-box">
          <div className="vendor-kpi-box__top">
            <span>KYC &amp; Quality Attention</span>
            <ShieldCheck size={16} className="vendor-kpi-icon is-emerald" />
          </div>
          <strong className="tabular-nums">{counts.Pending + counts.Flagged}</strong>
          <small>
            {counts.Pending} Pending · {counts.Flagged} Flagged
          </small>
        </div>
      </section>

      {/* Main Directory Card */}
      <section className="vendor-directory-card">
        <div className="vendor-directory-header">
          <div>
            <h2>Vendor Directory &amp; Credential Lifecycle</h2>
            <p>
              Assign Vendor User IDs, issue/reset login credentials, audit seller-initiated password syncs &amp; launch store terminals
            </p>
          </div>

          <div className="vendor-directory-cta">
            <button
              type="button"
              className="vendor-dir-refresh-btn"
              onClick={() => loadManagedVendors()}
              disabled={loading}
              title="Refresh live synced credentials from MongoDB"
            >
              <RefreshCw size={14} className={loading ? 'is-spinning' : ''} />
              <span>{loading ? 'Syncing...' : 'Sync Live'}</span>
            </button>

            <button
              type="button"
              className="vendor-dir-provision-btn"
              onClick={handleOpenProvisionModal}
            >
              <UserPlus size={15} />
              <span>+ Provision New Vendor</span>
            </button>
          </div>
        </div>

        <div className="vendor-directory-toolbar">
          <div className="vendor-directory-tabs" role="tablist">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusTab === tab}
                className={`vendor-dir-tab ${statusTab === tab ? 'is-active' : ''}`}
                onClick={() => setStatusTab(tab)}
              >
                <span>{tab}</span>
                <span className="vendor-dir-tab-count tabular-nums">{counts[tab]}</span>
              </button>
            ))}
          </div>

          <div className="vendor-directory-search">
            <Search size={15} className="vendor-dir-search-icon" />
            <input
              type="search"
              className="vendor-dir-search-input"
              placeholder="Search VND-ID, store, owner, email..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
            />
          </div>
        </div>

        <VendorCredentialsTable
          vendors={filteredVendors}
          launchingVendorId={launchingVendorId}
          onSetCredentials={handleOpenEditCredentials}
          onLaunchTerminal={handleLaunchTerminal}
          onInspectVendor={onInspectVendor}
          onUpdateStatus={onUpdateStatus}
          onDeleteVendor={setVendorToDelete}
          onCopySuccess={(msg) => onShowToast && onShowToast(msg, 'success')}
        />
      </section>

      <ProvisionVendorModal
        isOpen={modalOpen}
        editingVendor={editingVendor}
        saving={savingCredentials}
        onClose={() => {
          setModalOpen(false);
          setEditingVendor(null);
        }}
        onSubmit={handleSaveCredentials}
      />

      <ConfirmActionModal
        isOpen={Boolean(vendorToDelete)}
        tone="danger"
        loading={deletingVendor}
        title={`Delete Vendor "${vendorToDelete?.storeName || vendorToDelete?.name || ''}"?`}
        message="This permanently deletes the seller account from MongoDB and cascades to remove all of their Products, SubOrders, ReturnRequests, Reviews, TradeIns, and Notifications across every terminal."
        confirmLabel="Delete Vendor Permanently"
        onCancel={() => setVendorToDelete(null)}
        onConfirm={handleConfirmDeleteVendor}
      />
    </div>
  );
}
