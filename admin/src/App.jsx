import { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar/Sidebar';
import Topbar from './components/Topbar/Topbar';
import VendorDrawer from './components/VendorDrawer/VendorDrawer';
import LogoutConfirmModal from './components/LogoutConfirmModal/LogoutConfirmModal';
import ConfirmActionModal from './components/ConfirmActionModal/ConfirmActionModal';
import MainDashboard from './pages/MainDashboard/MainDashboard';
import VendorManagementPage from './pages/VendorManagementPage/VendorManagementPage';
import BuyersManagementPage from './pages/BuyersManagementPage/BuyersManagementPage';
import CommissionEngine from './pages/CommissionEngine/CommissionEngine';
import CancellationsAndReturns from './pages/CancellationsAndReturns/CancellationsAndReturns';
import NotificationsPage from './pages/NotificationsPage/NotificationsPage';
import SettingsPage, {
  DEFAULT_PLATFORM_SETTINGS,
} from './pages/SettingsPage/SettingsPage';
import AdminThemeSettingsPage from './pages/AdminThemeSettingsPage/AdminThemeSettingsPage';
import LoginSettingsPage from './pages/LoginSettingsPage/LoginSettingsPage';
import WebsiteSettingsPage, {
  readLocalUnauthBrandDraft,
} from './pages/WebsiteSettingsPage/WebsiteSettingsPage';
import EditProfilePage from './pages/EditProfilePage/EditProfilePage';
import AdminLoginScreen from './components/AdminLoginScreen/AdminLoginScreen';
import { formatCurrencyPKR, getInitials } from './utils/formatters';
import {
  DEFAULT_ADMIN_THEME,
  applyAdminTheme,
  readCachedAdminTheme,
  resolveEffectiveDark,
} from './utils/applyAdminTheme';
import {
  applyBrandIdentity,
  readCachedBrandIdentity,
} from './utils/applyBrandIdentity';
import {
  getAuthToken,
  fetchCurrentAdmin,
  fetchAdminOverview,
  fetchAdminBuyersApi,
  fetchAdminReturns,
  updateVendorStatusApi,
  resolveAlertApi,
  updateReturnStatusApi,
  fetchNotificationsApi,
  markNotificationReadApi,
  markAllNotificationsReadApi,
  deleteNotificationApi,
  clearAllNotificationsApi,
  deleteAdminOrderApi,
  deleteAdminProductApi,
  fetchPlatformSettingsApi,
  updatePlatformSettingsApi,
  fetchBrandConfigApi,
  fetchAdminThemeApi,
  updateAdminThemeApi,
  resetAdminThemeApi,
  updateAdminProfileApi,
  reverseTcsPickupApi,
  cancelTcsShipmentApi,
  trackTcsCnApi,
} from './api/adminApi';

const DEFAULT_ADMIN_PROFILE = {
  _id: '',
  adminUserId: 'ADM-1001',
  name: 'Admin',
  role: 'Super Admin',
  tagline: 'Platform Administrator',
  email: '',
  phone: '',
  avatarUrl: '',
  issuedPassword: '',
  passwordLastResetAt: null,
  avatarInitials: 'AD',
  lastLogin: '',
  loginCount: null,
};

const decodeJwtRole = (token) => {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return '';
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return String(JSON.parse(atob(padded))?.role || '').toLowerCase();
  } catch {
    return '';
  }
};

