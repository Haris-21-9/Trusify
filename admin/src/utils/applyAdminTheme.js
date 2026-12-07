export const ADMIN_THEME_STORAGE_KEY = 'trusify_admin_theme_config';

export const DEFAULT_ADMIN_THEME = {
  activeSchemeId: 'trusify-classic-light',
  sidebarStyleMode: 'light',
  sidebarAccentColor: '#FF5A1F',
  navbarBg: '#FFFFFF',
  navbarBorder: '#E2E8F0',
  cardSurface: '#FFFFFF',
  cardBorder: '#E2E8F0',
  canvasBg: '#F8FAFC',
  graphPrimary: '#FF5A1F',
  graphSecondary: '#10B981',
  cornerRadius: '12px',
  themeMode: 'light',
  landmarkWallpaper: true,
  smoothAnimations: true,
};

export const CURATED_AI_SCHEMES = [
  {
    id: 'trusify-classic-light',
    name: 'Trusify Classic Light',
    badge: 'Default',
    description: 'Signature crisp light workspace with Trusify Orange & Emerald telemetry',
    config: { ...DEFAULT_ADMIN_THEME },
  },
  {
    id: 'cyber-indigo-ai',
    name: 'Cyber Indigo AI',
    badge: 'AI Focus',
    description: 'Deep slate command sidebar with electric indigo accents & cool frost canvas',
    config: {
      activeSchemeId: 'cyber-indigo-ai',
      sidebarStyleMode: 'dark-obsidian',
      sidebarAccentColor: '#6366F1',
      navbarBg: '#FFFFFF',
      navbarBorder: '#E0E7FF',
      cardSurface: '#FFFFFF',
      cardBorder: '#E2E8F0',
      canvasBg: '#F4F6FB',
      graphPrimary: '#6366F1',
      graphSecondary: '#06B6D4',
      cornerRadius: '12px',
      themeMode: 'light',
    },
  },
  {
    id: 'emerald-velocity-ai',
    name: 'Emerald Velocity AI',
    badge: 'Finance',
    description: 'Mint-washed operational surface tuned for payout ledgers and growth tracking',
    config: {
      activeSchemeId: 'emerald-velocity-ai',
      sidebarStyleMode: 'light',
      sidebarAccentColor: '#10B981',
      navbarBg: '#FFFFFF',
      navbarBorder: '#D1FAE5',
      cardSurface: '#FFFFFF',
      cardBorder: '#E2E8F0',
      canvasBg: '#F4FBF8',
      graphPrimary: '#10B981',
      graphSecondary: '#0EA5E9',
      cornerRadius: '12px',
      themeMode: 'light',
    },
  },
  {
    id: 'sunset-amber-ai',
    name: 'Sunset Amber AI',
    badge: 'Warm',
    description: 'Golden amber executive console balanced with obsidian sidebar navigation',
    config: {
      activeSchemeId: 'sunset-amber-ai',
      sidebarStyleMode: 'dark-obsidian',
      sidebarAccentColor: '#F59E0B',
      navbarBg: '#FFFDF9',
      navbarBorder: '#FDE68A',
      cardSurface: '#FFFFFF',
      cardBorder: '#E5E7EB',
      canvasBg: '#FAF8F5',
      graphPrimary: '#F59E0B',
      graphSecondary: '#FF5A1F',
      cornerRadius: '12px',
      themeMode: 'light',
    },
  },
  {
    id: 'royal-amethyst-ai',
    name: 'Royal Amethyst AI',
    badge: 'Studio',
    description: 'Vibrant violet gradient sidebar paired with clean alabaster cards',
    config: {
      activeSchemeId: 'royal-amethyst-ai',
      sidebarStyleMode: 'accent-gradient',
      sidebarAccentColor: '#8B5CF6',
      navbarBg: '#FFFFFF',
      navbarBorder: '#EDE9FE',
      cardSurface: '#FFFFFF',
      cardBorder: '#E2E8F0',
      canvasBg: '#F7F5FC',
      graphPrimary: '#8B5CF6',
      graphSecondary: '#EC4899',
      cornerRadius: '16px',
      themeMode: 'light',
    },
  },
  {
    id: 'ocean-cyan-ai',
    name: 'Ocean Cyan AI',
    badge: 'Logistics',
    description: 'Crisp marine teal & sapphire dual-tone analytics for courier workflows',
    config: {
      activeSchemeId: 'ocean-cyan-ai',
      sidebarStyleMode: 'light',
      sidebarAccentColor: '#0EA5E9',
      navbarBg: '#FFFFFF',
      navbarBorder: '#E0F2FE',
      cardSurface: '#FFFFFF',
      cardBorder: '#DCE8F5',
      canvasBg: '#F3F8FC',
      graphPrimary: '#0EA5E9',
      graphSecondary: '#14B8A6',
      cornerRadius: '12px',
      themeMode: 'light',
    },
  },
  {
    id: 'crimson-velvet-ai',
    name: 'Crimson Velvet AI',
    badge: 'Risk Ops',
    description: 'High-contrast rose-crimson accents tailored for KYC & compliance audits',
    config: {
      activeSchemeId: 'crimson-velvet-ai',
      sidebarStyleMode: 'dark-obsidian',
      sidebarAccentColor: '#E11D48',
      navbarBg: '#FFFFFF',
      navbarBorder: '#FFE4E6',
      cardSurface: '#FFFFFF',
      cardBorder: '#E2E8F0',
      canvasBg: '#FBF7F8',
      graphPrimary: '#E11D48',
      graphSecondary: '#F97316',
      cornerRadius: '8px',
      themeMode: 'light',
    },
  },
  {
    id: 'midnight-neon-ai',
    name: 'Midnight Neon AI',
    badge: 'Dark UI',
    description: 'Full dark-mode command deck with neon cyan-orange telemetry lines',
    config: {
      activeSchemeId: 'midnight-neon-ai',
      sidebarStyleMode: 'dark-obsidian',
      sidebarAccentColor: '#FF5A1F',
      navbarBg: '#0F172A',
      navbarBorder: '#1E293B',
      cardSurface: '#111827',
      cardBorder: '#1F2937',
      canvasBg: '#0B1120',
      graphPrimary: '#FF5A1F',
      graphSecondary: '#22D3EE',
      cornerRadius: '12px',
      themeMode: 'dark',
    },
  },
];

