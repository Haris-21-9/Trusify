const mongoose = require('mongoose');

const DEFAULT_LOGIN_HERO_IMAGE =
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&auto=format&fit=crop&q=85';

const DEFAULT_BRAND_SETTINGS = {
  mainBrandName: 'Trusify',
  adminTerminalName: 'Trusify — Super Admin Command Center',
  customerTerminalName: 'Trusify — Online AI Marketplace',
  sellerTerminalName: 'Trusify Seller Portal — Vendor Workspace',
  mobileTerminalName: 'Trusify',
  loginPageBrandName: 'Trusify',
  loginBrowserTabTitle: 'Trusify — Sign In & Create Account',
  loginHeroHeadline: 'Seasonal Flagship Collection Sale',
  loginHeroSubtext:
    'Discounts of up to 50% on AI-verified products across Trusify.',
  loginHeroImageUrl: '',
  loginLogoUrl: '',
  loginCtaColor: '#0F172A',
  brandLogoUrl: '',
  mobileLogoUrl: '',
  supportEmail: 'support@trusify.pk',
  currencySymbol: 'PKR',
  salesTaxRate: 5.0,
  maintenanceMode: false,
};

const brandSettingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'GLOBAL_BRAND_SETTINGS',
      unique: true,
    },
    mainBrandName: {
      type: String,
      trim: true,
      default: DEFAULT_BRAND_SETTINGS.mainBrandName,
    },
    adminTerminalName: {
      type: String,
      trim: true,
      default: DEFAULT_BRAND_SETTINGS.adminTerminalName,
    },
    customerTerminalName: {
      type: String,
      trim: true,
      default: DEFAULT_BRAND_SETTINGS.customerTerminalName,
    },
    sellerTerminalName: {
      type: String,
      trim: true,
      default: DEFAULT_BRAND_SETTINGS.sellerTerminalName,
    },
    mobileTerminalName: {
      type: String,
      trim: true,
      default: DEFAULT_BRAND_SETTINGS.mobileTerminalName,
    },
    loginPageBrandName: {
      type: String,
      trim: true,
      default: DEFAULT_BRAND_SETTINGS.loginPageBrandName,
    },
    loginBrowserTabTitle: {
      type: String,
      trim: true,
      default: DEFAULT_BRAND_SETTINGS.loginBrowserTabTitle,
    },
    loginHeroHeadline: {
      type: String,
      trim: true,
      default: DEFAULT_BRAND_SETTINGS.loginHeroHeadline,
    },
    loginHeroSubtext: {
      type: String,
      trim: true,
      default: DEFAULT_BRAND_SETTINGS.loginHeroSubtext,
    },
    loginHeroImageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    loginLogoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    loginCtaColor: {
      type: String,
      enum: ['#0F172A', '#FF5A1F'],
      default: '#0F172A',
    },
    brandLogoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    mobileLogoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    supportEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: DEFAULT_BRAND_SETTINGS.supportEmail,
    },
    currencySymbol: {
      type: String,
      trim: true,
      default: DEFAULT_BRAND_SETTINGS.currencySymbol,
    },
    salesTaxRate: {
      type: Number,
      min: 0,
      max: 50,
      default: DEFAULT_BRAND_SETTINGS.salesTaxRate,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

const BrandSettings = mongoose.model('BrandSettings', brandSettingsSchema);
BrandSettings.DEFAULT_BRAND_SETTINGS = DEFAULT_BRAND_SETTINGS;
BrandSettings.DEFAULT_LOGIN_HERO_IMAGE = DEFAULT_LOGIN_HERO_IMAGE;

module.exports = BrandSettings;
