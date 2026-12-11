import { useState, useCallback, useEffect, useMemo } from 'react';
import {
  DEFAULT_STORE_SETTINGS,
  buildEmptyStoreProfile,
  buildEmptyKpiSummary,
  formatTimestamp,
  getCurrentCycleLabel,
  getInitials,
} from './constants/couriers';
import {
  decodeJwtPayload,
  getStoredSellerSession,
  bootstrapSellerTerminal,
  returnToAdminConsole,
  createVendorProduct,
  updateSellerProduct,
  deleteSellerProduct,
  dispatchSellerOrder,
  fetchSellerNotifications,
  markSellerNotificationRead,
  markAllSellerNotificationsRead,
  deleteSellerNotification,
  clearAllSellerNotifications,
  fetchSellerSettings,
  updateSellerSettings,
  updateSellerProfile,
  resetSellerPassword,
  fetchSellerPageTheme,
  updateSellerPageTheme,
  resetSellerPageTheme,
  fetchGlobalBrandConfig,
  cancelTcsPickup,
  openTcsLabelPdf,
} from './api/sellerApi';
import {
  DEFAULT_SELLER_PAGE_THEME,
  applySellerTheme,
  readCachedVendorTheme,
  readCachedVendorBranding,
  resolveEffectiveThemeMode,
} from './utils/applySellerTheme';
import SellerSidebar from './components/SellerSidebar/SellerSidebar';
import SellerTopbar from './components/SellerTopbar/SellerTopbar';
import SellerLoginScreen from './components/SellerLoginScreen/SellerLoginScreen';
import DispatchModal from './components/DispatchModal/DispatchModal';
import TcsRiderDispatchModal from './pages/VendorOrders/sections/TcsRiderDispatchModal/TcsRiderDispatchModal';
import LogoutConfirmModal from './components/LogoutConfirmModal/LogoutConfirmModal';
import SellerOverview from './pages/SellerOverview/SellerOverview';
import ManageProducts from './pages/ManageProducts/ManageProducts';
import VendorOrders from './pages/VendorOrders/VendorOrders';
import PayoutsAndReviews from './pages/PayoutsAndReviews/PayoutsAndReviews';
import SellerNotificationsPage from './pages/SellerNotificationsPage/SellerNotificationsPage';
import SellerSettingsPage from './pages/SellerSettingsPage/SellerSettingsPage';
import SellerPageSettings from './pages/SellerPageSettings/SellerPageSettings';
import SellerProfilePage from './pages/SellerProfilePage/SellerProfilePage';

const mapBackendProduct = (p) => {
  const rawImages = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
  const primaryImage = p.imageUrl || rawImages[0] || '';
  const images = rawImages.length > 0 ? rawImages : primaryImage ? [primaryImage] : [];
  return {
    _id: p._id,
    sku: p.sku || '',
    name: p.title || p.name || '',
    category: p.category || 'General',
    price: Number(p.price || 0),
    originalPrice: Number(p.originalPrice || p.price || 0),
    discountPercent: Number(p.discountPercent || 0),
    stock: Number(p.stock || 0),
    maxStock: Math.max(50, Number(p.stock || 0)),
    sold30d: Number(p.soldCount || 0),
    rating: Number(p.rating || 0),
    isFlashSale: Boolean(p.isFlashSale),
    isActive: p.isActive !== false,
    imageUrl: primaryImage,
    images,
    demandPrediction: p.demandPrediction || null,
    longevityPrediction: p.longevityPrediction || null,
    isRemote: true,
  };
};

const mapBackendSubOrder = (order) => {
  const shippingAddr = order.masterOrderId?.shippingAddress;
  const destination = shippingAddr?.city
    ? `${shippingAddr.city}${shippingAddr.country ? `, ${shippingAddr.country}` : ''}`
    : '';
  const courier =
    order.courierName && order.courierName !== 'Pending Assignment'
      ? order.courierName
      : '';

  return {
    _id: order._id,
    subOrderId: order.trackingNumber || order._id,
    masterOrderId: order.masterOrderId?.orderNumber || '',
    customerName: order.customerId?.name || 'Customer',
    destination: destination || 'Destination pending',
    items: (order.items || []).map((item, idx) => ({
      productId: item.productId || `${order._id}-${idx}`,
      name: item.title || item.name || 'Item',
      qty: Number(item.quantity || 1),
      unitPrice: Number(item.unitPrice || 0),
    })),
    grossAmount: Number(order.subtotal || 0),
    commissionAmount: Number(order.commissionDeducted || 0),
    netPayout: Number(order.sellerNetEarning || 0),
    status: order.status || 'Pending',
    courier,
    trackingId: order.trackingNumber || '',
    tcsConsignmentNumber: order.tcsConsignmentNumber || '',
    tcsTraceId: order.tcsTraceId || '',
    tcsServiceCode: order.tcsServiceCode || 'O',
    tcsCostCenterCode: order.tcsCostCenterCode || '',
    tcsCurrentStatus: order.tcsCurrentStatus || '',
    tcsWeightKg: Number(order.tcsWeightKg || 0.5),
    tcsPieces: Number(order.tcsPieces || 1),
    tcsFragile: Boolean(order.tcsFragile),
    tcsCheckpoints: Array.isArray(order.tcsCheckpoints) ? order.tcsCheckpoints : [],
    tcsReverseCn: order.tcsReverseCn || '',
    orderedAt: formatTimestamp(order.createdAt),
    createdAt: order.createdAt,
    slaLabel:
      order.status === 'Pending'
        ? 'Awaiting packing'
        : order.status === 'Packed'
          ? 'Awaiting courier'
          : order.status,
    payoutStatus: order.payoutStatus || 'Pending',
    trackingLogs: (order.timeline || []).map((entry) => ({
      time: formatTimestamp(entry.timestamp),
      event: entry.note || `${entry.status} (${entry.courierName || 'Trusify'})`,
    })),
    isRemote: true,
  };
};

const mapBackendReview = (rev) => {
  const emotionLabel = rev.emotionTag || rev.emotionLabel || 'Neutral';
  const normalized = String(emotionLabel).toLowerCase();
  const emotionTone =
    rev.emotionTone ||
    (normalized === 'delighted' || rev.rating >= 4
      ? 'positive'
      : normalized === 'frustrated' || normalized.includes('quality') || rev.rating <= 2
        ? 'negative'
        : 'neutral');

  return {
    id: rev._id,
    orderRef: rev.orderRef || rev.productId?.sku || '',
    customerName: rev.customerId?.name || 'Verified Buyer',
    productName: rev.productId?.title || 'Product',
    rating: Number(rev.rating || 0),
    emotionLabel,
    emotionTone,
    aiConfidence: Number(rev.aiConfidence || 92),
    aspectTag: rev.alertReason || rev.aspectTag || 'Order Feedback',
    comment: rev.comment || '',
    reviewType: rev.reviewType || 'text',
    audioUrl: rev.audioUrl || '',
    audioDurationSec: Number(rev.audioDurationSec || 0),
    transcript: rev.transcript || '',
    timestamp: formatTimestamp(rev.createdAt),
    sellerReply: rev.sellerReply || '',
  };
};

