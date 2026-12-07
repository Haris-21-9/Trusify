export const ADMIN_BRAND_STORAGE_KEY = 'trusify_admin_brand_identity';

const DEFAULT_FAVICON_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23FF5A1F'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' font-family='Inter,Arial,sans-serif' font-weight='800' font-size='34' fill='%23FFFFFF'%3ET%3C/text%3E%3C/svg%3E";

export const readCachedBrandIdentity = () => {
  try {
    const raw = localStorage.getItem(ADMIN_BRAND_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const cacheBrandIdentity = (identity) => {
  try {
    localStorage.setItem(ADMIN_BRAND_STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // Ignore storage quota errors
  }
};

export const getDefaultTabTitle = (platformName = 'Trusify') =>
  `${platformName || 'Trusify'} — Super Admin Command Center`;

export const applyBrandIdentity = (
  { platformName = 'Trusify', brandLogoUrl = '', browserTabTitle = '' } = {},
  { persistLocal = true } = {}
) => {
  if (typeof document === 'undefined') return;

  const trimmedTitle = String(browserTabTitle || '').trim();
  const nextTitle = trimmedTitle || getDefaultTabTitle(platformName);
  document.title = nextTitle;

  const cleanLogo = String(brandLogoUrl || '').trim();
  const faviconHref = cleanLogo || DEFAULT_FAVICON_SVG;

  ['icon', 'shortcut icon'].forEach((relName) => {
    let link = document.querySelector(`link[rel='${relName}']`);
    if (!link) {
      link = document.createElement('link');
      link.rel = relName;
      document.head.appendChild(link);
    }
    link.href = faviconHref;
  });

  if (persistLocal) {
    cacheBrandIdentity({
      platformName: platformName || 'Trusify',
      brandLogoUrl: cleanLogo,
      browserTabTitle: nextTitle,
    });
  }
};
