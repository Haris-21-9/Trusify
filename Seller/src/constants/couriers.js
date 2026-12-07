export const COURIER_PARTNERS = [
  {
    id: 'TCS',
    name: 'TCS Express',
    region: 'Domestic (PK)',
    eta: '24–48 hrs',
    samplePrefix: 'TCS-',
  },
  {
    id: 'Leopards',
    name: 'Leopards Courier',
    region: 'Domestic (PK)',
    eta: '24–72 hrs',
    samplePrefix: 'LPD-',
  },
  {
    id: 'DHL',
    name: 'DHL Express',
    region: 'International',
    eta: '2–4 business days',
    samplePrefix: 'DHL-',
  },
  {
    id: 'FedEx',
    name: 'FedEx Priority',
    region: 'International',
    eta: '2–5 business days',
    samplePrefix: 'FDX-',
  },
];

export const getInitials = (name) => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'NS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const formatTimestamp = (dateInput = new Date()) => {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
};

export const getCurrentCycleLabel = (date = new Date()) => {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const fmt = (d) =>
    d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  return `${fmt(start)} – ${fmt(end)}`;
};

export const DEFAULT_STORE_SETTINGS = {
  isStoreOpen: true,
  lowStockThreshold: 5,
  autoReplyEnabled: false,
  returnPolicyDays: 14,
  defaultCourier: 'TCS Express',
  storeDescription: '',
  pickupAddress: '',
  brandName: 'Trusify',
  brandLogo: '',
  sellerSidebarBrandName: 'Trusify',
  sellerBrowserTabTitle: '',
  sellerBrandLogoUrl: '',
  alertPrefs: {
    newSubOrderAlerts: true,
    lowStockAlerts: true,
    negativeReviewAlerts: true,
  },
};

export const buildEmptyStoreProfile = (user = null) => {
  const ownerName = user?.name || 'New Seller';
  const storeName = user?.storeName || 'My Store';
  const commissionRate = typeof user?.commissionRate === 'number' ? user.commissionRate : 0.1;
  const storeStatus = user?.storeStatus || 'Pending';
  const loginCount = typeof user?.loginCount === 'number' && user.loginCount > 0 ? user.loginCount : 1;
  const settings = user?.storeSettings || {};

  return {
    _id: user?._id || '',
    storeCode:
      user?.storeCode ||
      (user?._id ? `STR-${String(user._id).slice(-5).toUpperCase()}` : 'NEW-STORE'),
    vendorUserId:
      user?.vendorUserId ||
      (user?._id ? `VND-${String(user._id).slice(-4).toUpperCase()}` : 'VND-NEW'),
    issuedPassword: user?.issuedPassword || '',
    passwordLastResetAt: user?.passwordLastResetAt || null,
    passwordResetBy: user?.passwordResetBy || null,
    email: user?.email || '',
    phone: user?.phone || '',
    whatsappNumber: user?.whatsappNumber || user?.phone || '',
    isWhatsAppVerified: Boolean(user?.isWhatsAppVerified),
    address: user?.address || { city: 'Lahore', country: 'Pakistan' },
    storeName,
    categoryFocus: user?.categoryFocus || '',
    ownerName,
    ownerTitle:
      storeStatus === 'Active' ? 'Verified Merchant' : user?._id ? 'Seller Account' : 'New Seller',
    ownerInitials: getInitials(user?.storeName || ownerName),
    storeStatus,
    aiTrustScore: typeof user?.aiTrustScore === 'number' ? user.aiTrustScore : null,
    sentimentScore: typeof user?.sentimentScore === 'number' ? user.sentimentScore : null,
    commissionRate,
    loginCount,
    isFirstLogin: loginCount === 1,
    isStoreOpen:
      typeof settings.isStoreOpen === 'boolean'
        ? settings.isStoreOpen
        : storeStatus !== 'Suspended',
    payoutCycleLabel: getCurrentCycleLabel(),
    nextPayoutDate: 'End of billing cycle',
    payoutMethod: user?.payoutMethod || 'Not configured',
  };
};

export const formatPKR = (amount, decimals = 2) =>
  `PKR ${Number(amount || 0).toLocaleString('en-PK', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;

export const buildEmptyKpiSummary = (commissionRate = 0.1) => ({
  grossSales: 0,
  grossSalesDelta: '',
  commissionRatePct: Math.round(commissionRate * 100),
  commissionDeducted: 0,
  netBalanceOwed: 0,
  settledThisMonth: 0,
  pendingRelease: 0,
  sentimentPositivePct: 0,
  sentimentDelta: '',
  totalVerifiedReviews: 0,
  totalSubOrders: 0,
});