const readAdminLaunchParams = () => {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(
      window.location.hash ? window.location.hash.replace(/^#/, '') : ''
    );

    const token =
      params.get('token') ||
      hashParams.get('authToken') ||
      hashParams.get('token') ||
      '';
    const payload = token ? decodeJwtPayload(token) : null;
    const tokenRole = String(payload?.role || '').toLowerCase();
    const vendorId = params.get('vendorId') || payload?.id || payload?._id || '';
    const adminUrl = params.get('adminUrl') || '';

    if (token && tokenRole === 'customer') {
      window.history.replaceState({}, document.title, window.location.pathname);
      return {
        blockedBuyerError:
          'Access denied: Buyer accounts are strictly blocked from the Seller terminal. Please use the Customer storefront.',
      };
    }

    if (vendorId && token && (tokenRole === 'seller' || tokenRole === 'admin')) {
      const launchedByAdmin = Boolean(payload?.launchedByAdmin);

      localStorage.setItem('trusify_seller_token', token);
      localStorage.setItem('trusify_token', token);
      localStorage.setItem('trusify_seller_vendor_id', vendorId);
      localStorage.setItem('trusify_launched_by_admin', String(launchedByAdmin));
      if (adminUrl) {
        localStorage.setItem('trusify_admin_return_url', adminUrl);
      } else if (!launchedByAdmin) {
        localStorage.removeItem('trusify_admin_return_url');
        sessionStorage.removeItem('trusify_admin_viewing_vendor');
      }

      // Preserve any cached user fields (e.g. theme/branding) while syncing session identity
      let prevUser = {};
      try {
        prevUser = JSON.parse(localStorage.getItem('trusify_user') || '{}') || {};
      } catch {
        prevUser = {};
      }
      if (prevUser._id && prevUser._id !== vendorId) {
        sessionStorage.removeItem('trusify_seller_active_page');
      }
      localStorage.setItem(
        'trusify_user',
        JSON.stringify({
          ...(prevUser._id === vendorId ? prevUser : {}),
          _id: vendorId,
          role: payload?.role || 'seller',
          launchedByAdmin,
        })
      );

      window.history.replaceState({}, document.title, window.location.pathname);
      return { vendorId, token, launchedByAdmin, adminUrl: adminUrl || '' };
    }
  } catch {
    // Ignore storage/URL errors
  }
  return null;
};

