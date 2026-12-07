export const DEFAULT_SELLER_PAGE_THEME = {
  sidebarStyleMode: 'light',
  sidebarBg: '#FFFFFF',
  sidebarBorder: '#E2E8F0',
  sidebarAccentColor: '#FF5A1F',
  sidebarActiveSoft: '#FFF7ED',
  navbarBg: '#FFFFFF',
  navbarBorder: '#E2E8F0',
  cardSurface: '#FFFFFF',
  cardBorder: '#E2E8F0',
  canvasBg: '#F8FAFC',
  graphPrimary: '#FF5A1F',
  graphSecondary: '#10B981',
  cornerRadius: '12px',
  themeMode: 'light',
  smoothAnimations: true,
  presetId: 'trusify-classic',
};

export const SELLER_THEME_PRESETS = [
  {
    id: 'trusify-classic',
    name: 'Trusify Classic Light',
    badge: 'Default',
    description: 'Signature Trusify orange accents on crisp white cards.',
    theme: { ...DEFAULT_SELLER_PAGE_THEME },
  },
  {
    id: 'emerald-merchant',
    name: 'Emerald Merchant',
    badge: 'Growth',
    description: 'Fresh emerald merchant palette tuned for high-trust stores.',
    theme: {
      sidebarStyleMode: 'light',
      sidebarBg: '#FFFFFF',
      sidebarBorder: '#D1FAE5',
      sidebarAccentColor: '#059669',
      sidebarActiveSoft: '#ECFDF5',
      navbarBg: '#FFFFFF',
      navbarBorder: '#D1FAE5',
      cardSurface: '#FFFFFF',
      cardBorder: '#D1FAE5',
      canvasBg: '#F4FBF8',
      graphPrimary: '#059669',
      graphSecondary: '#0EA5E9',
      cornerRadius: '12px',
      themeMode: 'light',
      smoothAnimations: true,
      presetId: 'emerald-merchant',
    },
  },
  {
    id: 'midnight-slate',
    name: 'Midnight Slate',
    badge: 'Dark',
    description: 'Low-glare dark workspace with electric cyan metrics.',
    theme: {
      sidebarStyleMode: 'dark',
      sidebarBg: '#0F172A',
      sidebarBorder: '#1E293B',
      sidebarAccentColor: '#38BDF8',
      sidebarActiveSoft: 'rgba(56, 189, 248, 0.14)',
      navbarBg: '#0F172A',
      navbarBorder: '#1E293B',
      cardSurface: '#111827',
      cardBorder: '#283548',
      canvasBg: '#0B1120',
      graphPrimary: '#38BDF8',
      graphSecondary: '#34D399',
      cornerRadius: '12px',
      themeMode: 'dark',
      smoothAnimations: true,
      presetId: 'midnight-slate',
    },
  },
  {
    id: 'royal-indigo',
    name: 'Royal Indigo',
    badge: 'Studio',
    description: 'Clean indigo chrome paired with a refined dark sidebar.',
    theme: {
      sidebarStyleMode: 'dark',
      sidebarBg: '#1E1B4B',
      sidebarBorder: '#312E81',
      sidebarAccentColor: '#6366F1',
      sidebarActiveSoft: 'rgba(99, 102, 241, 0.16)',
      navbarBg: '#FFFFFF',
      navbarBorder: '#E0E7FF',
      cardSurface: '#FFFFFF',
      cardBorder: '#E0E7FF',
      canvasBg: '#F5F7FF',
      graphPrimary: '#6366F1',
      graphSecondary: '#10B981',
      cornerRadius: '16px',
      themeMode: 'light',
      smoothAnimations: true,
      presetId: 'royal-indigo',
    },
  },
  {
    id: 'sunset-gold',
    name: 'Sunset Gold',
    badge: 'Warm',
    description: 'Warm amber commerce highlights with gentle cream surfaces.',
    theme: {
      sidebarStyleMode: 'light',
      sidebarBg: '#FFFDF8',
      sidebarBorder: '#FDE68A',
      sidebarAccentColor: '#D97706',
      sidebarActiveSoft: '#FFFBEB',
      navbarBg: '#FFFDF8',
      navbarBorder: '#FDE68A',
      cardSurface: '#FFFFFF',
      cardBorder: '#FDE68A',
      canvasBg: '#FEFCE8',
      graphPrimary: '#D97706',
      graphSecondary: '#059669',
      cornerRadius: '12px',
      themeMode: 'light',
      smoothAnimations: true,
      presetId: 'sunset-gold',
    },
  },
  {
    id: 'ocean-teal',
    name: 'Ocean Teal',
    badge: 'Balanced',
    description: 'Calm teal navigation paired with deep forest accents.',
    theme: {
      sidebarStyleMode: 'light',
      sidebarBg: '#FFFFFF',
      sidebarBorder: '#CCFBF1',
      sidebarAccentColor: '#0D9488',
      sidebarActiveSoft: '#F0FDFA',
      navbarBg: '#FFFFFF',
      navbarBorder: '#CCFBF1',
      cardSurface: '#FFFFFF',
      cardBorder: '#CCFBF1',
      canvasBg: '#F4FBFB',
      graphPrimary: '#0D9488',
      graphSecondary: '#F59E0B',
      cornerRadius: '12px',
      themeMode: 'light',
      smoothAnimations: true,
      presetId: 'ocean-teal',
    },
  },
];