export const SIDEBAR_SWATCHES = [
  '#FF5A1F',
  '#F97316',
  '#F59E0B',
  '#10B981',
  '#14B8A6',
  '#06B6D4',
  '#0EA5E9',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#EC4899',
  '#E11D48',
];

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

export const isValidHex = (hex) => typeof hex === 'string' && HEX_RE.test(hex.trim());

const parseHexRgb = (hex, fallback = [255, 90, 31]) => {
  if (!isValidHex(hex)) return fallback;
  const clean = hex.trim().slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
};

const getLuminance = (hex) => {
  const [r, g, b] = parseHexRgb(hex, [255, 255, 255]);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

const shadeHex = (hex, percent) => {
  const [r, g, b] = parseHexRgb(hex);
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  const adjust = (c) =>
    percent >= 0 ? clamp(c + (255 - c) * percent) : clamp(c * (1 + percent));
  return `#${[adjust(r), adjust(g), adjust(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
};

const hslToHex = (h, s, l) => {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (v) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
};

export const generateAiHarmoniousScheme = (currentTheme = DEFAULT_ADMIN_THEME) => {
  const baseHue = Math.floor(Math.random() * 360);
  const secondaryHue = (baseHue + 148) % 360;
  const accent = hslToHex(baseHue, 78, 52);
  const secondary = hslToHex(secondaryHue, 70, 44);
  const wantDark = currentTheme?.themeMode === 'dark';
  const sidebarModeCycle = wantDark
    ? 'dark-obsidian'
    : Math.random() > 0.45
      ? 'light'
      : 'dark-obsidian';

  return {
    ...(currentTheme || DEFAULT_ADMIN_THEME),
    activeSchemeId: `ai-custom-${baseHue}`,
    sidebarStyleMode: sidebarModeCycle,
    sidebarAccentColor: accent,
    navbarBg: wantDark ? '#0F172A' : '#FFFFFF',
    navbarBorder: wantDark ? '#1E293B' : hslToHex(baseHue, 32, 90),
    cardSurface: wantDark ? '#111827' : '#FFFFFF',
    cardBorder: wantDark ? '#1F2937' : '#E2E8F0',
    canvasBg: wantDark ? '#0B1120' : hslToHex(baseHue, 30, 97),
    graphPrimary: accent,
    graphSecondary: secondary,
  };
};

export const resolveEffectiveDark = (themeMode) => {
  if (themeMode === 'dark') return true;
  if (themeMode === 'light') return false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
};

export const readCachedAdminTheme = () => {
  try {
    const raw = localStorage.getItem(ADMIN_THEME_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ADMIN_THEME };
    return { ...DEFAULT_ADMIN_THEME, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_ADMIN_THEME };
  }
};

export const cacheAdminTheme = (config) => {
  try {
    localStorage.setItem(ADMIN_THEME_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
};

export const applyAdminTheme = (rawConfig = DEFAULT_ADMIN_THEME, { persistLocal = true } = {}) => {
  const theme = { ...DEFAULT_ADMIN_THEME, ...(rawConfig || {}) };
  if (typeof document === 'undefined') return theme;

  const root = document.documentElement;
  const isDark = resolveEffectiveDark(theme.themeMode);

  const accent = isValidHex(theme.sidebarAccentColor)
    ? theme.sidebarAccentColor.toUpperCase()
    : DEFAULT_ADMIN_THEME.sidebarAccentColor;
  const [ar, ag, ab] = parseHexRgb(accent);

  const isExactOrangeDefault = accent === '#FF5A1F' && !isDark;
  const accentHover = shadeHex(accent, isDark ? 0.14 : -0.12);
  const accentSoft = isExactOrangeDefault
    ? '#FFF7ED'
    : `rgba(${ar}, ${ag}, ${ab}, ${isDark ? 0.16 : 0.11})`;
  const accentBorder = isExactOrangeDefault
    ? '#FED7AA'
    : `rgba(${ar}, ${ag}, ${ab}, ${isDark ? 0.38 : 0.28})`;

  // Adapt surfaces safely when switching Dark / System Dark while user still holds light defaults
  const canvasBg =
    isDark && theme.canvasBg.toUpperCase() === '#F8FAFC'
      ? '#0B1120'
      : !isDark && theme.canvasBg.toUpperCase() === '#0B1120'
        ? '#F8FAFC'
        : theme.canvasBg;

  const cardSurface =
    isDark && theme.cardSurface.toUpperCase() === '#FFFFFF'
      ? '#111827'
      : !isDark && theme.cardSurface.toUpperCase() === '#111827'
        ? '#FFFFFF'
        : theme.cardSurface;

  const cardBorder =
    isDark && theme.cardBorder.toUpperCase() === '#E2E8F0'
      ? '#1F2937'
      : !isDark && theme.cardBorder.toUpperCase() === '#1F2937'
        ? '#E2E8F0'
        : theme.cardBorder;

  const navbarBg =
    isDark && theme.navbarBg.toUpperCase() === '#FFFFFF'
      ? '#0F172A'
      : !isDark && theme.navbarBg.toUpperCase() === '#0F172A'
        ? '#FFFFFF'
        : theme.navbarBg;

  const navbarBorder =
    isDark && theme.navbarBorder.toUpperCase() === '#E2E8F0'
      ? '#1E293B'
      : !isDark && theme.navbarBorder.toUpperCase() === '#1E293B'
        ? '#E2E8F0'
        : theme.navbarBorder;

  // Sidebar surface & foreground contrast tokens
  let sidebarBg = '#FFFFFF';
  let sidebarBorder = '#E2E8F0';
  let sidebarText = '#0F172A';
  let sidebarMuted = '#64748B';
  let sidebarHover = '#F8FAFC';
  let sidebarPillBg = accentSoft;
  let sidebarPillBorder = accentBorder;
  let sidebarPillText = accent;

  if (theme.sidebarStyleMode === 'dark-obsidian') {
    sidebarBg = '#0F172A';
    sidebarBorder = '#1E293B';
    sidebarText = '#F8FAFC';
    sidebarMuted = '#94A3B8';
    sidebarHover = 'rgba(255, 255, 255, 0.06)';
    sidebarPillBg = `rgba(${ar}, ${ag}, ${ab}, 0.18)`;
    sidebarPillBorder = `rgba(${ar}, ${ag}, ${ab}, 0.42)`;
    sidebarPillText = '#FFFFFF';
  } else if (theme.sidebarStyleMode === 'accent-gradient') {
    const deep = shadeHex(accent, -0.58);
    const mid = shadeHex(accent, -0.34);
    sidebarBg = `linear-gradient(165deg, ${mid} 0%, ${deep} 100%)`;
    sidebarBorder = `rgba(255, 255, 255, 0.14)`;
    sidebarText = '#FFFFFF';
    sidebarMuted = 'rgba(255, 255, 255, 0.72)';
    sidebarHover = 'rgba(255, 255, 255, 0.12)';
    sidebarPillBg = 'rgba(255, 255, 255, 0.18)';
    sidebarPillBorder = 'rgba(255, 255, 255, 0.34)';
    sidebarPillText = '#FFFFFF';
  } else if (isDark) {
    sidebarBg = '#111827';
    sidebarBorder = '#1F2937';
    sidebarText = '#F8FAFC';
    sidebarMuted = '#94A3B8';
    sidebarHover = '#1E293B';
    sidebarPillBg = `rgba(${ar}, ${ag}, ${ab}, 0.16)`;
    sidebarPillBorder = `rgba(${ar}, ${ag}, ${ab}, 0.36)`;
    sidebarPillText = accent;
  }

  const radiusPx = parseInt(theme.cornerRadius, 10) || 12;
  const radiusSm = `${Math.max(4, radiusPx - 4)}px`;
  const radiusLg = `${Math.min(24, radiusPx + 4)}px`;

  const navbarIsDark = getLuminance(navbarBg) < 0.45;

  root.style.setProperty('--admin-sidebar-bg', sidebarBg);
  root.style.setProperty('--admin-sidebar-border', sidebarBorder);
  root.style.setProperty('--admin-sidebar-text', sidebarText);
  root.style.setProperty('--admin-sidebar-muted', sidebarMuted);
  root.style.setProperty('--admin-sidebar-hover', sidebarHover);
  root.style.setProperty('--admin-sidebar-pill-bg', sidebarPillBg);
  root.style.setProperty('--admin-sidebar-pill-border', sidebarPillBorder);
  root.style.setProperty('--admin-sidebar-pill-text', sidebarPillText);

  root.style.setProperty('--admin-accent', accent);
  root.style.setProperty('--admin-accent-hover', accentHover);
  root.style.setProperty('--admin-accent-soft', accentSoft);
  root.style.setProperty('--admin-accent-border', accentBorder);

  root.style.setProperty('--admin-navbar-bg', navbarBg);
  root.style.setProperty('--admin-navbar-border', navbarBorder);
  root.style.setProperty(
    '--admin-navbar-text',
    navbarIsDark ? '#F8FAFC' : '#0F172A'
  );

  root.style.setProperty('--admin-card-bg', cardSurface);
  root.style.setProperty('--admin-card-border', cardBorder);
  root.style.setProperty('--admin-canvas-bg', canvasBg);

  root.style.setProperty(
    '--admin-graph-primary',
    isValidHex(theme.graphPrimary) ? theme.graphPrimary.toUpperCase() : '#FF5A1F'
  );
  root.style.setProperty(
    '--admin-graph-secondary',
    isValidHex(theme.graphSecondary) ? theme.graphSecondary.toUpperCase() : '#10B981'
  );

  root.style.setProperty('--admin-radius', `${radiusPx}px`);
  root.style.setProperty('--admin-radius-sm', radiusSm);
  root.style.setProperty('--admin-radius-lg', radiusLg);

  root.setAttribute('data-theme', isDark ? 'dark' : 'light');
  root.classList.toggle('dark-admin', isDark);
  root.classList.toggle('no-animations', theme.smoothAnimations === false);
  root.classList.toggle('landmark-wallpaper', theme.landmarkWallpaper !== false);

  if (persistLocal) {
    cacheAdminTheme(theme);
  }

  return theme;
};