export default function App() {
  const adminLaunch = useMemo(() => readAdminLaunchParams(), []);
  const initialSession = getStoredSellerSession();

  const [launchedByAdmin, setLaunchedByAdmin] = useState(
    Boolean(adminLaunch?.launchedByAdmin ?? initialSession.launchedByAdmin)
  );
  const [returningToAdmin, setReturningToAdmin] = useState(false);

  const [activePage, setActivePage] = useState(() => {
    try {
      if (adminLaunch) {
        sessionStorage.removeItem('trusify_seller_active_page');
        return 'overview';
      }
      return sessionStorage.getItem('trusify_seller_active_page') || 'overview';
    } catch {
      return 'overview';
    }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [savedSellerTheme, setSavedSellerTheme] = useState(() =>
    initialSession.user?.sellerPageTheme
      ? { ...DEFAULT_SELLER_PAGE_THEME, ...initialSession.user.sellerPageTheme }
      : readCachedVendorTheme(initialSession.vendorId || initialSession.user?._id)
  );
  const [liveSellerTheme, setLiveSellerTheme] = useState(() =>
    initialSession.user?.sellerPageTheme
      ? { ...DEFAULT_SELLER_PAGE_THEME, ...initialSession.user.sellerPageTheme }
      : readCachedVendorTheme(initialSession.vendorId || initialSession.user?._id)
  );
  const [isSavingTheme, setIsSavingTheme] = useState(false);
  const [isResettingTheme, setIsResettingTheme] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('trusify_seller_sidebar_width'));
      return saved >= 180 && saved <= 420 ? saved : 260;
    } catch {
      return 260;
    }
  });
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);

  const [storeProfile, setStoreProfile] = useState(() =>
    buildEmptyStoreProfile(initialSession.user)
  );
  const [storeSettings, setStoreSettings] = useState(() => {
    const cachedBrand = readCachedVendorBranding(
      initialSession.vendorId || initialSession.user?._id
    );
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...cachedBrand,
      ...(initialSession.user?.storeSettings || {}),
      ...(initialSession.user?.sellerSidebarBrandName
        ? { sellerSidebarBrandName: initialSession.user.sellerSidebarBrandName }
        : {}),
      ...(initialSession.user?.sellerBrowserTabTitle !== undefined
        ? { sellerBrowserTabTitle: initialSession.user.sellerBrowserTabTitle }
        : {}),
      ...(initialSession.user?.sellerBrandLogoUrl !== undefined
        ? { sellerBrandLogoUrl: initialSession.user.sellerBrandLogoUrl }
        : {}),
    };
  });
  const [liveBranding, setLiveBranding] = useState(() => {
    const cachedBrand = readCachedVendorBranding(
      initialSession.vendorId || initialSession.user?._id
    );
    return {
      sellerSidebarBrandName:
        initialSession.user?.sellerSidebarBrandName ||
        initialSession.user?.storeSettings?.brandName ||
        cachedBrand.sellerSidebarBrandName ||
        'Trusify',
      sellerBrowserTabTitle:
        initialSession.user?.sellerBrowserTabTitle ??
        initialSession.user?.storeSettings?.sellerBrowserTabTitle ??
        cachedBrand.sellerBrowserTabTitle ??
        '',
      sellerBrandLogoUrl:
        initialSession.user?.sellerBrandLogoUrl ??
        initialSession.user?.storeSettings?.brandLogo ??
        cachedBrand.sellerBrandLogoUrl ??
        '',
    };
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [kpiSummary, setKpiSummary] = useState(() =>
    buildEmptyKpiSummary(initialSession.user?.commissionRate)
  );
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [subOrders, setSubOrders] = useState([]);
  const [loyaltyMetrics, setLoyaltyMetrics] = useState(null);
  const [cancellationAndReturnInsights, setCancellationAndReturnInsights] = useState(null);

  const [dispatchOrder, setDispatchOrder] = useState(null);
  const [tcsOrderTarget, setTcsOrderTarget] = useState(null);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [highlightedReviewId, setHighlightedReviewId] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [sellerAuthError, setSellerAuthError] = useState(
    () => adminLaunch?.blockedBuyerError || ''
  );
  const [hasSellerSession, setHasSellerSession] = useState(() => {
    const s = getStoredSellerSession();
    const targetId = (adminLaunch?.vendorId && !adminLaunch?.blockedBuyerError)
      ? adminLaunch.vendorId
      : s.vendorId || s.user?._id;
    return Boolean(s.token && targetId);
  });
  const [globalBrandConfig, setGlobalBrandConfig] = useState(null);

  const effectiveBranding = useMemo(() => {
    const g = globalBrandConfig || {};
    const customSidebarName =
      liveBranding.sellerSidebarBrandName &&
      liveBranding.sellerSidebarBrandName !== 'Trusify'
        ? liveBranding.sellerSidebarBrandName
        : '';
    return {
      sellerSidebarBrandName:
        customSidebarName || g.mainBrandName || liveBranding.sellerSidebarBrandName || 'Trusify',
      sellerBrowserTabTitle:
        liveBranding.sellerBrowserTabTitle || g.sellerTerminalName || '',
      sellerBrandLogoUrl:
        liveBranding.sellerBrandLogoUrl || g.brandLogoUrl || '',
    };
  }, [liveBranding, globalBrandConfig]);

  useEffect(() => {
    let active = true;
    const syncGlobalBrand = async () => {
      try {
        const res = await fetchGlobalBrandConfig();
        if (active && res?.config) {
          setGlobalBrandConfig(res.config);
        }
      } catch {
        // Keep current/default Seller branding if offline
      }
    };

    syncGlobalBrand();
    const onFocus = () => syncGlobalBrand();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncGlobalBrand();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    const interval = setInterval(syncGlobalBrand, 30000);
    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(interval);
    };
  }, []);

  const showToast = useCallback(() => {}, []);

  const handleNavigate = useCallback((page) => {
    const normalized = page === 'settings' ? 'store-settings' : page;
    setActivePage(normalized);
    try {
      sessionStorage.setItem('trusify_seller_active_page', normalized);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    applySellerTheme(liveSellerTheme, storeProfile?._id || '', effectiveBranding);
  }, [liveSellerTheme, effectiveBranding, storeProfile?._id]);

  useEffect(() => {
    if (liveSellerTheme.themeMode !== 'system' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = () =>
      applySellerTheme(liveSellerTheme, storeProfile?._id || '', effectiveBranding);
    mq.addEventListener?.('change', onSystemChange);
    return () => mq.removeEventListener?.('change', onSystemChange);
  }, [liveSellerTheme, effectiveBranding, storeProfile?._id]);

  useEffect(() => {
    let active = true;
    const { user, token, vendorId } = getStoredSellerSession();
    const targetVendorId = adminLaunch?.vendorId || vendorId || user?._id;
    if (!token || !targetVendorId || (user?.role && user.role !== 'seller' && user.role !== 'admin')) {
      setHasSellerSession(false);
      return undefined;
    }
    setHasSellerSession(true);

    const loadSellerWorkspace = async () => {
      try {
        const [bootRes, notifRes, settingsRes, themeRes] = await Promise.all([
          bootstrapSellerTerminal(targetVendorId),
          fetchSellerNotifications(targetVendorId).catch(() => null),
          fetchSellerSettings(targetVendorId).catch(() => null),
          fetchSellerPageTheme(targetVendorId).catch(() => null),
        ]);
        if (!active) return;

        if (typeof bootRes?.launchedByAdmin === 'boolean') {
          setLaunchedByAdmin(bootRes.launchedByAdmin);
        }

        if (bootRes?.vendor) {
          const v = bootRes.vendor;
          const rate = typeof v.commissionRate === 'number' ? v.commissionRate : 0.1;
          const resolvedStoreName = v.storeName || v.name || 'My Store';
          const resolvedStoreCode =
            v.storeCode || `STR-${String(v._id).slice(-5).toUpperCase()}`;
          const resolvedStatus = v.storeStatus || 'Pending';
          const resolvedLoginCount =
            typeof v.loginCount === 'number' && v.loginCount > 0 ? v.loginCount : 1;
          const vSettings = v.storeSettings || settingsRes?.settings || DEFAULT_STORE_SETTINGS;
          const serverTheme = v.sellerPageTheme || themeRes?.theme;
          const vTheme = serverTheme
            ? { ...DEFAULT_SELLER_PAGE_THEME, ...serverTheme }
            : readCachedVendorTheme(targetVendorId);

          setSavedSellerTheme(vTheme);
          setLiveSellerTheme(vTheme);

          setStoreProfile({
            _id: v._id || '',
            storeCode: resolvedStoreCode,
            vendorUserId:
              v.vendorUserId || `VND-${String(v._id).slice(-4).toUpperCase()}`,
            issuedPassword: v.issuedPassword || '',
            passwordLastResetAt: v.passwordLastResetAt || null,
            passwordResetBy: v.passwordResetBy || null,
            storeName: resolvedStoreName,
            categoryFocus: v.categoryFocus || '',
            ownerName: v.name || 'Seller',
            ownerTitle:
              resolvedStatus === 'Active' ? 'Verified Merchant' : 'Seller Account',
            ownerInitials: getInitials(resolvedStoreName),
            storeStatus: resolvedStatus,
            aiTrustScore: typeof v.aiTrustScore === 'number' ? v.aiTrustScore : null,
            sentimentScore: typeof v.sentimentScore === 'number' ? v.sentimentScore : null,
            commissionRate: rate,
            loginCount: resolvedLoginCount,
            isFirstLogin:
              typeof v.isFirstLogin === 'boolean'
                ? v.isFirstLogin
                : resolvedLoginCount === 1,
            isStoreOpen:
              typeof vSettings.isStoreOpen === 'boolean'
                ? vSettings.isStoreOpen
                : resolvedStatus !== 'Suspended',
            payoutCycleLabel: getCurrentCycleLabel(),
            nextPayoutDate: 'End of billing cycle',
            payoutMethod: v.payoutMethod || 'Not configured',
            tcsCostCenterCode: v.tcsCostCenterCode || '',
            email: v.email || '',
            phone: v.phone || '',
            whatsappNumber: v.whatsappNumber || v.phone || '',
            isWhatsAppVerified: Boolean(v.isWhatsAppVerified),
            address: v.address || { city: 'Lahore', country: 'Pakistan' },
          });

          const cachedBrand = readCachedVendorBranding(targetVendorId);
          const hasServerBranding =
            'sellerSidebarBrandName' in v ||
            'sellerBrowserTabTitle' in v ||
            'sellerBrandLogoUrl' in v ||
            vSettings.sellerSidebarBrandName !== undefined ||
            vSettings.brandName !== undefined;

          const resolvedBranding = hasServerBranding
            ? {
                sellerSidebarBrandName:
                  v.sellerSidebarBrandName ||
                  vSettings.sellerSidebarBrandName ||
                  vSettings.brandName ||
                  'Trusify',
                sellerBrowserTabTitle:
                  v.sellerBrowserTabTitle ?? vSettings.sellerBrowserTabTitle ?? '',
                sellerBrandLogoUrl:
                  v.sellerBrandLogoUrl ??
                  vSettings.sellerBrandLogoUrl ??
                  vSettings.brandLogo ??
                  '',
              }
            : cachedBrand;

          setStoreSettings({
            ...DEFAULT_STORE_SETTINGS,
            ...vSettings,
            ...resolvedBranding,
            alertPrefs: {
              ...DEFAULT_STORE_SETTINGS.alertPrefs,
              ...(vSettings.alertPrefs || {}),
            },
          });
          setLiveBranding(resolvedBranding);

          try {
            localStorage.setItem(
              'trusify_user',
              JSON.stringify({
                ...v,
                ...resolvedBranding,
                sellerPageTheme: vTheme,
              })
            );
          } catch {
            // Ignore storage errors
          }
        }

        if (notifRes?.success) {
          setNotifications(Array.isArray(notifRes.notifications) ? notifRes.notifications : []);
          setUnreadNotificationsCount(Number(notifRes.unreadCount || 0));
        }

        const loadedReviews = Array.isArray(bootRes?.reviews)
          ? bootRes.reviews.map(mapBackendReview)
          : [];
        setReviews(loadedReviews);

        if (bootRes?.kpis) {
          const k = bootRes.kpis;
          setKpiSummary({
            grossSales: Number(k.grossSales || 0),
            grossSalesDelta: k.grossSales > 0 ? 'Live total' : '',
            commissionRatePct: Number(k.commissionRatePct || 10),
            commissionDeducted: Number(k.commissionDeducted || 0),
            netBalanceOwed: Number(k.netBalanceOwed || 0),
            settledThisMonth: Number(k.settledPayouts || 0),
            pendingRelease: Number(k.netBalanceOwed || 0),
            sentimentPositivePct:
              loadedReviews.length > 0
                ? Number(
                    (
                      (loadedReviews.filter((r) => r.emotionTone === 'positive').length /
                        loadedReviews.length) *
                      100
                    ).toFixed(1)
                  )
                : 0,
            sentimentDelta: '',
            totalVerifiedReviews: loadedReviews.length,
            totalSubOrders: Number(k.totalSubOrders || 0),
            pendingOrders: Number(k.pendingOrders || 0),
          });
        }

        if (Array.isArray(bootRes?.products)) {
          setProducts(bootRes.products.map(mapBackendProduct));
        }

        if (Array.isArray(bootRes?.subOrders)) {
          setSubOrders(bootRes.subOrders.map(mapBackendSubOrder));
        }
        if (bootRes?.loyaltyMetrics) {
          setLoyaltyMetrics(bootRes.loyaltyMetrics);
        }
        if (bootRes?.cancellationAndReturnInsights) {
          setCancellationAndReturnInsights(bootRes.cancellationAndReturnInsights);
        }
      } catch (error) {
        if (error?.status === 401 || error?.status === 403 || error?.status === 404) {
          try {
            [
              'trusify_seller_token',
              'trusify_token',
              'trusify_user',
              'trusify_seller_vendor_id',
              'trusify_launched_by_admin',
            ].forEach((key) => localStorage.removeItem(key));
          } catch {
            // Ignore storage errors
          }
          setHasSellerSession(false);
        }
      }
    };

    loadSellerWorkspace();
    return () => {
      active = false;
    };
  }, [adminLaunch, hasSellerSession]);

  const forecasts = useMemo(
    () =>
      products
        .filter((p) => p.demandPrediction && p.sold30d > 0)
        .map((p) => {
          const predicted = Number(p.demandPrediction.predictedNext30Days || 0);
          const dailyRunRate = Number((p.sold30d / 30).toFixed(1));
          const daysToStockout =
            dailyRunRate > 0 ? Number((p.stock / dailyRunRate).toFixed(1)) : 0;
          const urgency =
            p.stock <= 6 ? 'critical' : p.stock <= 14 ? 'high' : 'healthy';
          return {
            id: `FC-${p._id}`,
            productId: p._id,
            productName: p.name,
            sku: p.sku,
            predictedSurgePct: predicted,
            headline: `Trend: ${p.demandPrediction.trend || 'Steady'}`,
            dailyRunRate,
            daysToStockout,
            recommendedRestock: Number(p.demandPrediction.recommendedRestock || 15),
            urgency,
            confidence: Number(p.demandPrediction.confidenceScore || 85),
            longevityScore: p.longevityPrediction?.longevityScore || null,
            expectedLifespanMonths: p.longevityPrediction?.expectedLifespanMonths || null,
            marketRelevanceTrend: p.longevityPrediction?.marketRelevanceTrend || '',
            trendSeries: [p.sold30d],
          };
        }),
    [products]
  );

  const weeklySeries = useMemo(() => {
    if (subOrders.length === 0) return [];
    const buckets = new Map();
    subOrders.forEach((order) => {
      if (order.status === 'Cancelled') return;
      const dt = order.createdAt ? new Date(order.createdAt) : new Date();
      const weekNum = Math.ceil(dt.getDate() / 7);
      const label = `Wk ${weekNum}`;
      const prev = buckets.get(label) || { label, gross: 0, commission: 0, net: 0 };
      prev.gross += order.grossAmount;
      prev.commission += order.commissionAmount;
      prev.net += order.netPayout;
      buckets.set(label, prev);
    });
    return Array.from(buckets.values());
  }, [subOrders]);

  const payoutCycles = useMemo(() => {
    if (subOrders.length === 0) return [];
    const cycles = new Map();
    subOrders.forEach((order) => {
      const dt = order.createdAt ? new Date(order.createdAt) : new Date();
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const period = getCurrentCycleLabel(dt);
      const existing = cycles.get(key) || {
        cycleId: `PAY-${key}`,
        period,
        ordersCount: 0,
        grossSales: 0,
        commissionDeducted: 0,
        refundsAdjusted: 0,
        netBalanceOwed: 0,
        status: 'Scheduled',
        reference: `TRF-${key.replace('-', '')}`,
      };
      existing.ordersCount += 1;
      if (order.status === 'Returned') {
        existing.refundsAdjusted += order.grossAmount;
      } else if (order.status !== 'Cancelled') {
        existing.grossSales += order.grossAmount;
        existing.commissionDeducted += order.commissionAmount;
        existing.netBalanceOwed += order.netPayout;
      }
      cycles.set(key, existing);
    });
    return Array.from(cycles.values());
  }, [subOrders]);

  const pendingOrdersCount = subOrders.filter(
    (order) => order.status === 'Pending' || order.status === 'Packed'
  ).length;

  const lowStockCount = products.filter(
    (p) => p.stock <= Number(storeSettings.lowStockThreshold ?? 5)
  ).length;

  const refreshSellerNotifications = useCallback(async (vendorIdOverride) => {
    const { user, token, vendorId } = getStoredSellerSession();
    const targetId = vendorIdOverride || storeProfile._id || vendorId || user?._id;
    if (!token || !targetId) return;
    try {
      const notifRes = await fetchSellerNotifications(targetId);
      if (notifRes?.success) {
        setNotifications(Array.isArray(notifRes.notifications) ? notifRes.notifications : []);
        setUnreadNotificationsCount(Number(notifRes.unreadCount || 0));
      }
    } catch {
      // Ignore network error
    }
  }, [storeProfile._id]);

  const handleToggleStoreStatus = async () => {
    const nextOpen = !storeProfile.isStoreOpen;
    setStoreProfile((prev) => ({ ...prev, isStoreOpen: nextOpen }));
    setStoreSettings((prev) => ({ ...prev, isStoreOpen: nextOpen }));

    const { user, token, vendorId } = getStoredSellerSession();
    const targetId = storeProfile._id || vendorId || user?._id;
    if (token && targetId) {
      try {
        await updateSellerSettings(targetId, { isStoreOpen: nextOpen });
      } catch {
        // Keep optimistic state if offline
      }
    }

    showToast(
      nextOpen
        ? 'Storefront is now OPEN and accepting orders.'
        : 'Vacation Mode enabled — storefront paused.'
    );
  };

  const handleToggleNotificationRead = async (notificationId, isRead) => {
    const { user, token, vendorId } = getStoredSellerSession();
    const targetId = storeProfile._id || vendorId || user?._id;
    setNotifications((prev) =>
      prev.map((n) => (n._id === notificationId ? { ...n, isRead } : n))
    );
    setUnreadNotificationsCount((prev) => Math.max(0, prev + (isRead ? -1 : 1)));

    if (token && targetId) {
      try {
        const res = await markSellerNotificationRead(notificationId, isRead, targetId);
        if (typeof res?.unreadCount === 'number') {
          setUnreadNotificationsCount(res.unreadCount);
        }
      } catch {
        // Ignore network error
      }
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    const { user, token, vendorId } = getStoredSellerSession();
    const targetId = storeProfile._id || vendorId || user?._id;
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadNotificationsCount(0);

    if (token && targetId) {
      try {
        await markAllSellerNotificationsRead(targetId);
      } catch {
        // Ignore network error
      }
    }
    showToast('All store notifications marked as read.');
  };

  const handleDeleteNotification = async (notificationId) => {
    const { user, token, vendorId } = getStoredSellerSession();
    const targetId = storeProfile._id || vendorId || user?._id;
    const removed = notifications.find((n) => n._id === notificationId);
    setNotifications((prev) => prev.filter((n) => n._id !== notificationId));
    if (removed && !removed.isRead) {
      setUnreadNotificationsCount((prev) => Math.max(0, prev - 1));
    }

    if (token && targetId) {
      try {
        const res = await deleteSellerNotification(notificationId, targetId);
        if (typeof res?.unreadCount === 'number') {
          setUnreadNotificationsCount(res.unreadCount);
        }
      } catch {
        // Ignore network error
      }
    }
    showToast('Notification removed.');
  };

  const handleClearAllNotifications = async () => {
    const { user, token, vendorId } = getStoredSellerSession();
    const targetId = storeProfile._id || vendorId || user?._id;
    setNotifications([]);
    setUnreadNotificationsCount(0);
    if (token && targetId) {
      try {
        await clearAllSellerNotifications(targetId);
      } catch {
        // Ignore network error
      }
    }
    showToast('All store notifications cleared.');
  };

  const handleSaveStoreSettings = async (formState) => {
    const { user, token, vendorId } = getStoredSellerSession();
    const targetId = storeProfile._id || vendorId || user?._id;
    setIsSavingSettings(true);

    const resolvedSidebarBrand =
      String(formState.sellerSidebarBrandName || '').trim() || 'Trusify';
    const resolvedBrowserTitle = String(formState.sellerBrowserTabTitle || '').trim();
    const resolvedLogoUrl = String(formState.sellerBrandLogoUrl || '').trim();

    const payload = {
      storeName: formState.storeName.trim() || storeProfile.storeName,
      storeDescription: formState.storeDescription,
      pickupAddress: formState.pickupAddress,
      brandName: resolvedSidebarBrand,
      brandLogo: resolvedLogoUrl,
      sellerSidebarBrandName: resolvedSidebarBrand,
      sellerBrowserTabTitle: resolvedBrowserTitle,
      sellerBrandLogoUrl: resolvedLogoUrl,
      isStoreOpen: Boolean(formState.isStoreOpen),
      lowStockThreshold: Number(formState.lowStockThreshold) || 5,
      defaultCourier: formState.defaultCourier,
      returnPolicyDays: Number(formState.returnPolicyDays) === 7 ? 7 : 14,
      autoReplyEnabled: Boolean(formState.autoReplyEnabled),
      alertPrefs: formState.alertPrefs,
    };

    try {
      let persistedSettings = {
        ...DEFAULT_STORE_SETTINGS,
        ...payload,
      };
      let persistedBranding = {
        sellerSidebarBrandName: resolvedSidebarBrand,
        sellerBrowserTabTitle: resolvedBrowserTitle,
        sellerBrandLogoUrl: resolvedLogoUrl,
      };

      if (token && targetId) {
        const res = await updateSellerSettings(targetId, payload);
        if (res?.settings) {
          persistedSettings = {
            ...DEFAULT_STORE_SETTINGS,
            ...res.settings,
          };
          persistedBranding = {
            sellerSidebarBrandName:
              res.settings.sellerSidebarBrandName || res.settings.brandName || resolvedSidebarBrand,
            sellerBrowserTabTitle:
              res.settings.sellerBrowserTabTitle ?? resolvedBrowserTitle,
            sellerBrandLogoUrl:
              res.settings.sellerBrandLogoUrl ?? res.settings.brandLogo ?? resolvedLogoUrl,
          };
        }
        await refreshSellerNotifications(targetId);
      }

      setStoreSettings(persistedSettings);
      setLiveBranding(persistedBranding);

      // Persist across reloads in localStorage (both authenticated & standalone)
      try {
        const storedUser = JSON.parse(localStorage.getItem('trusify_user') || '{}') || {};
        if (storedUser._id || targetId) {
          localStorage.setItem(
            'trusify_user',
            JSON.stringify({
              ...storedUser,
              _id: storedUser._id || targetId,
              storeName: payload.storeName,
              sellerSidebarBrandName: persistedBranding.sellerSidebarBrandName,
              sellerBrowserTabTitle: persistedBranding.sellerBrowserTabTitle,
              sellerBrandLogoUrl: persistedBranding.sellerBrandLogoUrl,
              storeSettings: persistedSettings,
            })
          );
        }
        const brandingKey = targetId
          ? `trusify_seller_branding_${targetId}`
          : 'trusify_seller_branding_default';
        localStorage.setItem(brandingKey, JSON.stringify(persistedBranding));
      } catch {
        // Ignore storage errors
      }

      setStoreProfile((prev) => ({
        ...prev,
        storeName: payload.storeName,
        ownerInitials: getInitials(payload.storeName || prev.ownerName),
        isStoreOpen: payload.isStoreOpen,
      }));
      showToast('Store settings saved to your seller profile.');
    } catch (err) {
      showToast(err.message || 'Failed to save store settings.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleSaveProfile = async (formState) => {
    const { token, vendorId, user } = getStoredSellerSession();
    const targetId = storeProfile._id || vendorId || user?._id;
    setIsSavingProfile(true);

    const payload = {
      name: formState.name.trim() || storeProfile.ownerName,
      phone: formState.phone.trim(),
      whatsappNumber: (formState.whatsappNumber ?? '').trim(),
      storeName: formState.storeName.trim() || storeProfile.storeName,
      categoryFocus: formState.categoryFocus.trim(),
      payoutMethod: formState.payoutMethod,
      address: {
        city: formState.city.trim(),
        country: formState.country.trim() || 'Pakistan',
      },
    };

    try {
      let updatedVendor = null;
      if (token && targetId) {
        const res = await updateSellerProfile(targetId, payload);
        updatedVendor = res?.vendor || null;
      }

      const nextName = updatedVendor?.name || payload.name;
      const nextStoreName = updatedVendor?.storeName || payload.storeName;

      setStoreProfile((prev) => ({
        ...prev,
        ownerName: nextName,
        phone: updatedVendor?.phone ?? payload.phone,
        whatsappNumber: updatedVendor?.whatsappNumber ?? payload.whatsappNumber,
        isWhatsAppVerified:
          updatedVendor?.isWhatsAppVerified ?? prev.isWhatsAppVerified,
        storeName: nextStoreName,
        categoryFocus: updatedVendor?.categoryFocus ?? payload.categoryFocus,
        payoutMethod: updatedVendor?.payoutMethod || payload.payoutMethod,
        address: updatedVendor?.address || payload.address,
        ownerInitials: getInitials(nextStoreName || nextName),
      }));

      try {
        const storedUser = JSON.parse(localStorage.getItem('trusify_user') || '{}');
        localStorage.setItem(
          'trusify_user',
          JSON.stringify({
            ...storedUser,
            name: nextName,
            phone: updatedVendor?.phone ?? payload.phone,
            whatsappNumber: updatedVendor?.whatsappNumber ?? payload.whatsappNumber,
            isWhatsAppVerified:
              updatedVendor?.isWhatsAppVerified ?? storedUser.isWhatsAppVerified,
            storeName: nextStoreName,
            categoryFocus: updatedVendor?.categoryFocus ?? payload.categoryFocus,
            payoutMethod: updatedVendor?.payoutMethod || payload.payoutMethod,
            address: updatedVendor?.address || payload.address,
          })
        );
      } catch {
        // Ignore storage errors
      }

      showToast('Seller profile updated successfully.');
    } catch (err) {
      showToast(err.message || 'Failed to update seller profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleResetSellerPassword = async ({ newPassword, confirmPassword }) => {
    const { token, vendorId, user } = getStoredSellerSession();
    const targetId = storeProfile._id || vendorId || user?._id;
    setIsResettingPassword(true);

    try {
      if (!token || !targetId) {
        const message = 'Authenticated seller session required to sync password.';
        showToast(message);
        return { success: false, error: message };
      }

      const res = await resetSellerPassword(targetId, {
        newPassword,
        confirmPassword,
      });

      const creds = res?.credentials || {};
      const nextIssued = creds.issuedPassword || newPassword;
      const nextResetAt = creds.passwordLastResetAt || new Date().toISOString();
      const nextResetBy = creds.passwordResetBy || 'seller';

      setStoreProfile((prev) => ({
        ...prev,
        vendorUserId: creds.vendorUserId || prev.vendorUserId,
        issuedPassword: nextIssued,
        passwordLastResetAt: nextResetAt,
        passwordResetBy: nextResetBy,
      }));

      try {
        const storedUser = JSON.parse(localStorage.getItem('trusify_user') || '{}');
        localStorage.setItem(
          'trusify_user',
          JSON.stringify({
            ...storedUser,
            vendorUserId: creds.vendorUserId || storedUser.vendorUserId,
            issuedPassword: nextIssued,
            passwordLastResetAt: nextResetAt,
            passwordResetBy: nextResetBy,
          })
        );
      } catch {
        // Ignore storage errors
      }

      await refreshSellerNotifications();
      showToast(res?.message || 'Password updated and synced to Admin Console.');
      return { success: true };
    } catch (err) {
      const message = err.message || 'Failed to update password.';
      showToast(message);
      return { success: false, error: message };
    } finally {
      setIsResettingPassword(false);
    }
  };

  const handleConfirmLogout = () => {
    const activeVendorId = storeProfile?._id;
    setIsLogoutModalOpen(false);
    try {
      [
        'trusify_seller_token',
        'trusify_token',
        'trusify_user',
        'trusify_seller_vendor_id',
        'trusify_launched_by_admin',
        'trusify_admin_return_url',
        'trusify_seller_theme',
        'trusify_seller_page_theme_default',
        'trusify_seller_branding_default',
        ...(activeVendorId
          ? [
              `trusify_seller_page_theme_${activeVendorId}`,
              `trusify_seller_branding_${activeVendorId}`,
            ]
          : []),
      ].forEach((key) => localStorage.removeItem(key));
      sessionStorage.removeItem('trusify_admin_viewing_vendor');
      sessionStorage.removeItem('trusify_seller_active_page');
    } catch {
      // Ignore storage errors
    }

    setSavedSellerTheme({ ...DEFAULT_SELLER_PAGE_THEME });
    setLiveSellerTheme({ ...DEFAULT_SELLER_PAGE_THEME });
    setLiveBranding({
      sellerSidebarBrandName: 'Trusify',
      sellerBrowserTabTitle: '',
      sellerBrandLogoUrl: '',
    });
    setLaunchedByAdmin(false);
    setStoreProfile(buildEmptyStoreProfile(null));
    setStoreSettings({ ...DEFAULT_STORE_SETTINGS });
    setNotifications([]);
    setUnreadNotificationsCount(0);
    setKpiSummary(buildEmptyKpiSummary());
    setProducts([]);
    setReviews([]);
    setSubOrders([]);
    setSearchQuery('');
    setActivePage('overview');
    setHasSellerSession(false);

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
    window.location.href = `${loginOrigin}/?mode=login`;
  };

  const handleSavePageTheme = async (themeDraft) => {
    const { token, vendorId, user } = getStoredSellerSession();
    const targetId = storeProfile._id || vendorId || user?._id;
    setIsSavingTheme(true);

    try {
      let persisted = { ...DEFAULT_SELLER_PAGE_THEME, ...themeDraft };
      if (token && targetId) {
        const res = await updateSellerPageTheme(targetId, themeDraft);
        if (res?.theme) {
          persisted = { ...DEFAULT_SELLER_PAGE_THEME, ...res.theme };
        }
      }
      setSavedSellerTheme(persisted);
      setLiveSellerTheme(persisted);
      applySellerTheme(persisted, targetId || '', liveBranding);
      try {
        const storedUser = JSON.parse(localStorage.getItem('trusify_user') || '{}') || {};
        if (storedUser._id || targetId) {
          localStorage.setItem(
            'trusify_user',
            JSON.stringify({
              ...storedUser,
              _id: storedUser._id || targetId,
              sellerPageTheme: persisted,
            })
          );
        }
      } catch {
        // Ignore storage errors
      }
      showToast('Page & Theme settings saved for your store.');
    } catch (err) {
      showToast(err.message || 'Failed to save workspace theme.');
    } finally {
      setIsSavingTheme(false);
    }
  };

  const handleResetPageThemeDefaults = async () => {
    const { token, vendorId, user } = getStoredSellerSession();
    const targetId = storeProfile._id || vendorId || user?._id;
    setIsResettingTheme(true);

    try {
      let resetTheme = { ...DEFAULT_SELLER_PAGE_THEME };
      if (token && targetId) {
        const res = await resetSellerPageTheme(targetId);
        if (res?.theme) {
          resetTheme = { ...DEFAULT_SELLER_PAGE_THEME, ...res.theme };
        }
      }
      setSavedSellerTheme(resetTheme);
      setLiveSellerTheme(resetTheme);
      applySellerTheme(resetTheme, targetId || '', liveBranding);
      try {
        const storedUser = JSON.parse(localStorage.getItem('trusify_user') || '{}') || {};
        if (storedUser._id || targetId) {
          localStorage.setItem(
            'trusify_user',
            JSON.stringify({
              ...storedUser,
              _id: storedUser._id || targetId,
              sellerPageTheme: resetTheme,
            })
          );
        }
      } catch {
        // Ignore storage errors
      }
      showToast('Workspace reset to Trusify Classic Light Orange defaults.');
    } catch (err) {
      showToast(err.message || 'Failed to reset theme defaults.');
    } finally {
      setIsResettingTheme(false);
    }
  };

  const handleQuickToggleTheme = async () => {
    const currentEffective = resolveEffectiveThemeMode(liveSellerTheme.themeMode);
    const nextMode = currentEffective === 'dark' ? 'light' : 'dark';
    const nextTheme = {
      ...liveSellerTheme,
      themeMode: nextMode,
      presetId:
        liveSellerTheme.presetId === 'trusify-classic' && nextMode === 'light'
          ? 'trusify-classic'
          : 'custom',
    };
    setLiveSellerTheme(nextTheme);
    setSavedSellerTheme(nextTheme);
    applySellerTheme(nextTheme, storeProfile?._id || '', liveBranding);

    const { token, vendorId, user } = getStoredSellerSession();
    const targetId = storeProfile._id || vendorId || user?._id;
    try {
      const storedUser = JSON.parse(localStorage.getItem('trusify_user') || '{}') || {};
      if (storedUser._id || targetId) {
        localStorage.setItem(
          'trusify_user',
          JSON.stringify({ ...storedUser, sellerPageTheme: nextTheme })
        );
      }
    } catch {
      // Ignore storage errors
    }
    if (token && targetId) {
      updateSellerPageTheme(targetId, {
        themeMode: nextMode,
        presetId: nextTheme.presetId,
      }).catch(() => {});
    }
  };

  const handleQuickAddProduct = () => {
    setActivePage('products');
    setIsAddProductOpen(true);
  };

  const handleRestockProduct = async (productId, addQty) => {
    const target = products.find((p) => p._id === productId);
    if (!target) return;
    const nextStock = target.stock + addQty;

    setProducts((prev) =>
      prev.map((item) =>
        item._id === productId
          ? {
              ...item,
              stock: nextStock,
              maxStock: Math.max(item.maxStock, nextStock),
            }
          : item
      )
    );

    if (target.isRemote) {
      try {
        await updateSellerProduct(productId, { stock: nextStock });
        await refreshSellerNotifications();
      } catch {
        // Keep optimistic UI state if offline
      }
    }
    showToast(`Restocked +${addQty} units for ${target.name || productId}.`);
  };

  const handleAddProduct = async (payload) => {
    const { user, token, vendorId } = getStoredSellerSession();
    const targetVendorId = storeProfile._id || vendorId || user?._id;
    if (!token || !targetVendorId) {
      showToast('Please sign in as a vendor to publish products.', 'warning');
      return;
    }

    try {
      const res = await createVendorProduct(targetVendorId, {
        sellerId: targetVendorId,
        title: payload.name,
        sku: payload.sku,
        category: payload.category,
        price: payload.price,
        originalPrice: payload.originalPrice,
        discountPercent: payload.discountPercent,
        stock: payload.stock,
        imageUrl: payload.imageUrl,
        images: payload.images,
        isFlashSale: Boolean(payload.isFlashSale),
      });
      if (res?.product) {
        const mapped = mapBackendProduct(res.product);
        setProducts((prev) => [mapped, ...prev]);
        await refreshSellerNotifications(targetVendorId);
        showToast(`Published "${mapped.name}" to "${mapped.category}" & Customer Storefront.`);
      } else {
        showToast('Product was not returned by server.', 'warning');
      }
    } catch (err) {
      showToast(err.message || 'Failed to publish product to MongoDB.', 'danger');
    }
  };

  const handleUpdateProduct = async (productId, updates) => {
    const target = products.find((p) => p._id === productId);
    setProducts((prev) =>
      prev.map((item) =>
        item._id === productId
          ? {
              ...item,
              ...updates,
              maxStock: Math.max(item.maxStock, updates.stock ?? item.stock),
            }
          : item
      )
    );

    if (target?.isRemote) {
      try {
        const res = await updateSellerProduct(productId, updates);
        if (res?.product) {
          const mapped = mapBackendProduct(res.product);
          setProducts((prev) =>
            prev.map((item) => (item._id === productId ? mapped : item))
          );
        }
        await refreshSellerNotifications();
      } catch {
        // Ignore network error
      }
    }
    showToast('Catalog SKU pricing & stock updated.');
  };

  const handleToggleProductActive = async (productId) => {
    const target = products.find((p) => p._id === productId);
    const nextActive = target ? !target.isActive : true;
    setProducts((prev) =>
      prev.map((item) =>
        item._id === productId ? { ...item, isActive: nextActive } : item
      )
    );
    if (target?.isRemote) {
      try {
        await updateSellerProduct(productId, { isActive: nextActive });
      } catch {
        // Ignore network error
      }
    }
    showToast('Product storefront visibility updated.');
  };

  const handleDeleteProduct = async (productId) => {
    const { user, token, vendorId } = getStoredSellerSession();
    const targetVendorId = storeProfile._id || vendorId || user?._id;
    const target = products.find((p) => p._id === productId);
    if (token && targetVendorId) {
      await deleteSellerProduct(targetVendorId, productId);
    }
    setProducts((prev) => prev.filter((item) => item._id !== productId));
    showToast(`Deleted "${target?.name || 'product'}" permanently from MongoDB.`);
  };

  const handleMarkPacked = async (subOrderId) => {
    const timestamp = formatTimestamp(new Date());
    const target = subOrders.find((o) => o.subOrderId === subOrderId);

    setSubOrders((prev) =>
      prev.map((order) =>
        order.subOrderId === subOrderId
          ? {
              ...order,
              status: 'Packed',
              slaLabel: 'Awaiting courier',
              trackingLogs: [
                ...order.trackingLogs,
                { time: timestamp, event: 'Packed & sealed by vendor' },
              ],
            }
          : order
      )
    );
    setDispatchOrder((current) =>
      current && current.subOrderId === subOrderId
        ? { ...current, status: 'Packed' }
        : current
    );

    if (target?.isRemote && target?._id) {
      try {
        await dispatchSellerOrder(target._id, { status: 'Packed' });
      } catch {
        // Ignore network error
      }
    }
    showToast(`${subOrderId} marked as Packed.`);
  };

  const handleSubmitDispatch = async ({ subOrderId, courier, trackingId, notes }) => {
    const timestamp = formatTimestamp(new Date());
    const noteSuffix = notes ? ` — ${notes}` : '';
    const target = subOrders.find((o) => o.subOrderId === subOrderId);

    setSubOrders((prev) =>
      prev.map((order) =>
        order.subOrderId === subOrderId
          ? {
              ...order,
              status: 'Shipped',
              courier,
              trackingId,
              slaLabel: 'In transit',
              trackingLogs: [
                ...order.trackingLogs,
                {
                  time: timestamp,
                  event: `Dispatched via ${courier} (${trackingId}) — synced to buyer${noteSuffix}`,
                },
              ],
            }
          : order
      )
    );
    setDispatchOrder(null);

    if (target?.isRemote && target?._id) {
      try {
        await dispatchSellerOrder(target._id, {
          status: 'Shipped',
          courierName: courier,
          note: notes,
        });
      } catch {
        // Ignore network error
      }
    }
    showToast(`Tracking ${trackingId} (${courier}) synced to customer.`);
  };

  const handleOrderTcsSynced = useCallback((subOrderId, updatedSubOrder) => {
    if (!updatedSubOrder) return;
    setSubOrders((prev) =>
      prev.map((order) => {
        if (order.subOrderId !== subOrderId && order._id !== updatedSubOrder._id) {
          return order;
        }
        const merged = {
          ...order,
          status: updatedSubOrder.status || order.status,
          courier: updatedSubOrder.courierName || order.courier,
          tcsConsignmentNumber: updatedSubOrder.tcsConsignmentNumber || '',
          tcsTraceId: updatedSubOrder.tcsTraceId || '',
          tcsServiceCode: updatedSubOrder.tcsServiceCode || 'O',
          tcsCostCenterCode: updatedSubOrder.tcsCostCenterCode || '',
          tcsCurrentStatus: updatedSubOrder.tcsCurrentStatus || '',
          tcsWeightKg: Number(updatedSubOrder.tcsWeightKg || 0.5),
          tcsPieces: Number(updatedSubOrder.tcsPieces || 1),
          tcsFragile: Boolean(updatedSubOrder.tcsFragile),
          tcsCheckpoints: Array.isArray(updatedSubOrder.tcsCheckpoints)
            ? updatedSubOrder.tcsCheckpoints
            : order.tcsCheckpoints || [],
          trackingLogs: Array.isArray(updatedSubOrder.timeline)
            ? updatedSubOrder.timeline.map((ev) => ({
                time: formatTimestamp(ev.timestamp),
                event: ev.note || `${ev.status} (${ev.courierName || 'TCS'})`,
              }))
            : order.trackingLogs,
        };
        setTcsOrderTarget((cur) =>
          cur && (cur.subOrderId === merged.subOrderId || cur._id === merged._id)
            ? merged
            : cur
        );
        return merged;
      })
    );
  }, []);

  const handlePrintTcsPdf = async (cn) => {
    try {
      await openTcsLabelPdf(cn, 3);
      showToast(`Opened TCS ${cn}.pdf shipping label.`);
    } catch (err) {
      showToast(err.message || 'Failed to print TCS label.');
    }
  };

  const handleCancelTcsCn = async (order) => {
    try {
      const res = await cancelTcsPickup(order._id || order.subOrderId);
      handleOrderTcsSynced(order.subOrderId, res.subOrder);
      showToast(res?.message || `Cancelled TCS CN ${order.tcsConsignmentNumber}`);
    } catch (err) {
      showToast(err.message || 'Failed to cancel TCS pickup.');
    }
  };

  const handleMarkDelivered = async (subOrderId) => {
    const timestamp = formatTimestamp(new Date());
    const target = subOrders.find((o) => o.subOrderId === subOrderId);

    setSubOrders((prev) =>
      prev.map((order) =>
        order.subOrderId === subOrderId
          ? {
              ...order,
              status: 'Delivered',
              slaLabel: 'Delivered',
              trackingLogs: [
                ...order.trackingLogs,
                { time: timestamp, event: 'Delivered & confirmed by recipient' },
              ],
            }
          : order
      )
    );

    if (target?.isRemote && target?._id) {
      try {
        await dispatchSellerOrder(target._id, { status: 'Delivered' });
      } catch {
        // Ignore network error
      }
    }
    showToast(`${subOrderId} marked as Delivered.`);
  };

  const handleSendReviewReply = (reviewId, replyContent) => {
    setReviews((prev) =>
      prev.map((review) =>
        review.id === reviewId ? { ...review, sellerReply: replyContent } : review
      )
    );
    showToast('Personalized CRM follow-up sent to buyer.');
  };

  const handleJumpToReview = (reviewId) => {
    setActivePage('overview');
    setHighlightedReviewId(reviewId);
    setTimeout(() => {
      setHighlightedReviewId((current) => (current === reviewId ? null : current));
    }, 3200);
  };

  useEffect(() => {
    if (!isResizingSidebar) return undefined;

    const prevCursor = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const handlePointerMove = (event) => {
      const x = event.clientX;
      if (x < 130) {
        setSidebarCollapsed(true);
      } else {
        setSidebarCollapsed(false);
        const clamped = Math.min(420, Math.max(180, x));
        setSidebarWidth(clamped);
        try {
          localStorage.setItem('trusify_seller_sidebar_width', String(clamped));
        } catch {
          // Ignore storage quota errors
        }
      }
    };

    const handlePointerUp = () => {
      setIsResizingSidebar(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isResizingSidebar]);

  const handleStartSidebarResize = (event) => {
    event.preventDefault();
    setIsResizingSidebar(true);
  };

  const handleResetSidebarWidth = () => {
    setSidebarCollapsed(false);
    setSidebarWidth(260);
    try {
      localStorage.setItem('trusify_seller_sidebar_width', '260');
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleReturnToAdmin = async () => {
    if (returningToAdmin) return;
    setReturningToAdmin(true);
    const { adminReturnUrl, token } = getStoredSellerSession();
    const isLocalhost =
      typeof window !== 'undefined' &&
      ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
    let targetAdminUrl =
      adminLaunch?.adminUrl ||
      adminReturnUrl ||
      import.meta.env?.VITE_ADMIN_URL ||
      (isLocalhost ? 'http://localhost:3001' : 'https://trusify-admin.vercel.app');

    if (token) {
      try {
        const res = await returnToAdminConsole();
        if (!adminLaunch?.adminUrl && !adminReturnUrl && res?.adminUrl) {
          targetAdminUrl = res.adminUrl;
        }
      } catch {
        // Proceed with redirect even if sync log endpoint is unreachable
      }
    }

    setReturningToAdmin(false);
    window.location.href = targetAdminUrl;
  };

  const handleSellerLoginSuccess = ({ token, user }) => {
    const role = String(user?.role || '').toLowerCase();
    if (!token || role === 'customer' || (role !== 'seller' && role !== 'admin')) {
      setSellerAuthError(
        'Access denied: Buyer accounts are strictly blocked from the Seller portal.'
      );
      return;
    }

    const vendorId = String(user?._id || user?.id || decodeJwtPayload(token)?.id || '');
    try {
      localStorage.setItem('trusify_seller_token', token);
      localStorage.setItem('trusify_token', token);
      if (vendorId) {
        localStorage.setItem('trusify_seller_vendor_id', vendorId);
      }
      localStorage.setItem('trusify_launched_by_admin', 'false');
      localStorage.setItem('trusify_user', JSON.stringify(user));
    } catch {
      // Ignore storage errors
    }

    setSellerAuthError('');
    setHasSellerSession(true);
  };

  if (!hasSellerSession) {
    return (
      <SellerLoginScreen
        brandName={effectiveBranding.sellerSidebarBrandName}
        brandLogoUrl={effectiveBranding.sellerBrandLogoUrl}
        initialError={sellerAuthError}
        onLoginSuccess={handleSellerLoginSuccess}
      />
    );
  }

  return (
    <div
      className="seller-shell"
      style={{ '--sidebar-width': `${sidebarWidth}px` }}
    >
      <SellerSidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        isResizing={isResizingSidebar}
        onStartResize={handleStartSidebarResize}
        onResetWidth={handleResetSidebarWidth}
        pendingOrdersCount={pendingOrdersCount}
        lowStockCount={lowStockCount}
        unreadNotificationsCount={unreadNotificationsCount}
        storeProfile={storeProfile}
        brandName={effectiveBranding.sellerSidebarBrandName}
        brandLogo={effectiveBranding.sellerBrandLogoUrl}
        onOpenProfile={() => handleNavigate('profile')}
        onRequestLogout={() => setIsLogoutModalOpen(true)}
      />

      <div
        className={`seller-main-wrapper ${
          sidebarCollapsed ? 'sidebar-collapsed' : ''
        } ${isResizingSidebar ? 'is-resizing' : ''}`}
      >
        <SellerTopbar
          activePage={activePage}
          storeProfile={storeProfile}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onNavigate={(page) => {
            handleNavigate(page);
            setSearchQuery('');
          }}
          unreadNotificationsCount={unreadNotificationsCount}
          onOpenNotifications={() => handleNavigate('notifications')}
          onOpenProfile={() => handleNavigate('profile')}
          onRequestLogout={() => setIsLogoutModalOpen(true)}
          onJumpToReview={handleJumpToReview}
          theme={resolveEffectiveThemeMode(liveSellerTheme.themeMode)}
          onToggleTheme={handleQuickToggleTheme}
        />

        <main className="seller-page-content">
          {activePage === 'overview' && (
            <SellerOverview
              kpiSummary={kpiSummary}
              storeProfile={storeProfile}
              forecasts={forecasts}
              products={products}
              reviews={reviews}
              highlightedReviewId={highlightedReviewId}
              subOrders={subOrders}
              loyaltyMetrics={loyaltyMetrics}
              cancellationAndReturnInsights={cancellationAndReturnInsights}
              onRestockProduct={handleRestockProduct}
              onSendReply={handleSendReviewReply}
              onMarkPacked={handleMarkPacked}
              onOpenDispatch={(order) => setDispatchOrder(order)}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'products' && (
            <ManageProducts
              products={products}
              searchQuery={searchQuery}
              isAddDrawerOpen={isAddProductOpen}
              onOpenAddDrawer={() => setIsAddProductOpen(true)}
              onCloseAddDrawer={() => setIsAddProductOpen(false)}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onToggleProductActive={handleToggleProductActive}
              onRestockProduct={handleRestockProduct}
              onDeleteProduct={handleDeleteProduct}
            />
          )}

          {activePage === 'orders' && (
            <VendorOrders
              subOrders={subOrders}
              searchQuery={searchQuery}
              onMarkPacked={handleMarkPacked}
              onOpenDispatch={(order) => setDispatchOrder(order)}
              onMarkDelivered={handleMarkDelivered}
              onOpenTcsModal={(order) => setTcsOrderTarget(order)}
              onPrintTcsPdf={handlePrintTcsPdf}
              onCancelTcsCn={handleCancelTcsCn}
            />
          )}

          {activePage === 'payouts' && (
            <PayoutsAndReviews
              kpiSummary={kpiSummary}
              storeProfile={storeProfile}
              reviews={reviews}
              searchQuery={searchQuery}
              weeklySeries={weeklySeries}
              payoutCycles={payoutCycles}
              onSendReply={handleSendReviewReply}
              onExportLedger={() => showToast('Payout ledger CSV downloaded.')}
            />
          )}

          {activePage === 'notifications' && (
            <SellerNotificationsPage
              notifications={notifications}
              searchQuery={searchQuery}
              unreadCount={unreadNotificationsCount}
              onMarkAllRead={handleMarkAllNotificationsRead}
              onToggleRead={handleToggleNotificationRead}
              onDeleteNotification={handleDeleteNotification}
              onClearAllNotifications={handleClearAllNotifications}
              onNavigate={handleNavigate}
            />
          )}

          {(activePage === 'store-settings' || activePage === 'settings') && (
            <SellerSettingsPage
              initialSettings={storeSettings}
              storeName={storeProfile.storeName}
              vendorId={storeProfile._id}
              isSaving={isSavingSettings}
              onSaveSettings={handleSaveStoreSettings}
              onBrandingPreview={setLiveBranding}
              onTcsCostCenterRegistered={(vendorInfo) => {
                if (!vendorInfo) return;
                setStoreProfile((prev) => ({
                  ...prev,
                  tcsCostCenterCode: vendorInfo.tcsCostCenterCode || prev.tcsCostCenterCode,
                }));
              }}
              onShowToast={showToast}
            />
          )}

          {activePage === 'seller-page-settings' && (
            <SellerPageSettings
              savedTheme={savedSellerTheme}
              storeProfile={storeProfile}
              isSaving={isSavingTheme}
              isResetting={isResettingTheme}
              onPreviewTheme={setLiveSellerTheme}
              onSaveTheme={handleSavePageTheme}
              onResetDefaults={handleResetPageThemeDefaults}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'profile' && (
            <SellerProfilePage
              storeProfile={storeProfile}
              isSaving={isSavingProfile}
              isResettingPassword={isResettingPassword}
              onSaveProfile={handleSaveProfile}
              onResetPassword={handleResetSellerPassword}
            />
          )}
        </main>
      </div>

      <DispatchModal
        order={dispatchOrder}
        isOpen={Boolean(dispatchOrder)}
        onClose={() => setDispatchOrder(null)}
        onMarkPacked={handleMarkPacked}
        onSubmitDispatch={handleSubmitDispatch}
      />

      <TcsRiderDispatchModal
        isOpen={Boolean(tcsOrderTarget)}
        order={tcsOrderTarget}
        vendorId={storeProfile._id}
        costCenterCode={storeProfile.tcsCostCenterCode}
        onClose={() => setTcsOrderTarget(null)}
        onOrderSynced={handleOrderTcsSynced}
        onShowToast={showToast}
      />

      <LogoutConfirmModal
        isOpen={isLogoutModalOpen}
        onCancel={() => setIsLogoutModalOpen(false)}
        onConfirmLogout={handleConfirmLogout}
      />
    </div>
  );
}