const hexToRgb = (hex) => {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return null;
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
};

const adjustHexBrightness = (hex, amount = -20) => {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const clamp = (n) => Math.max(0, Math.min(255, n));
  const r = clamp(rgb.r + amount).toString(16).padStart(2, '0');
  const g = clamp(rgb.g + amount).toString(16).padStart(2, '0');
  const b = clamp(rgb.b + amount).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`.toUpperCase();
};

const toRgba = (hex, alpha, fallback) => {
  const rgb = hexToRgb(hex);
  if (!rgb) return fallback;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
};

export const resolveEffectiveThemeMode = (themeMode = 'light') => {
  if (themeMode === 'dark') return 'dark';
  if (
    themeMode === 'system' &&
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
};

export const generateHarmoniousSellerTheme = (currentTheme = DEFAULT_SELLER_PAGE_THEME) => {
  const palettes = [
    { accent: '#FF5A1F', secondary: '#10B981', soft: '#FFF7ED', canvas: '#F8FAFC', border: '#FED7AA' },
    { accent: '#2563EB', secondary: '#10B981', soft: '#EFF6FF', canvas: '#F8FAFC', border: '#BFDBFE' },
    { accent: '#7C3AED', secondary: '#EC4899', soft: '#F5F3FF', canvas: '#FAF9FF', border: '#DDD6FE' },
    { accent: '#0D9488', secondary: '#F59E0B', soft: '#F0FDFA', canvas: '#F4FBFB', border: '#99F6E4' },
    { accent: '#E11D48', secondary: '#6366F1', soft: '#FFF1F2', canvas: '#FFF9FA', border: '#FECDD3' },
  ];

  const currentIdx = palettes.findIndex(
    (p) => p.accent.toUpperCase() === String(currentTheme?.sidebarAccentColor || '').toUpperCase()
  );
  const pick = palettes[(currentIdx + 1) % palettes.length];
  const isDark = resolveEffectiveThemeMode(currentTheme?.themeMode) === 'dark';

  return {
    ...DEFAULT_SELLER_PAGE_THEME,
    ...currentTheme,
    presetId: 'ai-harmonious',
    sidebarStyleMode: isDark ? 'dark' : currentTheme?.sidebarStyleMode || 'light',
    sidebarBg: isDark ? '#0F172A' : '#FFFFFF',
    sidebarBorder: isDark ? '#283548' : '#E2E8F0',
    sidebarAccentColor: pick.accent,
    sidebarActiveSoft: isDark ? toRgba(pick.accent, 0.16, pick.soft) : pick.soft,
    navbarBg: isDark ? '#0F172A' : '#FFFFFF',
    navbarBorder: isDark ? '#283548' : '#E2E8F0',
    cardSurface: isDark ? '#111827' : '#FFFFFF',
    cardBorder: isDark ? '#283548' : '#E2E8F0',
    canvasBg: isDark ? '#0B1120' : pick.canvas,
    graphPrimary: pick.accent,
    graphSecondary: pick.secondary,
  };
};

const LIGHT_HEX_SET = new Set(['#FFFFFF', '#F8FAFC', '#FFFDF8', '#FEFCE8', '#F4FBF8', '#F5F7FF', '#F4FBFB']);

const isLightHex = (color) => LIGHT_HEX_SET.has(String(color || '').trim().toUpperCase());

export const applySellerTheme = (themeInput = {}, vendorId = '', branding = {}) => {
  if (typeof document === 'undefined') return { ...DEFAULT_SELLER_PAGE_THEME, ...themeInput };

  const config = { ...DEFAULT_SELLER_PAGE_THEME, ...(themeInput || {}) };
  const effectiveMode = resolveEffectiveThemeMode(config.themeMode);
  const root = document.documentElement;

  root.setAttribute('data-theme', effectiveMode);
  root.classList.toggle('dark-seller', effectiveMode === 'dark');
  root.classList.toggle('no-animations', config.smoothAnimations === false);

  const isDarkWorkspace = effectiveMode === 'dark';
  const sidebarIsDark = isDarkWorkspace || config.sidebarStyleMode === 'dark';

  const resolvedSidebarBg = isDarkWorkspace
    ? isLightHex(config.sidebarBg)
      ? '#0F172A'
      : config.sidebarBg
    : sidebarIsDark && isLightHex(config.sidebarBg)
      ? '#0F172A'
      : config.sidebarBg || '#FFFFFF';

  const resolvedSidebarBorder = isDarkWorkspace
    ? '#283548'
    : sidebarIsDark && ['#E2E8F0', '#D1FAE5', '#CCFBF1', '#E0E7FF', '#FDE68A'].includes(String(config.sidebarBorder).toUpperCase())
      ? '#1E293B'
      : config.sidebarBorder || '#E2E8F0';

  const resolvedNavbarBg = isDarkWorkspace
    ? isLightHex(config.navbarBg)
      ? '#0F172A'
      : config.navbarBg
    : config.navbarBg || '#FFFFFF';

  const resolvedNavbarBorder = isDarkWorkspace
    ? '#283548'
    : config.navbarBorder || '#E2E8F0';

  const resolvedCardSurface = isDarkWorkspace
    ? isLightHex(config.cardSurface)
      ? '#111827'
      : config.cardSurface
    : config.cardSurface || '#FFFFFF';

  const resolvedCardBorder = isDarkWorkspace
    ? '#283548'
    : config.cardBorder || '#E2E8F0';

  const resolvedCanvasBg = isDarkWorkspace
    ? isLightHex(config.canvasBg)
      ? '#0B1120'
      : config.canvasBg
    : config.canvasBg || '#F8FAFC';

  const accent = config.sidebarAccentColor || '#FF5A1F';
  const accentHover = adjustHexBrightness(accent, -16);
  const accentSoft = isDarkWorkspace
    ? toRgba(accent, 0.16, 'rgba(255, 90, 31, 0.14)')
    : config.sidebarActiveSoft || toRgba(accent, 0.1, '#FFF7ED');
  const accentBorder = toRgba(accent, isDarkWorkspace ? 0.36 : 0.32, '#FED7AA');

  const radius = config.cornerRadius || '12px';
  const radiusLg = `${Math.min(24, (parseInt(radius, 10) || 12) + 4)}px`;

  // Per-seller scoped CSS variables
  root.style.setProperty('--seller-sidebar-bg', resolvedSidebarBg);
  root.style.setProperty('--seller-sidebar-border', resolvedSidebarBorder);
  root.style.setProperty('--seller-sidebar-text', sidebarIsDark ? '#F1F5F9' : '#0F172A');
  root.style.setProperty('--seller-sidebar-muted', sidebarIsDark ? '#94A3B8' : '#64748B');
  root.style.setProperty('--seller-sidebar-hover', sidebarIsDark ? 'rgba(255, 255, 255, 0.06)' : resolvedCanvasBg);
  root.style.setProperty('--seller-accent', accent);
  root.style.setProperty('--seller-accent-hover', accentHover);
  root.style.setProperty('--seller-accent-soft', accentSoft);
  root.style.setProperty('--seller-accent-border', accentBorder);
  root.style.setProperty('--seller-navbar-bg', resolvedNavbarBg);
  root.style.setProperty('--seller-navbar-border', resolvedNavbarBorder);
  root.style.setProperty('--seller-card-bg', resolvedCardSurface);
  root.style.setProperty('--seller-card-border', resolvedCardBorder);
  root.style.setProperty('--seller-canvas-bg', resolvedCanvasBg);
  root.style.setProperty('--seller-graph-primary', config.graphPrimary || accent);
  root.style.setProperty('--seller-graph-secondary', config.graphSecondary || '#10B981');
  root.style.setProperty('--seller-radius', radius);
  root.style.setProperty('--seller-radius-lg', radiusLg);

  // Synchronize global Trusify tokens across all Seller sub-pages & charts
  root.style.setProperty('--bg-canvas', resolvedCanvasBg);
  root.style.setProperty('--surface-card', resolvedCardSurface);
  root.style.setProperty('--border-subtle', resolvedCardBorder);
  root.style.setProperty('--brand-orange', accent);
  root.style.setProperty('--brand-orange-hover', accentHover);
  root.style.setProperty('--brand-orange-soft', accentSoft);
  root.style.setProperty('--brand-orange-border', accentBorder);
  root.style.setProperty('--status-emerald', config.graphSecondary || '#10B981');
  root.style.setProperty('--radius-md', radius);
  root.style.setProperty('--radius-lg', radiusLg);
  root.style.setProperty(
    '--topbar-backdrop',
    toRgba(resolvedNavbarBg, 0.92, isDarkWorkspace ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.92)')
  );

  const customBrandName =
    String(branding?.sellerSidebarBrandName || branding?.brandName || '').trim() ||
    'Trusify';
  const customBrowserTabTitle = String(branding?.sellerBrowserTabTitle || '').trim();
  const customBrandLogo = String(
    branding?.sellerBrandLogoUrl || branding?.brandLogo || ''
  ).trim();
  const brandLetter = customBrandName.charAt(0).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'T';

  document.title =
    customBrowserTabTitle || `${customBrandName} Seller Portal — Vendor CRM & Operations`;

  // Sync browser favicon with uploaded/pasted custom image OR dynamic brand monogram SVG
  const faviconEl = document.getElementById('trusify-favicon');
  if (faviconEl) {
    if (customBrandLogo) {
      faviconEl.removeAttribute('type');
      faviconEl.setAttribute('href', customBrandLogo);
    } else {
      const encAccent = encodeURIComponent(accent);
      const svg = isDarkWorkspace
        ? `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='16' fill='%230F172A' stroke='${encAccent}' stroke-width='4'/><text x='32' y='43' text-anchor='middle' font-family='Inter,Arial,sans-serif' font-weight='800' font-size='34' fill='${encAccent}'>${brandLetter}</text></svg>`
        : `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='16' fill='${encAccent}'/><text x='32' y='43' text-anchor='middle' font-family='Inter,Arial,sans-serif' font-weight='800' font-size='34' fill='%23FFFFFF'>${brandLetter}</text></svg>`;
      faviconEl.setAttribute('type', 'image/svg+xml');
      faviconEl.setAttribute('href', `data:image/svg+xml,${svg}`);
    }
  }

  try {
    localStorage.setItem('trusify_seller_theme', effectiveMode);
    const cacheKey = vendorId
      ? `trusify_seller_page_theme_${vendorId}`
      : 'trusify_seller_page_theme_default';
    localStorage.setItem(cacheKey, JSON.stringify(config));

    if (
      branding &&
      (branding.sellerSidebarBrandName !== undefined ||
        branding.sellerBrowserTabTitle !== undefined ||
        branding.sellerBrandLogoUrl !== undefined)
    ) {
      const brandingKey = vendorId
        ? `trusify_seller_branding_${vendorId}`
        : 'trusify_seller_branding_default';
      localStorage.setItem(
        brandingKey,
        JSON.stringify({
          sellerSidebarBrandName: customBrandName,
          sellerBrowserTabTitle: customBrowserTabTitle,
          sellerBrandLogoUrl: customBrandLogo,
        })
      );
    }
  } catch {
    // Ignore storage errors
  }

  return config;
};

export const readCachedVendorTheme = (vendorId = '') => {
  try {
    const raw =
      (vendorId && localStorage.getItem(`trusify_seller_page_theme_${vendorId}`)) ||
      localStorage.getItem('trusify_seller_page_theme_default');
    if (raw) {
      return { ...DEFAULT_SELLER_PAGE_THEME, ...JSON.parse(raw) };
    }
    const mode = localStorage.getItem('trusify_seller_theme');
    return {
      ...DEFAULT_SELLER_PAGE_THEME,
      themeMode: mode === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return { ...DEFAULT_SELLER_PAGE_THEME };
  }
};

export const readCachedVendorBranding = (vendorId = '') => {
  try {
    const raw =
      (vendorId && localStorage.getItem(`trusify_seller_branding_${vendorId}`)) ||
      localStorage.getItem('trusify_seller_branding_default');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        sellerSidebarBrandName: parsed.sellerSidebarBrandName || 'Trusify',
        sellerBrowserTabTitle: parsed.sellerBrowserTabTitle || '',
        sellerBrandLogoUrl: parsed.sellerBrandLogoUrl || '',
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    sellerSidebarBrandName: 'Trusify',
    sellerBrowserTabTitle: '',
    sellerBrandLogoUrl: '',
  };
};
