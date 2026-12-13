const mongoose = require('mongoose');
const BrandSettings = require('../models/BrandSettings');
const PlatformSettings = require('../models/PlatformSettings');
const LoginPageConfig = require('../models/LoginPageConfig');
const Product = require('../models/Product');

const { DEFAULT_BRAND_SETTINGS, DEFAULT_LOGIN_HERO_IMAGE } = BrandSettings;

const isVercelEnv = Boolean(process.env.VERCEL);

const cleanTerminalOrigin = (val, localFallback, vercelFallback) =>
  String(val || (isVercelEnv ? vercelFallback : localFallback))
    .trim()
    .replace(/\/+$/, '');

const CONNECTED_TERMINALS = [
  {
    id: 'admin',
    name: 'Admin Command Center',
    origin: cleanTerminalOrigin(
      process.env.ADMIN_TERMINAL_URL,
      'http://localhost:3001',
      'https://trusify-admin.vercel.app'
    ),
  },
  {
    id: 'customer',
    name: 'Customer Storefront',
    origin: cleanTerminalOrigin(
      process.env.CUSTOMER_TERMINAL_URL,
      'http://localhost:3000',
      'https://trusify-customer.vercel.app'
    ),
  },
  {
    id: 'seller',
    name: 'Seller Portal',
    origin: cleanTerminalOrigin(
      process.env.SELLER_TERMINAL_URL,
      'http://localhost:3002',
      'https://trusify-seller.vercel.app'
    ),
  },
  {
    id: 'login',
    name: 'Login & Sign-Up Gateway',
    origin: cleanTerminalOrigin(
      process.env.LOGIN_TERMINAL_URL,
      'http://localhost:3003',
      'https://trusify-login-chi.vercel.app'
    ),
  },
  {
    id: 'mobile',
    name: 'Mobile App (Android / iOS)',
    origin: 'com.trusify.marketplace',
  },
];

const getOrCreateBrandConfig = () =>
  BrandSettings.findOneAndUpdate(
    { singletonKey: 'GLOBAL_BRAND_SETTINGS' },
    {
      $setOnInsert: {
        singletonKey: 'GLOBAL_BRAND_SETTINGS',
        ...DEFAULT_BRAND_SETTINGS,
      },
    },
    { new: true, upsert: true, runValidators: true }
  ).lean();

const fetchFeaturedHeroProduct = () =>
  Product.findOne({ isActive: { $ne: false } })
    .sort({ isFlashSale: -1, rating: -1, soldCount: -1, createdAt: -1 })
    .select('title price originalPrice discountPercent rating reviewCount imageUrl sellerName category')
    .lean();

const fetchAvailableProductImages = async () => {
  const products = await Product.find({ isActive: { $ne: false } })
    .sort({ isFlashSale: -1, rating: -1, soldCount: -1, createdAt: -1 })
    .limit(12)
    .select('_id title imageUrl price rating')
    .lean();

  return products
    .filter((p) => String(p.imageUrl || '').trim().length > 0)
    .map((p) => ({
      _id: p._id,
      title: p.title || 'Trusify Product',
      image: p.imageUrl,
      imageUrl: p.imageUrl,
      price: Number(p.price || 0),
      rating: Number(p.rating || 4.8),
    }));
};

const formatBrandPayload = async (doc) => {
  const [featuredProduct, availableProductImages] = await Promise.all([
    fetchFeaturedHeroProduct().catch(() => null),
    fetchAvailableProductImages().catch(() => []),
  ]);

  const resolvedLoginHeroImageUrl =
    String(doc.loginHeroImageUrl || '').trim() ||
    featuredProduct?.imageUrl ||
    DEFAULT_LOGIN_HERO_IMAGE;

  const resolvedLoginLogoUrl =
    String(doc.loginLogoUrl || '').trim() ||
    String(doc.brandLogoUrl || '').trim() ||
    '';

  const resolvedMobileLogoUrl =
    String(doc.mobileLogoUrl || '').trim() ||
    String(doc.brandLogoUrl || '').trim() ||
    '';

  return {
    config: {
      ...DEFAULT_BRAND_SETTINGS,
      ...doc,
      resolvedLoginHeroImageUrl,
      resolvedLoginLogoUrl,
      resolvedMobileLogoUrl,
    },
    featuredProduct: featuredProduct || null,
    availableProductImages,
    connectedTerminals: CONNECTED_TERMINALS,
    defaults: {
      ...DEFAULT_BRAND_SETTINGS,
      resolvedLoginHeroImageUrl: DEFAULT_LOGIN_HERO_IMAGE,
    },
  };
};

