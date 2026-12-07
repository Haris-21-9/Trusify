const mongoose = require('mongoose');

const DEFAULT_ADMIN_THEME = {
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

const adminThemeConfigSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'ADMIN_THEME_CONFIG',
      unique: true,
    },
    activeSchemeId: {
      type: String,
      default: DEFAULT_ADMIN_THEME.activeSchemeId,
      trim: true,
    },
    sidebarStyleMode: {
      type: String,
      enum: ['dark-obsidian', 'light', 'accent-gradient'],
      default: DEFAULT_ADMIN_THEME.sidebarStyleMode,
    },
    sidebarAccentColor: {
      type: String,
      default: DEFAULT_ADMIN_THEME.sidebarAccentColor,
      trim: true,
    },
    navbarBg: {
      type: String,
      default: DEFAULT_ADMIN_THEME.navbarBg,
      trim: true,
    },
    navbarBorder: {
      type: String,
      default: DEFAULT_ADMIN_THEME.navbarBorder,
      trim: true,
    },
    cardSurface: {
      type: String,
      default: DEFAULT_ADMIN_THEME.cardSurface,
      trim: true,
    },
    cardBorder: {
      type: String,
      default: DEFAULT_ADMIN_THEME.cardBorder,
      trim: true,
    },
    canvasBg: {
      type: String,
      default: DEFAULT_ADMIN_THEME.canvasBg,
      trim: true,
    },
    graphPrimary: {
      type: String,
      default: DEFAULT_ADMIN_THEME.graphPrimary,
      trim: true,
    },
    graphSecondary: {
      type: String,
      default: DEFAULT_ADMIN_THEME.graphSecondary,
      trim: true,
    },
    cornerRadius: {
      type: String,
      enum: ['4px', '8px', '12px', '16px', '20px'],
      default: DEFAULT_ADMIN_THEME.cornerRadius,
    },
    themeMode: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: DEFAULT_ADMIN_THEME.themeMode,
    },
    landmarkWallpaper: {
      type: Boolean,
      default: DEFAULT_ADMIN_THEME.landmarkWallpaper,
    },
    smoothAnimations: {
      type: Boolean,
      default: DEFAULT_ADMIN_THEME.smoothAnimations,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

const AdminThemeConfig = mongoose.model('AdminThemeConfig', adminThemeConfigSchema);
AdminThemeConfig.DEFAULT_ADMIN_THEME = DEFAULT_ADMIN_THEME;

module.exports = AdminThemeConfig;
