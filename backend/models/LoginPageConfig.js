const mongoose = require('mongoose');

const DEFAULT_HERO_IMAGE =
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&auto=format&fit=crop&q=85';

const DEFAULT_LOGIN_CONFIG = {
  brandName: 'Trusify',
  brandLogoUrl: '',
  browserTabTitle: 'Trusify — Sign In & Create Account',
  welcomeTitle: 'Welcome back to Trusify',
  welcomeSubtitle:
    'Sign in with your verified credentials to shop or manage your storefront.',
  heroHeadline: 'Seasonal Flagship Collection Sale',
  heroSubtext:
    'Discounts of up to 50% on AI-verified products across Trusify.',
  customHeroImageUrl: '',
  featuredProductId: null,
  defaultAuthMethod: 'email',
  ctaColor: '#0F172A',
};

const loginPageConfigSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'LOGIN_PAGE_CONFIG',
      unique: true,
    },
    brandName: {
      type: String,
      trim: true,
      default: DEFAULT_LOGIN_CONFIG.brandName,
    },
    brandLogoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    browserTabTitle: {
      type: String,
      trim: true,
      default: DEFAULT_LOGIN_CONFIG.browserTabTitle,
    },
    welcomeTitle: {
      type: String,
      trim: true,
      default: DEFAULT_LOGIN_CONFIG.welcomeTitle,
    },
    welcomeSubtitle: {
      type: String,
      trim: true,
      default: DEFAULT_LOGIN_CONFIG.welcomeSubtitle,
    },
    heroHeadline: {
      type: String,
      trim: true,
      default: DEFAULT_LOGIN_CONFIG.heroHeadline,
    },
    heroSubtext: {
      type: String,
      trim: true,
      default: DEFAULT_LOGIN_CONFIG.heroSubtext,
    },
    customHeroImageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    featuredProductId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    defaultAuthMethod: {
      type: String,
      enum: ['email', 'phone'],
      default: 'email',
    },
    ctaColor: {
      type: String,
      enum: ['#0F172A', '#FF5A1F'],
      default: '#0F172A',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

const LoginPageConfig = mongoose.model('LoginPageConfig', loginPageConfigSchema);
LoginPageConfig.DEFAULT_LOGIN_CONFIG = DEFAULT_LOGIN_CONFIG;
LoginPageConfig.DEFAULT_HERO_IMAGE = DEFAULT_HERO_IMAGE;

module.exports = LoginPageConfig;