/**
 * GET /api/brand/config
 * Unified public endpoint consumed by Admin, Customer, Seller & Login Gateway (AuthPage).
 */
const getBrandConfig = async (_req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        fallback: true,
        config: {
          ...DEFAULT_BRAND_SETTINGS,
          resolvedLoginHeroImageUrl: DEFAULT_LOGIN_HERO_IMAGE,
          resolvedLoginLogoUrl: '',
          resolvedMobileLogoUrl: '',
        },
        featuredProduct: null,
        availableProductImages: [],
        connectedTerminals: CONNECTED_TERMINALS,
        defaults: {
          ...DEFAULT_BRAND_SETTINGS,
          resolvedLoginHeroImageUrl: DEFAULT_LOGIN_HERO_IMAGE,
        },
      });
    }
    const doc = await getOrCreateBrandConfig();
    const payload = await formatBrandPayload(doc);
    return res.json({
      success: true,
      ...payload,
    });
  } catch (error) {
    console.warn('[BrandConfig] Falling back to defaults:', error.message);
    return res.json({
      success: true,
      fallback: true,
      config: {
        ...DEFAULT_BRAND_SETTINGS,
        resolvedLoginHeroImageUrl: DEFAULT_LOGIN_HERO_IMAGE,
        resolvedLoginLogoUrl: '',
        resolvedMobileLogoUrl: '',
      },
      featuredProduct: null,
      availableProductImages: [],
      connectedTerminals: CONNECTED_TERMINALS,
      defaults: {
        ...DEFAULT_BRAND_SETTINGS,
        resolvedLoginHeroImageUrl: DEFAULT_LOGIN_HERO_IMAGE,
      },
    });
  }
};

/**
 * PUT /api/brand/config
 * Admin endpoint updating unified branding across Admin, Customer, Seller & Login Gateway.
 */
