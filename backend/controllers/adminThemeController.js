const AdminThemeConfig = require('../models/AdminThemeConfig');

const { DEFAULT_ADMIN_THEME } = AdminThemeConfig;
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const VALID_SIDEBAR_MODES = new Set(['dark-obsidian', 'light', 'accent-gradient']);
const VALID_CORNER_RADII = new Set(['4px', '8px', '12px', '16px', '20px']);
const VALID_THEME_MODES = new Set(['light', 'dark', 'system']);

const sanitizeHex = (value, fallback) => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().toUpperCase();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
};

const getOrCreateThemeConfig = () =>
  AdminThemeConfig.findOneAndUpdate(
    { singletonKey: 'ADMIN_THEME_CONFIG' },
    { $setOnInsert: { singletonKey: 'ADMIN_THEME_CONFIG', ...DEFAULT_ADMIN_THEME } },
    { new: true, upsert: true, runValidators: true }
  ).lean();

/**
 * GET /api/admin/theme
 * Returns the persisted Admin-only theme configuration singleton.
 */
const getAdminTheme = async (_req, res) => {
  try {
    const theme = await getOrCreateThemeConfig();
    return res.json({
      success: true,
      theme,
      defaults: DEFAULT_ADMIN_THEME,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load Admin theme configuration.',
      error: error.message,
    });
  }
};

/**
 * PUT /api/admin/theme
 * Updates and persists the Admin-only theme tokens in MongoDB.
 */
const updateAdminTheme = async (req, res) => {
  try {
    const body = req.body || {};
    const current = await getOrCreateThemeConfig();

    const nextPayload = {
      activeSchemeId:
        typeof body.activeSchemeId === 'string' && body.activeSchemeId.trim()
          ? body.activeSchemeId.trim()
          : current.activeSchemeId,
      sidebarStyleMode: VALID_SIDEBAR_MODES.has(body.sidebarStyleMode)
        ? body.sidebarStyleMode
        : current.sidebarStyleMode,
      sidebarAccentColor: sanitizeHex(body.sidebarAccentColor, current.sidebarAccentColor),
      navbarBg: sanitizeHex(body.navbarBg, current.navbarBg),
      navbarBorder: sanitizeHex(body.navbarBorder, current.navbarBorder),
      cardSurface: sanitizeHex(body.cardSurface, current.cardSurface),
      cardBorder: sanitizeHex(body.cardBorder, current.cardBorder),
      canvasBg: sanitizeHex(body.canvasBg, current.canvasBg),
      graphPrimary: sanitizeHex(body.graphPrimary, current.graphPrimary),
      graphSecondary: sanitizeHex(body.graphSecondary, current.graphSecondary),
      cornerRadius: VALID_CORNER_RADII.has(body.cornerRadius)
        ? body.cornerRadius
        : current.cornerRadius,
      themeMode: VALID_THEME_MODES.has(body.themeMode)
        ? body.themeMode
        : current.themeMode,
      landmarkWallpaper:
        typeof body.landmarkWallpaper === 'boolean'
          ? body.landmarkWallpaper
          : current.landmarkWallpaper,
      smoothAnimations:
        typeof body.smoothAnimations === 'boolean'
          ? body.smoothAnimations
          : current.smoothAnimations,
      updatedBy: req.user?._id || null,
    };

    const theme = await AdminThemeConfig.findOneAndUpdate(
      { singletonKey: 'ADMIN_THEME_CONFIG' },
      { $set: nextPayload },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    return res.json({
      success: true,
      message: 'Admin theme configuration saved and applied.',
      theme,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to save Admin theme configuration.',
      error: error.message,
    });
  }
};

/**
 * POST /api/admin/theme/reset
 * Resets Admin-only theme tokens back to the original Trusify Light Orange default palette.
 */
const resetAdminTheme = async (req, res) => {
  try {
    const theme = await AdminThemeConfig.findOneAndUpdate(
      { singletonKey: 'ADMIN_THEME_CONFIG' },
      {
        $set: {
          ...DEFAULT_ADMIN_THEME,
          updatedBy: req.user?._id || null,
        },
      },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    return res.json({
      success: true,
      message: 'Admin theme reset to original Trusify Light defaults.',
      theme,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to reset Admin theme configuration.',
      error: error.message,
    });
  }
};

module.exports = {
  getAdminTheme,
  updateAdminTheme,
  resetAdminTheme,
};