const consumeIncomingAuthToken = () => {
  if (typeof window === 'undefined') return '';
  try {
    const hash = window.location.hash || '';
    if (hash.startsWith('#authToken=')) {
      const token = decodeURIComponent(hash.slice('#authToken='.length));
      const role = decodeJwtRole(token);
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}`
      );
      if (token && role === 'admin') {
        localStorage.setItem('trusify_admin_token', token);
        localStorage.setItem('trusify_token', token);
      } else if (token && role) {
        return role === 'customer'
          ? 'Access denied: Buyer accounts are strictly blocked from the Admin portal.'
          : 'Access denied: Only Super Admin accounts can access the Admin portal.';
      }
    }
  } catch {
    // Ignore storage/history errors
  }
  return '';
};

const INITIAL_AUTH_BLOCK_ERROR = consumeIncomingAuthToken();

const readStoredTagline = () => {
  try {
    return localStorage.getItem('trusify_admin_tagline') || '';
  } catch {
    return '';
  }
};

const readStoredAdminExtras = () => {
  try {
    const raw = localStorage.getItem('trusify_admin_profile_extras');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const readStoredAdminProfile = () => {
  try {
    const savedTagline = readStoredTagline();
    const extras = readStoredAdminExtras();
    const raw = localStorage.getItem('trusify_user');
    if (!raw) {
      return {
        ...DEFAULT_ADMIN_PROFILE,
        ...extras,
        tagline: extras.tagline || savedTagline || DEFAULT_ADMIN_PROFILE.tagline,
      };
    }
    const parsed = JSON.parse(raw);
    const name = parsed?.name || 'Admin';
    const role =
      parsed?.role === 'admin' ? 'Super Admin' : parsed?.role || 'Super Admin';
    const fallbackAdminId = parsed?._id
      ? `ADM-${String(parsed._id).slice(-4).toUpperCase()}`
      : 'ADM-1001';
    return {
      _id: parsed?._id || '',
      adminUserId: parsed?.adminUserId || extras.adminUserId || fallbackAdminId,
      name,
      role,
      tagline:
        parsed?.tagline || extras.tagline || savedTagline || 'Platform Administrator',
      email: parsed?.email || '',
      phone: parsed?.phone || '',
      avatarUrl: parsed?.avatarUrl || extras.avatarUrl || '',
      issuedPassword: parsed?.issuedPassword || extras.issuedPassword || '',
      passwordLastResetAt:
        parsed?.passwordLastResetAt || extras.passwordLastResetAt || null,
      avatarInitials: getInitials(name, 'AD'),
      lastLogin: parsed?.lastLogin || '',
      loginCount: typeof parsed?.loginCount === 'number' ? parsed.loginCount : null,
    };
  } catch {
    return DEFAULT_ADMIN_PROFILE;
  }
};

const getSessionVisitCount = () => {
  try {
    const alreadyCounted = sessionStorage.getItem('trusify_admin_session_welcomed');
    const current = Number(localStorage.getItem('trusify_admin_visit_count') || 0);
    if (alreadyCounted) {
      return Math.max(1, current);
    }
    const next = current + 1;
    localStorage.setItem('trusify_admin_visit_count', String(next));
    sessionStorage.setItem('trusify_admin_session_welcomed', '1');
    return next;
  } catch {
    return 1;
  }
};

const mapBackendStatusToUi = (storeStatus) => {
  if (storeStatus === 'Active') return 'Approved';
  return storeStatus || 'Pending';
};

const mapUiStatusToBackend = (uiStatus) => {
  if (uiStatus === 'Approved') return 'Active';
  return uiStatus;
};

const normalizeVendor = (vendor) => {
  const rawRate = Number(vendor.commissionRate ?? 0);
  const ratePct = rawRate > 0 && rawRate <= 1 ? Math.round(rawRate * 100) : rawRate;
  const netBalanceOwed = Number(vendor.netBalanceOwed ?? vendor.pendingPayout ?? 0);
  return {
    _id: vendor._id,
    vendorUserId: vendor.vendorUserId || '',
    storeCode: vendor.storeCode || '',
    issuedPassword: vendor.issuedPassword || '',
    phone: vendor.phone || vendor.whatsappNumber || '',
    whatsappNumber: vendor.whatsappNumber || vendor.phone || '',
    isWhatsAppVerified: Boolean(vendor.isWhatsAppVerified),
    storeName: vendor.storeName || vendor.name || 'Unnamed Store',
    ownerName: vendor.ownerName || vendor.name || '—',
    email: vendor.email || '',
    city: vendor.city || vendor.address?.city || 'Lahore',
    category: vendor.category || vendor.categoryFocus || 'General Merchandise',
    status: mapBackendStatusToUi(vendor.storeStatus || vendor.status),
    rating: Number(vendor.rating ?? 0),
    sentimentScore: Number(vendor.sentimentScore ?? 0),
    totalOrders: Number(vendor.orderCount ?? vendor.totalOrders ?? 0),
    grossSales: Number(vendor.grossSales ?? 0),
    commissionRate: ratePct,
    pendingPayout: netBalanceOwed,
    payoutStatus:
      vendor.payoutStatus ||
      (vendor.storeStatus === 'Suspended'
        ? 'On Hold'
        : netBalanceOwed > 0
        ? 'Pending'
        : 'Paid'),
    returnRate: vendor.returnRate || '0%',
    joinedAt: vendor.createdAt ? String(vendor.createdAt).slice(0, 10) : '',
    aiSummary: vendor.flagReason || vendor.aiSummary || '',
    recentLogs: Array.isArray(vendor.recentLogs) ? vendor.recentLogs : [],
  };
};

const normalizeAlert = (alert) => {
  const emotion = alert.emotion || alert.emotionTag || 'Quality Concern';
  const severity =
    emotion === 'Delighted' || emotion === 'Satisfied'
      ? 'positive'
      : Number(alert.rating ?? 2) <= 1 || emotion === 'Quality Concern'
      ? 'critical'
      : 'warning';
  return {
    _id: alert._id,
    vendorId: alert.sellerId?._id || alert.vendorId || '',
    vendorName: alert.sellerId?.storeName || alert.sellerId?.name || alert.vendorName || 'Vendor',
    customerName: alert.customerId?.name || alert.customerName || 'Customer',
    orderId: alert.orderId || alert.productId?.sku || '—',
    rating: Number(alert.rating ?? 0),
    emotion,
    severity,
    confidence: alert.confidence || '92%',
    timestamp: alert.createdAt ? new Date(alert.createdAt).toLocaleDateString() : '',
    reviewText: alert.comment || alert.reviewText || '',
    reviewType: alert.reviewType || 'text',
    audioUrl: alert.audioUrl || '',
    audioDurationSec: Number(alert.audioDurationSec || 0),
    transcript: alert.transcript || '',
    resolved: Boolean(alert.adminReviewed ?? alert.resolved),
  };
};

const normalizeDispute = (order) => {
  const isCancellation = order.status === 'Cancelled' || Boolean(order.cancellationReason);
  const statusMap = {
    Pending: 'Open Dispute',
    Requested: 'Open Dispute',
    Approved: 'Under Review',
    Rejected: 'Resolved',
    Completed: 'Resolved',
  };
  return {
    _id: order._id,
    orderId: order.trackingNumber || order.orderCode || order._id,
    vendorId: order.sellerId?._id || order.sellerId || '',
    vendorName: order.sellerId?.storeName || order.sellerName || 'Vendor',
    customerName: order.customerId?.name || order.customerName || 'Customer',
    reason: isCancellation
      ? `[Cancelled · ${order.cancellationCategory || 'Cancellation'}] ${order.cancellationReason || 'Order Cancelled'}`
      : `[Return · ${order.returnCategory || 'Quality'}] ${order.returnReason || order.reason || 'Return Request'}`,
    paymentMethod: order.paymentMethod || '—',
    amount: Number(order.subtotal ?? order.amount ?? 0),
    aiVerdict: isCancellation
      ? 'Cancelled Pre-Dispatch'
      : order.returnStatus
      ? `Return ${order.returnStatus}`
      : 'Pending Review',
    status: isCancellation
      ? 'Resolved'
      : statusMap[order.returnStatus] || (order.status === 'Returned' ? 'Resolved' : 'Open Dispute'),
    submittedAt: order.updatedAt ? new Date(order.updatedAt).toLocaleDateString() : '',
    isCancellation,
    tcsConsignmentNumber: order.tcsConsignmentNumber || '',
    tcsReverseCn: order.tcsReverseCn || '',
    tcsCurrentStatus: order.tcsCurrentStatus || '',
    tcsCostCenterCode: order.tcsCostCenterCode || '',
    tcsCheckpoints: Array.isArray(order.tcsCheckpoints) ? order.tcsCheckpoints : [],
  };
};

const SIDEBAR_WIDTH_STORAGE_KEY = 'trusify_admin_sidebar_width';
const THEME_STORAGE_KEY = 'trusify_admin_theme';
const VALID_PAGES = new Set([
  'overview',
  'vendors',
  'buyers',
  'commissions',
  'returns',
  'notifications',
  'settings',
  'website-settings',
  'settings-theme',
  'settings-login',
  'settings-seller',
  'settings-customer',
  'profile',
]);

const normalizePage = (page) => {
  const candidate = String(page || '')
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '');
  if (candidate === 'dashboard' || candidate === 'admin/dashboard') {
    return 'overview';
  }
  if (candidate === 'settings-website') {
    return 'website-settings';
  }
  return VALID_PAGES.has(candidate) ? candidate : 'overview';
};

const readPageFromLocation = (statePage) => {
  if (statePage && VALID_PAGES.has(statePage)) {
    return statePage;
  }
  if (typeof window === 'undefined') return 'overview';
  try {
    const pathSegment = window.location.pathname.replace(/^\/+|\/+$/g, '');
    if (VALID_PAGES.has(pathSegment)) {
      return pathSegment;
    }
    const queryPage = new URLSearchParams(window.location.search).get('page');
    if (queryPage && VALID_PAGES.has(queryPage)) {
      return queryPage;
    }
    const hashPage = window.location.hash.replace(/^#\/?/, '');
    if (hashPage && VALID_PAGES.has(hashPage)) {
      return hashPage;
    }
  } catch {
    // Ignore location errors
  }
  return 'overview';
};

const readStoredTheme = () => {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

const readStoredSidebarWidth = () => {
  try {
    const raw = Number(localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY));
    if (Number.isFinite(raw) && raw >= 200 && raw <= 420) {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 260;
};

export default function App() {
  const [activePage, setActivePage] = useState(() => readPageFromLocation());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(readStoredSidebarWidth);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [adminTheme, setAdminTheme] = useState(() => {
    const cached = readCachedAdminTheme();
    const legacyDark = readStoredTheme() === 'dark';
    const initial =
      !localStorage.getItem('trusify_admin_theme_config') && legacyDark
        ? { ...cached, themeMode: 'dark' }
        : cached;
    return applyAdminTheme(initial);
  });
  const [themeSaving, setThemeSaving] = useState(false);
  const [dateRange, setDateRange] = useState('30d');
  const [searchQuery, setSearchQuery] = useState('');

  const [adminProfile, setAdminProfile] = useState(readStoredAdminProfile);
  const [visitCount] = useState(getSessionVisitCount);
  const [overviewMetrics, setOverviewMetrics] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [products, setProducts] = useState([]);
  const [buyers, setBuyers] = useState([]);
  const [buyersSummary, setBuyersSummary] = useState(null);
  const [selectedBuyerId, setSelectedBuyerId] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [initialCommissions, setInitialCommissions] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [returnsAnalytics, setReturnsAnalytics] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [platformSettings, setPlatformSettings] = useState(() => {
    const cachedBrand = readCachedBrandIdentity();
    const localUnauth = !getAuthToken() ? readLocalUnauthBrandDraft() : null;
    const unauthOverlay = localUnauth
      ? {
          platformName: localUnauth.mainBrandName || cachedBrand?.platformName || 'Trusify',
          brandLogoUrl: localUnauth.brandLogoUrl ?? cachedBrand?.brandLogoUrl ?? '',
          browserTabTitle:
            localUnauth.adminTerminalName ||
            cachedBrand?.browserTabTitle ||
            DEFAULT_PLATFORM_SETTINGS.browserTabTitle,
          supportEmail: localUnauth.supportEmail || DEFAULT_PLATFORM_SETTINGS.supportEmail,
          currency: localUnauth.currencySymbol || DEFAULT_PLATFORM_SETTINGS.currency,
          maintenanceMode: Boolean(localUnauth.maintenanceMode),
        }
      : {};
    return {
      ...DEFAULT_PLATFORM_SETTINGS,
      ...(cachedBrand || {}),
      ...unauthOverlay,
    };
  });
  const [liveBrandPreview, setLiveBrandPreview] = useState(null);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [selectedVendorId, setSelectedVendorId] = useState(null);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [deletingOrder, setDeletingOrder] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [hasAuthToken, setHasAuthToken] = useState(() => Boolean(getAuthToken()));
  const [authBlockError, setAuthBlockError] = useState(INITIAL_AUTH_BLOCK_ERROR);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const currentUrl =
      window.location.pathname + window.location.search + window.location.hash;
    window.history.replaceState({ page: activePage }, '', currentUrl);

    const handlePopState = (event) => {
      const targetPage = readPageFromLocation(event.state?.page);
      setActivePage(targetPage);
      setSelectedVendorId(null);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToPage = useCallback((nextPage) => {
    const target = normalizePage(nextPage);
    setActivePage((current) => {
      if (current !== target && typeof window !== 'undefined') {
        const nextPath = target === 'overview' ? '/' : `/${target}`;
        if (window.location.pathname !== nextPath) {
          window.history.pushState({ page: target }, '', nextPath);
        }
      }
      return target;
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(sidebarWidth));
    } catch {
      // Ignore storage errors
    }
  }, [sidebarWidth]);

  useEffect(() => {
    const applied = applyAdminTheme(adminTheme);
    try {
      localStorage.setItem(
        THEME_STORAGE_KEY,
        resolveEffectiveDark(applied.themeMode) ? 'dark' : 'light'
      );
    } catch {
      // Ignore storage errors
    }

    if (
      adminTheme.themeMode === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia
    ) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleSystemChange = () => applyAdminTheme(adminTheme);
      mediaQuery.addEventListener('change', handleSystemChange);
      return () => mediaQuery.removeEventListener('change', handleSystemChange);
    }
    return undefined;
  }, [adminTheme]);

  useEffect(() => {
    const activeBrand = liveBrandPreview || {
      platformName: platformSettings.platformName,
      brandLogoUrl: platformSettings.brandLogoUrl,
      browserTabTitle: platformSettings.browserTabTitle,
    };
    applyBrandIdentity(activeBrand, { persistLocal: !liveBrandPreview });
  }, [
    liveBrandPreview,
    platformSettings.platformName,
    platformSettings.brandLogoUrl,
    platformSettings.browserTabTitle,
  ]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleSyncVendorsList = useCallback((nextList) => {
    setVendors(Array.isArray(nextList) ? nextList.map(normalizeVendor) : []);
  }, []);

  const applyOverviewState = useCallback((overviewPayload) => {
    const {
      overview,
      vendors: rawVendors = [],
      products: rawProducts = [],
      flaggedAlerts = [],
      recentOrders = [],
    } = overviewPayload || {};
    const normalizedVendors = rawVendors.map(normalizeVendor);
    setOverviewMetrics(overview || null);
    setVendors(normalizedVendors);
    setProducts(Array.isArray(rawProducts) ? rawProducts : []);
    setAlerts(flaggedAlerts.map(normalizeAlert));
    setOrders(Array.isArray(recentOrders) ? recentOrders : []);

    // Derive category commission summaries from live vendor data if present
    const categoryMap = new Map();
    normalizedVendors.forEach((v) => {
      const cat = v.category || 'General';
      const existing = categoryMap.get(cat) || {
        _id: `cat_${cat.toLowerCase().replace(/\s+/g, '_')}`,
        category: cat,
        rate: v.commissionRate || 10,
        minRate: 0,
        maxRate: 50,
        monthlyVolume: 0,
        ordersCount: 0,
        activeVendors: 0,
        updatedAt: 'Live',
      };
      existing.monthlyVolume += v.grossSales;
      existing.ordersCount += v.totalOrders;
      existing.activeVendors += 1;
      categoryMap.set(cat, existing);
    });
    const derivedCommissions = Array.from(categoryMap.values());
    setCommissions(derivedCommissions);
    setInitialCommissions(derivedCommissions);
  }, []);

  useEffect(() => {
    let active = true;

    const loadPublicBrand = async () => {
      try {
        const brandRes = await fetchBrandConfigApi();
        if (!active || !brandRes?.config) return;

        const localUnauth = !getAuthToken() ? readLocalUnauthBrandDraft() : null;
        const b = {
          ...brandRes.config,
          ...(localUnauth || {}),
        };
        const syncedBrand = {
          platformName: b.mainBrandName || 'Trusify',
          brandLogoUrl: b.brandLogoUrl || '',
          browserTabTitle:
            b.adminTerminalName || 'Trusify — Super Admin Command Center',
        };
        setPlatformSettings((prev) => ({
          ...prev,
          ...syncedBrand,
          supportEmail: b.supportEmail || prev.supportEmail,
          currency: b.currencySymbol || prev.currency,
          maintenanceMode: Boolean(b.maintenanceMode),
        }));
        applyBrandIdentity(syncedBrand);
      } catch {
        // Keep cached brand identity when offline
      }
    };

    loadPublicBrand();

    const loadAdminWorkspace = async () => {
      const token = getAuthToken();
      if (!active) return;
      setHasAuthToken(Boolean(token));
      if (!token) {
        return;
      }

      setNotificationsLoading(true);
      setSettingsLoading(true);
      try {
        let meRes;
        try {
          meRes = await fetchCurrentAdmin();
        } catch (err) {
          if (!active) return;
          if (err?.status === 401 || err?.status === 403) {
            try {
              localStorage.removeItem('trusify_admin_token');
              localStorage.removeItem('trusify_token');
            } catch {
              // Ignore storage errors
            }
            setHasAuthToken(false);
            return;
          }
          throw err;
        }
        if (!active) return;

        const returnedRole = meRes?.user?.role
          ? String(meRes.user.role).toLowerCase()
          : '';
        if (returnedRole && returnedRole !== 'admin') {
          try {
            localStorage.removeItem('trusify_admin_token');
            localStorage.removeItem('trusify_token');
          } catch {
            // Ignore storage errors
          }
          setAuthBlockError(
            returnedRole === 'customer'
              ? 'Access denied: Buyer accounts are strictly blocked from the Admin portal.'
              : 'Access denied: Only Super Admin accounts can access the Admin portal.'
          );
          setHasAuthToken(false);
          return;
        }

        const [
          overviewRes,
          buyersRes,
          returnsRes,
          notifRes,
          settingsRes,
          themeRes,
          brandRes,
        ] = await Promise.allSettled([
          fetchAdminOverview(),
          fetchAdminBuyersApi(),
          fetchAdminReturns(),
          fetchNotificationsApi(),
          fetchPlatformSettingsApi(),
          fetchAdminThemeApi(),
          fetchBrandConfigApi(),
        ]);

        if (!active) return;

        const meWrapper = { status: 'fulfilled', value: meRes };
        if (
          overviewRes.status === 'rejected' &&
          (overviewRes.reason?.status === 401 || overviewRes.reason?.status === 403)
        ) {
          try {
            localStorage.removeItem('trusify_admin_token');
            localStorage.removeItem('trusify_token');
          } catch {
            // Ignore storage errors
          }
          setHasAuthToken(false);
          return;
        }

        if (meWrapper.status === 'fulfilled' && meWrapper.value?.user) {
          const user = meWrapper.value.user;
          const name = user.name || 'Admin';
          const savedTagline = readStoredTagline();
          const extras = readStoredAdminExtras();
          const fallbackAdminId = user._id
            ? `ADM-${String(user._id).slice(-4).toUpperCase()}`
            : 'ADM-1001';
          setAdminProfile({
            _id: user._id || '',
            adminUserId: user.adminUserId || extras.adminUserId || fallbackAdminId,
            name,
            role: user.role === 'admin' ? 'Super Admin' : user.role || 'Super Admin',
            tagline: user.tagline || extras.tagline || savedTagline || 'Platform Administrator',
            email: user.email || '',
            phone: user.phone || '',
            avatarUrl: user.avatarUrl || extras.avatarUrl || '',
            issuedPassword: user.issuedPassword || extras.issuedPassword || '',
            passwordLastResetAt:
              user.passwordLastResetAt || extras.passwordLastResetAt || null,
            avatarInitials: getInitials(name, 'AD'),
            lastLogin: 'Active now',
            loginCount: typeof user.loginCount === 'number' ? user.loginCount : null,
          });
        }

        if (overviewRes.status === 'fulfilled' && overviewRes.value?.success) {
          applyOverviewState(overviewRes.value);
        }

        if (buyersRes.status === 'fulfilled' && buyersRes.value?.success) {
          setBuyers(Array.isArray(buyersRes.value.buyers) ? buyersRes.value.buyers : []);
          setBuyersSummary(buyersRes.value.summary || null);
        }

        if (returnsRes.status === 'fulfilled' && returnsRes.value?.success) {
          setReturnsAnalytics(returnsRes.value.analytics || null);
          const mergedCases = [
            ...(returnsRes.value.returnOrders || []),
            ...(returnsRes.value.cancelledOrders || []),
          ];
          setDisputes(mergedCases.map(normalizeDispute));
        }

        if (notifRes.status === 'fulfilled' && notifRes.value?.success) {
          setNotifications(
            Array.isArray(notifRes.value.notifications)
              ? notifRes.value.notifications
              : []
          );
        }

        if (settingsRes.status === 'fulfilled' && settingsRes.value?.settings) {
          const mergedSettings = {
            ...DEFAULT_PLATFORM_SETTINGS,
            ...settingsRes.value.settings,
          };
          setPlatformSettings(mergedSettings);
          applyBrandIdentity(mergedSettings);
        }

        if (themeRes.status === 'fulfilled' && themeRes.value?.theme) {
          const nextTheme = applyAdminTheme(themeRes.value.theme);
          setAdminTheme(nextTheme);
        }

        if (brandRes.status === 'fulfilled' && brandRes.value?.config) {
          const localUnauth = !getAuthToken() ? readLocalUnauthBrandDraft() : null;
          const b = {
            ...brandRes.value.config,
            ...(localUnauth || {}),
          };
          const syncedBrand = {
            platformName: b.mainBrandName || 'Trusify',
            brandLogoUrl: b.brandLogoUrl || '',
            browserTabTitle:
              b.adminTerminalName || 'Trusify — Super Admin Command Center',
          };
          setPlatformSettings((prev) => ({
            ...prev,
            ...syncedBrand,
            supportEmail: b.supportEmail || prev.supportEmail,
            currency: b.currencySymbol || prev.currency,
            maintenanceMode: Boolean(b.maintenanceMode),
          }));
          applyBrandIdentity(syncedBrand);
        }
      } catch {
        // Keep clean empty state when API is unavailable
      } finally {
        if (active) {
          setNotificationsLoading(false);
          setSettingsLoading(false);
        }
      }
    };

    loadAdminWorkspace();

    if (!hasAuthToken || !getAuthToken()) {
      return () => {
        active = false;
      };
    }

    const refreshOverviewAndAlerts = () => {
      if (!active || !getAuthToken()) return;
      fetchAdminOverview()
        .then((res) => {
          if (active && res?.success) {
            applyOverviewState(res);
          }
        })
        .catch(() => {});
      fetchNotificationsApi()
        .then((res) => {
          if (active && res?.success) {
            setNotifications(Array.isArray(res.notifications) ? res.notifications : []);
          }
        })
        .catch(() => {});
    };

    const onFocusRefresh = () => refreshOverviewAndAlerts();
    const onVisibilityRefresh = () => {
      if (document.visibilityState === 'visible') refreshOverviewAndAlerts();
    };
    window.addEventListener('focus', onFocusRefresh);
    document.addEventListener('visibilitychange', onVisibilityRefresh);

    const pollTimer = setInterval(refreshOverviewAndAlerts, 10000);

    return () => {
      active = false;
      window.removeEventListener('focus', onFocusRefresh);
      document.removeEventListener('visibilitychange', onVisibilityRefresh);
      clearInterval(pollTimer);
    };
  }, [applyOverviewState, hasAuthToken]);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) return undefined;

    let active = true;
    const syncActivePage = async () => {
      if (activePage === 'overview' || activePage === 'vendors') {
        try {
          const res = await fetchAdminOverview();
          if (active && res?.success) {
            applyOverviewState(res);
          }
        } catch {
          // Keep current state
        }
      } else if (activePage === 'notifications') {
        setNotificationsLoading(true);
        try {
          const res = await fetchNotificationsApi();
          if (active && res?.success) {
            setNotifications(Array.isArray(res.notifications) ? res.notifications : []);
          }
        } catch {
          // Keep current state
        } finally {
          if (active) setNotificationsLoading(false);
        }
      } else if (activePage === 'settings') {
        setSettingsLoading(true);
        try {
          const res = await fetchPlatformSettingsApi();
          if (active && res?.settings) {
            setPlatformSettings({
              ...DEFAULT_PLATFORM_SETTINGS,
              ...res.settings,
            });
          }
        } catch {
          // Keep current state
        } finally {
          if (active) setSettingsLoading(false);
        }
      }
    };

    syncActivePage();
    return () => {
      active = false;
    };
  }, [activePage, applyOverviewState, hasAuthToken]);

  const showToast = useCallback(() => {}, []);

  const handleSyncBuyers = useCallback((nextBuyers, nextSummary) => {
    setBuyers(nextBuyers);
    setBuyersSummary(nextSummary);
  }, []);

  const resolveLoginPageUrl = (mode = 'login') => {
    const isLocalhost =
      typeof window !== 'undefined' &&
      ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
    const envLoginUrl = String(import.meta.env?.VITE_LOGIN_URL || '').trim();
    const isStaleDeletedOrigin =
      !isLocalhost &&
      (/trusify-r9cj\.vercel\.app/i.test(envLoginUrl) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(envLoginUrl));
    const loginOrigin = (
      (!isStaleDeletedOrigin && envLoginUrl) ||
      (isLocalhost ? 'http://localhost:3003' : 'https://trusify-login-chi.vercel.app')
    ).replace(/\/+$/, '');
    return `${loginOrigin}/?mode=${mode === 'signup' ? 'signup' : 'login'}`;
  };

  const handleSignOut = () => {
    try {
      localStorage.removeItem('trusify_admin_token');
      localStorage.removeItem('trusify_token');
      localStorage.removeItem('trusify_user');
    } catch {
      // Ignore storage errors
    }
    setAdminProfile(DEFAULT_ADMIN_PROFILE);
    setOverviewMetrics(null);
    setVendors([]);
    setProducts([]);
    setBuyers([]);
    setHasAuthToken(false);
    setBuyersSummary(null);
    setSelectedBuyerId(null);
    setAlerts([]);
    setOrders([]);
    setCommissions([]);
    setInitialCommissions([]);
    setDisputes([]);
    setReturnsAnalytics(null);
    setNotifications([]);
    setPlatformSettings(DEFAULT_PLATFORM_SETTINGS);
    setSelectedVendorId(null);
    window.location.href = resolveLoginPageUrl('login');
  };

  const handleRefreshNotifications = async () => {
    if (!getAuthToken()) return;
    setNotificationsLoading(true);
    try {
      const res = await fetchNotificationsApi();
      if (res?.success) {
        setNotifications(Array.isArray(res.notifications) ? res.notifications : []);
      }
    } catch (err) {
      showToast(err.message || 'Failed to refresh notifications.', 'danger');
    } finally {
      setNotificationsLoading(false);
    }
  };

  const handleMarkNotificationRead = async (notificationId, nextRead = true) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item._id === notificationId ? { ...item, isRead: nextRead } : item
      )
    );
    if (getAuthToken()) {
      try {
        await markNotificationReadApi(notificationId, nextRead);
      } catch (err) {
        showToast(err.message || 'Failed to update notification.', 'danger');
      }
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    if (getAuthToken()) {
      try {
        await markAllNotificationsReadApi();
      } catch (err) {
        showToast(err.message || 'Failed to mark notifications read.', 'danger');
        return;
      }
    }
    showToast('All notifications marked as read.', 'success');
  };

  const handleDeleteNotification = async (notificationId) => {
    setNotifications((prev) => prev.filter((item) => item._id !== notificationId));
    if (getAuthToken()) {
      try {
        await deleteNotificationApi(notificationId);
      } catch (err) {
        showToast(err.message || 'Failed to delete notification.', 'danger');
        return;
      }
    }
    showToast('Notification deleted.', 'success');
  };

  const handleClearAllNotifications = async () => {
    setNotifications([]);
    if (getAuthToken()) {
      try {
        const res = await clearAllNotificationsApi();
        showToast(res?.message || 'All notifications cleared.', 'success');
      } catch (err) {
        showToast(err.message || 'Failed to clear notifications.', 'danger');
      }
    }
  };

  const reloadAdminLiveState = useCallback(async () => {
    if (!getAuthToken()) return;
    const [overviewRes, buyersRes, returnsRes, notifRes] = await Promise.allSettled([
      fetchAdminOverview(),
      fetchAdminBuyersApi(),
      fetchAdminReturns(),
      fetchNotificationsApi(),
    ]);
    if (overviewRes.status === 'fulfilled' && overviewRes.value?.success) {
      applyOverviewState(overviewRes.value);
    }
    if (buyersRes.status === 'fulfilled' && buyersRes.value?.success) {
      setBuyers(Array.isArray(buyersRes.value.buyers) ? buyersRes.value.buyers : []);
      setBuyersSummary(buyersRes.value.summary || null);
    }
    if (returnsRes.status === 'fulfilled' && returnsRes.value?.success) {
      setReturnsAnalytics(returnsRes.value.analytics || null);
      const merged = [
        ...(returnsRes.value.returnOrders || []),
        ...(returnsRes.value.cancelledOrders || []),
      ];
      setDisputes(merged.map(normalizeDispute));
    }
    if (notifRes.status === 'fulfilled' && notifRes.value?.success) {
      setNotifications(Array.isArray(notifRes.value.notifications) ? notifRes.value.notifications : []);
    }
  }, [applyOverviewState]);

  const handleConfirmDeleteOrder = async () => {
    if (!orderToDelete?._id || deletingOrder) return;
    setDeletingOrder(true);
    try {
      const res = await deleteAdminOrderApi(orderToDelete._id);
      setOrderToDelete(null);
      await reloadAdminLiveState();
      showToast(res?.message || 'Order permanently deleted.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to delete order.', 'danger');
    } finally {
      setDeletingOrder(false);
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!productToDelete?._id || deletingProduct) return;
    setDeletingProduct(true);
    try {
      const res = await deleteAdminProductApi(productToDelete._id);
      setProductToDelete(null);
      await reloadAdminLiveState();
      showToast(res?.message || 'Product permanently deleted.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to delete product.', 'danger');
    } finally {
      setDeletingProduct(false);
    }
  };

  const handleInspectNotification = async (item) => {
    if (!item) return;
    if (!item.isRead) {
      await handleMarkNotificationRead(item._id, true);
    }

    const route = item.targetRoute || item.linkTarget?.page || 'overview';
    const refId = item.referenceId || item.linkTarget?.vendorId || '';

    if (route === 'vendors' && refId && vendors.some((v) => v._id === refId)) {
      setSelectedVendorId(refId);
      navigateToPage('vendors');
      return;
    }

    if (route === 'buyers') {
      if (refId) setSelectedBuyerId(refId);
      navigateToPage('buyers');
      return;
    }

    if (route === 'dashboard') {
      navigateToPage('overview');
      return;
    }

    navigateToPage(route);
  };

  const handlePreviewAdminTheme = useCallback((nextTheme) => {
    const applied = applyAdminTheme(nextTheme, { persistLocal: false });
    setAdminTheme(applied);
  }, []);

  const handleSaveAdminTheme = async (payload) => {
    setThemeSaving(true);
    try {
      if (getAuthToken()) {
        const res = await updateAdminThemeApi(payload);
        const saved = applyAdminTheme(res?.theme || payload);
        setAdminTheme(saved);
        showToast(res?.message || 'Admin theme saved & applied.', 'success');
      } else {
        const saved = applyAdminTheme(payload);
        setAdminTheme(saved);
        showToast('Admin theme applied locally (sign in to sync MongoDB).', 'success');
      }
      return true;
    } catch (err) {
      showToast(err.message || 'Failed to save Admin theme.', 'danger');
      return false;
    } finally {
      setThemeSaving(false);
    }
  };

  const handleResetAdminTheme = async () => {
    setThemeSaving(true);
    try {
      if (getAuthToken()) {
        const res = await resetAdminThemeApi();
        const resetTheme = applyAdminTheme(res?.theme || DEFAULT_ADMIN_THEME);
        setAdminTheme(resetTheme);
        showToast(res?.message || 'Admin theme reset to Trusify defaults.', 'success');
        return resetTheme;
      }
      const resetTheme = applyAdminTheme(DEFAULT_ADMIN_THEME);
      setAdminTheme(resetTheme);
      showToast('Admin theme reset to Trusify Light defaults.', 'success');
      return resetTheme;
    } catch (err) {
      showToast(err.message || 'Failed to reset Admin theme.', 'danger');
      return null;
    } finally {
      setThemeSaving(false);
    }
  };

  const handleQuickToggleThemeMode = () => {
    const nextDark = !resolveEffectiveDark(adminTheme.themeMode);
    setAdminTheme((prev) =>
      applyAdminTheme({
        ...prev,
        themeMode: nextDark ? 'dark' : 'light',
      })
    );
  };

  const handlePreviewBrand = useCallback((nextBrand) => {
    setLiveBrandPreview(nextBrand);
  }, []);

  const handleSavePlatformSettings = async (payload) => {
    setSettingsSaving(true);
    try {
      if (getAuthToken()) {
        const res = await updatePlatformSettingsApi(payload);
        if (res?.settings) {
          const nextSettings = {
            ...DEFAULT_PLATFORM_SETTINGS,
            ...res.settings,
          };
          setPlatformSettings(nextSettings);
          setLiveBrandPreview(null);
          applyBrandIdentity(nextSettings);
        }
        showToast(res?.message || 'Platform settings saved.', 'success');
      } else {
        const nextSettings = { ...platformSettings, ...payload };
        setPlatformSettings(nextSettings);
        setLiveBrandPreview(null);
        applyBrandIdentity(nextSettings);
        showToast(
          'Saved locally only. Sign in as Admin to sync Login & Brand changes to MongoDB.',
          'warning'
        );
      }
      return true;
    } catch (err) {
      showToast(err.message || 'Failed to save platform settings.', 'danger');
      return false;
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleSaveAdminProfile = async (payload) => {
    setProfileSaving(true);
    const nextTagline = payload.tagline || adminProfile.tagline || 'Platform Administrator';
    const nextAdminUserId =
      payload.adminUserId || adminProfile.adminUserId || 'ADM-1001';
    const nextAvatarUrl =
      payload.avatarUrl !== undefined ? payload.avatarUrl : adminProfile.avatarUrl;
    const nextIssuedPassword =
      payload.newPassword || adminProfile.issuedPassword || '';
    const nextResetAt = payload.newPassword
      ? new Date().toISOString()
      : adminProfile.passwordLastResetAt;

    const persistProfileStorage = (profileObj, rawUserObj) => {
      try {
        localStorage.setItem('trusify_admin_tagline', profileObj.tagline);
        localStorage.setItem(
          'trusify_admin_profile_extras',
          JSON.stringify({
            adminUserId: profileObj.adminUserId,
            tagline: profileObj.tagline,
            avatarUrl: profileObj.avatarUrl,
            issuedPassword: profileObj.issuedPassword,
            passwordLastResetAt: profileObj.passwordLastResetAt,
          })
        );
        if (rawUserObj) {
          localStorage.setItem('trusify_user', JSON.stringify(rawUserObj));
        }
      } catch {
        // Ignore storage errors
      }
    };

    try {
      if (getAuthToken()) {
        const res = await updateAdminProfileApi(payload);
        if (res?.user) {
          const u = res.user;
          const updatedProfile = {
            _id: u._id || adminProfile._id,
            adminUserId: u.adminUserId || nextAdminUserId,
            name: u.name || payload.name || 'Admin',
            role: u.role === 'admin' ? 'Super Admin' : u.role || 'Super Admin',
            tagline: u.tagline || nextTagline,
            email: u.email || '',
            phone: u.phone || '',
            avatarUrl: u.avatarUrl !== undefined ? u.avatarUrl : nextAvatarUrl,
            issuedPassword: u.issuedPassword || nextIssuedPassword,
            passwordLastResetAt: u.passwordLastResetAt || nextResetAt,
            avatarInitials: getInitials(u.name || payload.name, 'AD'),
            lastLogin: adminProfile.lastLogin,
            loginCount: typeof u.loginCount === 'number' ? u.loginCount : adminProfile.loginCount,
          };
          setAdminProfile(updatedProfile);
          persistProfileStorage(updatedProfile, {
            ...u,
            adminUserId: updatedProfile.adminUserId,
            tagline: updatedProfile.tagline,
            avatarUrl: updatedProfile.avatarUrl,
            issuedPassword: updatedProfile.issuedPassword,
            passwordLastResetAt: updatedProfile.passwordLastResetAt,
          });
        }
        showToast(res?.message || 'Profile updated successfully.', 'success');
      } else {
        const updated = {
          ...adminProfile,
          adminUserId: nextAdminUserId,
          name: payload.name || adminProfile.name,
          tagline: nextTagline,
          email: payload.email ?? adminProfile.email,
          phone: payload.phone ?? adminProfile.phone,
          avatarUrl: nextAvatarUrl,
          issuedPassword: nextIssuedPassword,
          passwordLastResetAt: nextResetAt,
          avatarInitials: getInitials(payload.name || adminProfile.name, 'AD'),
        };
        setAdminProfile(updated);
        persistProfileStorage(updated, updated);
        showToast('Profile updated locally.', 'success');
      }
      return true;
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'danger');
      return false;
    } finally {
      setProfileSaving(false);
    }
  };

  const handleUpdateVendorStatus = async (vendorId, nextStatus) => {
    const target = vendors.find((v) => v._id === vendorId);
    setVendors((prev) =>
      prev.map((vendor) =>
        vendor._id === vendorId ? { ...vendor, status: nextStatus } : vendor
      )
    );
    if (getAuthToken()) {
      try {
        await updateVendorStatusApi(vendorId, {
          storeStatus: mapUiStatusToBackend(nextStatus),
        });
      } catch (err) {
        showToast(err.message || 'Failed to update vendor status.', 'danger');
        return;
      }
    }
    if (target) {
      const tone =
        nextStatus === 'Approved'
          ? 'success'
          : nextStatus === 'Flagged'
          ? 'warning'
          : 'danger';
      showToast(`${target.storeName} marked as ${nextStatus}.`, tone);
    }
  };

  const handleFlagVendorFromAlert = async (vendorId, alertId) => {
    await handleUpdateVendorStatus(vendorId, 'Flagged');
    await handleResolveAlert(alertId);
  };

  const handleResolveAlert = async (alertId) => {
    setAlerts((prev) =>
      prev.map((alert) =>
        alert._id === alertId ? { ...alert, resolved: true } : alert
      )
    );
    if (getAuthToken()) {
      try {
        await resolveAlertApi(alertId);
      } catch (err) {
        showToast(err.message || 'Failed to resolve alert.', 'danger');
        return;
      }
    }
    showToast('AI sentiment alert acknowledged.', 'success');
  };

  const handleChangeCommissionRate = (categoryId, newRate) => {
    setCommissions((prev) =>
      prev.map((item) =>
        item._id === categoryId
          ? { ...item, rate: newRate, updatedAt: 'Just now' }
          : item
      )
    );
  };

  const handleResetCommissionRates = () => {
    setCommissions(initialCommissions);
    showToast('Category commission rates restored.', 'success');
  };

  const handleReleaseVendorPayout = (vendorId) => {
    const target = vendors.find((v) => v._id === vendorId);
    setVendors((prev) =>
      prev.map((vendor) =>
        vendor._id === vendorId
          ? { ...vendor, payoutStatus: 'Paid', pendingPayout: 0 }
          : vendor
      )
    );
    if (target) {
      showToast(
        `Released ${formatCurrencyPKR(target.pendingPayout)} payout to ${
          target.storeName
        }.`,
        'success'
      );
    }
  };

  const handleTriggerMonthlySettlement = () => {
    const eligible = vendors.filter((v) => v.payoutStatus === 'Pending');
    const totalAmount = eligible.reduce((sum, v) => sum + v.pendingPayout, 0);
    setVendors((prev) =>
      prev.map((vendor) =>
        vendor.payoutStatus === 'Pending'
          ? { ...vendor, payoutStatus: 'Paid', pendingPayout: 0 }
          : vendor
      )
    );
    showToast(
      `Monthly settlement triggered: ${formatCurrencyPKR(
        totalAmount
      )} disbursed to ${eligible.length} vendors.`,
      'success'
    );
  };

  const handleResolveDispute = async (disputeId) => {
    setDisputes((prev) =>
      prev.map((item) =>
        item._id === disputeId ? { ...item, status: 'Resolved' } : item
      )
    );
    if (getAuthToken()) {
      try {
        await updateReturnStatusApi(disputeId, 'Completed');
      } catch (err) {
        showToast(err.message || 'Failed to resolve dispute.', 'danger');
        return;
      }
    }
    showToast(`Dispute ${disputeId} marked as Resolved.`, 'success');
  };

  const handleReverseTcsPickup = async (item) => {
    try {
      const res = await reverseTcsPickupApi(item._id, {
        costcentercode: item.tcsCostCenterCode,
      });
      const updatedSub = res?.subOrder;
      setDisputes((prev) =>
        prev.map((d) =>
          d._id === item._id
            ? {
                ...d,
                tcsReverseCn: res.reverseConsignmentNo || updatedSub?.tcsReverseCn || '',
                tcsCurrentStatus:
                  updatedSub?.tcsCurrentStatus || 'Reverse Return Rider Dispatched',
                status: d.status === 'Open Dispute' ? 'Under Review' : d.status,
              }
            : d
        )
      );
      showToast(res?.message || 'Reverse TCS rider dispatched.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to dispatch reverse TCS rider.', 'danger');
    }
  };

  const handleCancelTcsCn = async (item) => {
    try {
      const res = await cancelTcsShipmentApi(item._id);
      const updatedSub = res?.subOrder;
      setDisputes((prev) =>
        prev.map((d) =>
          d._id === item._id
            ? {
                ...d,
                tcsCurrentStatus: updatedSub?.tcsCurrentStatus || 'Booking Cancelled',
              }
            : d
        )
      );
      showToast(res?.message || 'TCS booking cancelled.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to cancel TCS booking.', 'danger');
    }
  };

  const handleTrackTcsCn = async (cn) => {
    try {
      const res = await trackTcsCnApi(cn);
      return res;
    } catch (err) {
      showToast(err.message || 'Unable to fetch TCS live tracking.', 'danger');
      return null;
    }
  };

  const effectiveSignInCount =
    typeof adminProfile.loginCount === 'number'
      ? adminProfile.loginCount
      : visitCount;
  const welcomeHeading =
    effectiveSignInCount > 1 ? 'Welcome Back! admin' : 'Welcome! admin';

  const inspectedVendor =
    vendors.find((vendor) => vendor._id === selectedVendorId) || null;

  const unreadNotificationsCount = notifications.filter((n) => !n.isRead).length;

  const badges = {
    unresolvedAlerts: alerts.filter((a) => !a.resolved).length,
    vendorAttention: vendors.filter(
      (v) => v.status === 'Flagged' || v.status === 'Pending'
    ).length,
    verifiedBuyers:
      buyersSummary?.whatsAppVerifiedBuyers ??
      buyers.filter((b) => b.isWhatsAppVerified).length,
    pendingPayouts: vendors.filter((v) => v.payoutStatus === 'Pending').length,
    openDisputes: disputes.filter((d) => d.status !== 'Resolved').length,
    unreadNotifications: unreadNotificationsCount,
  };

  const handleAdminLoginSuccess = ({ token, user }) => {
    if (!token || String(user?.role || '').toLowerCase() !== 'admin') {
      setAuthBlockError('Access denied: Only Super Admin accounts can enter the Admin portal.');
      return;
    }
    try {
      localStorage.setItem('trusify_admin_token', token);
      localStorage.setItem('trusify_token', token);
      localStorage.setItem('trusify_user', JSON.stringify(user));
    } catch {
      // Ignore storage errors
    }
    setAuthBlockError('');
    setHasAuthToken(true);
  };

  if (!hasAuthToken) {
    return (
      <AdminLoginScreen
        brandName={platformSettings.platformName}
        brandLogoUrl={platformSettings.brandLogoUrl}
        initialError={authBlockError}
        onLoginSuccess={handleAdminLoginSuccess}
      />
    );
  }

  return (
    <div
      className={`app-shell ${sidebarCollapsed ? 'app-shell--collapsed' : ''} ${
        isResizingSidebar ? 'app-shell--resizing' : ''
      }`}
      style={{ '--sidebar-width': `${sidebarWidth}px` }}
    >
      <Sidebar
        activePage={activePage}
        onNavigate={navigateToPage}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onSetCollapsed={setSidebarCollapsed}
        sidebarWidth={sidebarWidth}
        onResizeWidth={setSidebarWidth}
        isResizing={isResizingSidebar}
        onResizingChange={setIsResizingSidebar}
        badges={badges}
        vendors={vendors}
        adminProfile={adminProfile}
        brandIdentity={liveBrandPreview || platformSettings}
        onRequestLogout={() => setLogoutModalOpen(true)}
      />

      <div className="app-main">
        <Topbar
          activePage={activePage}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          notifications={notifications}
          unreadNotificationsCount={unreadNotificationsCount}
          adminProfile={adminProfile}
          welcomeHeading={welcomeHeading}
          theme={resolveEffectiveDark(adminTheme.themeMode) ? 'dark' : 'light'}
          onToggleTheme={handleQuickToggleThemeMode}
          onMarkNotificationRead={handleMarkNotificationRead}
          onInspectNotification={handleInspectNotification}
          onInspectVendor={setSelectedVendorId}
          onRequestLogout={() => setLogoutModalOpen(true)}
          onNavigate={navigateToPage}
        />

        <main className="app-content">
          {activePage === 'overview' && (
            <MainDashboard
              dateRange={dateRange}
              overviewMetrics={overviewMetrics}
              vendors={vendors}
              products={products}
              alerts={alerts}
              orders={orders}
              searchQuery={searchQuery}
              onInspectVendor={setSelectedVendorId}
              onFlagVendor={handleFlagVendorFromAlert}
              onResolveAlert={handleResolveAlert}
              onReviewDeleted={reloadAdminLiveState}
              onDeleteOrder={setOrderToDelete}
              onDeleteProduct={setProductToDelete}
              onTrackTcsCn={handleTrackTcsCn}
            />
          )}

          {activePage === 'vendors' && (
            <VendorManagementPage
              vendors={vendors}
              searchQuery={searchQuery}
              onUpdateStatus={handleUpdateVendorStatus}
              onInspectVendor={setSelectedVendorId}
              onShowToast={showToast}
              onSyncVendorsList={handleSyncVendorsList}
              onVendorDeleted={reloadAdminLiveState}
            />
          )}

          {activePage === 'buyers' && (
            <BuyersManagementPage
              buyers={buyers}
              summary={buyersSummary}
              searchQuery={searchQuery}
              selectedBuyerId={selectedBuyerId}
              onSelectBuyerId={setSelectedBuyerId}
              onSyncBuyers={handleSyncBuyers}
              onBuyerDeleted={reloadAdminLiveState}
              onShowToast={showToast}
            />
          )}

          {activePage === 'commissions' && (
            <CommissionEngine
              commissions={commissions}
              vendors={vendors}
              onChangeRate={handleChangeCommissionRate}
              onResetRates={handleResetCommissionRates}
              onReleaseVendorPayout={handleReleaseVendorPayout}
              onTriggerMonthlySettlement={handleTriggerMonthlySettlement}
            />
          )}

          {activePage === 'returns' && (
            <CancellationsAndReturns
              disputes={disputes}
              returnsAnalytics={returnsAnalytics}
              onResolveDispute={handleResolveDispute}
              onInspectVendor={setSelectedVendorId}
              onDeleteOrder={setOrderToDelete}
              onReverseTcsPickup={handleReverseTcsPickup}
              onCancelTcsCn={handleCancelTcsCn}
              onTrackTcsCn={handleTrackTcsCn}
            />
          )}

          {activePage === 'notifications' && (
            <NotificationsPage
              notifications={notifications}
              loading={notificationsLoading}
              searchQuery={searchQuery}
              onMarkRead={handleMarkNotificationRead}
              onMarkAllRead={handleMarkAllNotificationsRead}
              onDeleteNotification={handleDeleteNotification}
              onClearAllNotifications={handleClearAllNotifications}
              onRefresh={handleRefreshNotifications}
              onInspectNotification={handleInspectNotification}
              onInspectVendor={setSelectedVendorId}
              onNavigate={navigateToPage}
            />
          )}

          {activePage === 'website-settings' && (
            <WebsiteSettingsPage
              initialSettings={platformSettings}
              onPreviewBrand={handlePreviewBrand}
              onSyncedPlatformSettings={(nextFields) => {
                setPlatformSettings((prev) => ({ ...prev, ...nextFields }));
                setLiveBrandPreview(null);
              }}
              onNavigate={navigateToPage}
              onShowToast={showToast}
            />
          )}

          {(activePage === 'settings' ||
            activePage === 'settings-seller' ||
            activePage === 'settings-customer') && (
            <SettingsPage
              settings={platformSettings}
              focusSection={
                activePage === 'settings-seller'
                  ? 'seller'
                  : activePage === 'settings-customer'
                    ? 'customer'
                    : 'all'
              }
              loading={settingsLoading}
              saving={settingsSaving}
              onPreviewBrand={handlePreviewBrand}
              onSaveSettings={handleSavePlatformSettings}
              onNavigate={navigateToPage}
              onDatabaseWiped={reloadAdminLiveState}
              onShowToast={showToast}
            />
          )}

          {activePage === 'settings-theme' && (
            <AdminThemeSettingsPage
              adminTheme={adminTheme}
              saving={themeSaving}
              onPreviewTheme={handlePreviewAdminTheme}
              onSaveTheme={handleSaveAdminTheme}
              onResetDefaults={handleResetAdminTheme}
              onNavigate={navigateToPage}
            />
          )}

          {activePage === 'settings-login' && (
            <LoginSettingsPage onShowToast={showToast} />
          )}

          {activePage === 'profile' && (
            <EditProfilePage
              adminProfile={adminProfile}
              saving={profileSaving}
              onSaveProfile={handleSaveAdminProfile}
            />
          )}
        </main>
      </div>

      <VendorDrawer
        vendor={inspectedVendor}
        onClose={() => setSelectedVendorId(null)}
        onUpdateStatus={handleUpdateVendorStatus}
      />

      <LogoutConfirmModal
        isOpen={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirmLogout={() => {
          setLogoutModalOpen(false);
          handleSignOut();
        }}
      />

      <ConfirmActionModal
        isOpen={Boolean(orderToDelete)}
        tone="danger"
        loading={deletingOrder}
        title={`Delete Order "${orderToDelete?.trackingId || orderToDelete?.orderId || orderToDelete?._id || ''}"?`}
        message="This permanently removes the order record and any linked ReturnRequests or Reviews from MongoDB."
        confirmLabel="Delete Order Permanently"
        onCancel={() => setOrderToDelete(null)}
        onConfirm={handleConfirmDeleteOrder}
      />

      <ConfirmActionModal
        isOpen={Boolean(productToDelete)}
        tone="danger"
        loading={deletingProduct}
        title={`Delete Product "${productToDelete?.title || ''}"?`}
        message="This permanently removes the product from MongoDB and cascades to delete its associated Reviews, Smart Closet links, and Trade-In references across Customer, Seller, and Admin."
        confirmLabel="Delete Product Permanently"
        onCancel={() => setProductToDelete(null)}
        onConfirm={handleConfirmDeleteProduct}
      />

    </div>
  );
}