const updateBrandConfig = async (req, res) => {
  try {
    const body = req.body || {};
    const current = await getOrCreateBrandConfig();

    const sanitizeText = (val, fallback, maxLen = 220) => {
      if (typeof val !== 'string') return fallback;
      const trimmed = val.trim();
      return trimmed ? trimmed.slice(0, maxLen) : fallback;
    };

    const sanitizeMedia = (val, fallback) => {
      if (typeof val !== 'string') return fallback;
      return val.trim();
    };

    const nextUpdates = {
      mainBrandName: sanitizeText(body.mainBrandName, current.mainBrandName, 80),
      adminTerminalName: sanitizeText(body.adminTerminalName, current.adminTerminalName, 140),
      customerTerminalName: sanitizeText(
        body.customerTerminalName,
        current.customerTerminalName,
        140
      ),
      sellerTerminalName: sanitizeText(body.sellerTerminalName, current.sellerTerminalName, 140),
      mobileTerminalName: sanitizeText(
        body.mobileTerminalName,
        current.mobileTerminalName || DEFAULT_BRAND_SETTINGS.mobileTerminalName,
        80
      ),
      loginPageBrandName: sanitizeText(
        body.loginPageBrandName,
        current.loginPageBrandName,
        80
      ),
      loginBrowserTabTitle: sanitizeText(
        body.loginBrowserTabTitle,
        current.loginBrowserTabTitle,
        140
      ),
      loginHeroHeadline: sanitizeText(body.loginHeroHeadline, current.loginHeroHeadline, 160),
      loginHeroSubtext: sanitizeText(body.loginHeroSubtext, current.loginHeroSubtext, 280),
      loginHeroImageUrl: sanitizeMedia(body.loginHeroImageUrl, current.loginHeroImageUrl),
      loginLogoUrl: sanitizeMedia(body.loginLogoUrl, current.loginLogoUrl),
      loginCtaColor:
        typeof body.loginCtaColor === 'string' &&
        ['#0F172A', '#FF5A1F'].includes(body.loginCtaColor.trim().toUpperCase())
          ? body.loginCtaColor.trim().toUpperCase()
          : current.loginCtaColor || '#0F172A',
      brandLogoUrl: sanitizeMedia(body.brandLogoUrl, current.brandLogoUrl),
      mobileLogoUrl: sanitizeMedia(body.mobileLogoUrl, current.mobileLogoUrl || ''),
      supportEmail:
        typeof body.supportEmail === 'string' && body.supportEmail.trim()
          ? body.supportEmail.trim().toLowerCase()
          : current.supportEmail,
      currencySymbol:
        typeof body.currencySymbol === 'string' && body.currencySymbol.trim()
          ? body.currencySymbol.trim().toUpperCase().slice(0, 8)
          : current.currencySymbol,
      salesTaxRate:
        body.salesTaxRate !== undefined && Number.isFinite(Number(body.salesTaxRate))
          ? Math.min(50, Math.max(0, Number(body.salesTaxRate)))
          : current.salesTaxRate,
      maintenanceMode:
        typeof body.maintenanceMode === 'boolean'
          ? body.maintenanceMode
          : Boolean(current.maintenanceMode),
      updatedBy: req.user?._id || null,
    };

    const updatedDoc = await BrandSettings.findOneAndUpdate(
      { singletonKey: 'GLOBAL_BRAND_SETTINGS' },
      { $set: nextUpdates },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    // Keep PlatformSettings & LoginPageConfig synchronized seamlessly
    await Promise.all([
      PlatformSettings.findOneAndUpdate(
        { singletonKey: 'GLOBAL_SETTINGS' },
        {
          $set: {
            platformName: updatedDoc.mainBrandName,
            brandLogoUrl: updatedDoc.brandLogoUrl,
            browserTabTitle: updatedDoc.adminTerminalName,
            supportEmail: updatedDoc.supportEmail,
            currency: updatedDoc.currencySymbol,
            maintenanceMode: updatedDoc.maintenanceMode,
            storefrontStatus: updatedDoc.maintenanceMode ? 'Maintenance' : 'Live',
          },
          $setOnInsert: { singletonKey: 'GLOBAL_SETTINGS' },
        },
        { upsert: true }
      ).catch(() => {}),
      LoginPageConfig.findOneAndUpdate(
        { singletonKey: 'LOGIN_PAGE_CONFIG' },
        {
          $set: {
            brandName:
              updatedDoc.loginPageBrandName || updatedDoc.mainBrandName || 'Trusify',
            brandLogoUrl:
              updatedDoc.loginLogoUrl || updatedDoc.brandLogoUrl || '',
            browserTabTitle: updatedDoc.loginBrowserTabTitle,
            heroHeadline: updatedDoc.loginHeroHeadline,
            heroSubtext: updatedDoc.loginHeroSubtext,
            customHeroImageUrl: updatedDoc.loginHeroImageUrl,
            ctaColor: updatedDoc.loginCtaColor || '#0F172A',
          },
          $setOnInsert: { singletonKey: 'LOGIN_PAGE_CONFIG' },
        },
        { upsert: true }
      ).catch(() => {}),
    ]);

    const payload = await formatBrandPayload(updatedDoc);

    return res.json({
      success: true,
      message: 'Website, Brand & Login Gateway settings saved across all terminals.',
      ...payload,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update brand configuration.',
      error: error.message,
    });
  }
};

module.exports = {
  getBrandConfig,
  updateBrandConfig,
};
