const mongoose = require('mongoose');
const LoginPageConfig = require('../models/LoginPageConfig');
const BrandSettings = require('../models/BrandSettings');
const PlatformSettings = require('../models/PlatformSettings');
const Product = require('../models/Product');

const { DEFAULT_LOGIN_CONFIG, DEFAULT_HERO_IMAGE } = LoginPageConfig;

const VALID_AUTH_METHODS = new Set(['email', 'phone']);
const VALID_CTA_COLORS = new Set(['#0F172A', '#FF5A1F']);

const getOrCreateLoginConfig = () =>
  LoginPageConfig.findOneAndUpdate(
    { singletonKey: 'LOGIN_PAGE_CONFIG' },
    {
      $setOnInsert: {
        singletonKey: 'LOGIN_PAGE_CONFIG',
        ...DEFAULT_LOGIN_CONFIG,
      },
    },
    { new: true, upsert: true, runValidators: true }
  ).lean();

const resolveFeaturedProduct = async (featuredProductId) => {
  if (featuredProductId && mongoose.Types.ObjectId.isValid(featuredProductId)) {
    const selected = await Product.findById(featuredProductId)
      .select('title price originalPrice discountPercent rating reviewCount imageUrl sellerName category')
      .lean();
    if (selected) return selected;
  }

  return Product.findOne({ isActive: { $ne: false } })
    .sort({ isFlashSale: -1, rating: -1, soldCount: -1, createdAt: -1 })
    .select('title price originalPrice discountPercent rating reviewCount imageUrl sellerName category')
    .lean();
};

const resolveShowcaseProducts = async (featuredProductId) => {
  const rawProducts = await Product.find({
    isActive: { $ne: false },
    sellerId: { $exists: true, $ne: null },
  })
    .populate('sellerId', 'storeName name storeStatus')
    .sort({ isFlashSale: -1, createdAt: -1, soldCount: -1 })
    .select(
      'title price originalPrice discountPercent rating reviewCount imageUrl sellerName category sellerId'
    )
    .lean();

  const visible = rawProducts
    .filter(
      (p) =>
        p &&
        p.sellerId &&
        p.sellerId.storeStatus !== 'Suspended' &&
        String(p.imageUrl || '').trim()
    )
    .map((p) => ({
      _id: p._id,
      title: p.title,
      price: p.price,
      originalPrice: p.originalPrice,
      discountPercent: p.discountPercent,
      rating: p.rating,
      reviewCount: p.reviewCount,
      imageUrl: String(p.imageUrl || '').trim(),
      category: p.category || '',
      sellerName:
        p.sellerId?.storeName || p.sellerId?.name || p.sellerName || 'Verified Seller',
    }));

  if (featuredProductId && mongoose.Types.ObjectId.isValid(featuredProductId)) {
    const idx = visible.findIndex(
      (item) => String(item._id) === String(featuredProductId)
    );
    if (idx > 0) {
      const [featured] = visible.splice(idx, 1);
      visible.unshift(featured);
    }
  }

  return visible;
};

const formatConfigResponse = async (configDoc) => {
  const [featuredProduct, showcaseProducts, brandDoc, platformDoc] = await Promise.all([
    resolveFeaturedProduct(configDoc.featuredProductId),
    resolveShowcaseProducts(configDoc.featuredProductId),
    BrandSettings.findOne({ singletonKey: 'GLOBAL_BRAND_SETTINGS' }).lean().catch(() => null),
    PlatformSettings.findOne({ singletonKey: 'GLOBAL_SETTINGS' }).lean().catch(() => null),
  ]);

  const brandUpdatedAt = brandDoc?.updatedAt ? new Date(brandDoc.updatedAt).getTime() : 0;
  const loginUpdatedAt = configDoc?.updatedAt ? new Date(configDoc.updatedAt).getTime() : 0;
  const preferBrand = Boolean(brandDoc && brandUpdatedAt > loginUpdatedAt);

  const pickField = (loginVal, brandVal, defaultVal) => {
    const cleanLogin = String(loginVal || '').trim();
    const cleanBrand = String(brandVal || '').trim();
    if (preferBrand && cleanBrand) return cleanBrand;
    if (cleanLogin && cleanLogin !== defaultVal) return cleanLogin;
    if (cleanBrand) return cleanBrand;
    return cleanLogin || defaultVal;
  };

  const resolvedBrandName = pickField(
    configDoc.brandName,
    brandDoc?.loginPageBrandName || brandDoc?.mainBrandName || platformDoc?.platformName,
    DEFAULT_LOGIN_CONFIG.brandName
  );

  const resolvedBrowserTabTitle = pickField(
    configDoc.browserTabTitle,
    brandDoc?.loginBrowserTabTitle,
    DEFAULT_LOGIN_CONFIG.browserTabTitle
  );

  const resolvedHeroHeadline = pickField(
    configDoc.heroHeadline,
    brandDoc?.loginHeroHeadline,
    DEFAULT_LOGIN_CONFIG.heroHeadline
  );

  const resolvedHeroSubtext = pickField(
    configDoc.heroSubtext,
    brandDoc?.loginHeroSubtext,
    DEFAULT_LOGIN_CONFIG.heroSubtext
  );

  const resolvedBrandLogoUrl =
    (preferBrand
      ? String(brandDoc?.loginLogoUrl || brandDoc?.brandLogoUrl || '').trim()
      : '') ||
    String(configDoc.brandLogoUrl || '').trim() ||
    String(brandDoc?.loginLogoUrl || '').trim() ||
    String(brandDoc?.brandLogoUrl || '').trim() ||
    String(platformDoc?.brandLogoUrl || '').trim() ||
    '';

  const customImage =
    (preferBrand ? String(brandDoc?.loginHeroImageUrl || '').trim() : '') ||
    String(configDoc.customHeroImageUrl || '').trim() ||
    String(brandDoc?.loginHeroImageUrl || '').trim();

  const resolvedHeroImageUrl =
    customImage || featuredProduct?.imageUrl || DEFAULT_HERO_IMAGE;

  const resolvedCtaColor =
    (preferBrand && brandDoc?.loginCtaColor) ||
    configDoc.ctaColor ||
    brandDoc?.loginCtaColor ||
    DEFAULT_LOGIN_CONFIG.ctaColor;

  return {
    config: {
      ...DEFAULT_LOGIN_CONFIG,
      ...configDoc,
      brandName: resolvedBrandName,
      brandLogoUrl: resolvedBrandLogoUrl,
      browserTabTitle: resolvedBrowserTabTitle,
      heroHeadline: resolvedHeroHeadline,
      heroSubtext: resolvedHeroSubtext,
      customHeroImageUrl: customImage,
      ctaColor: resolvedCtaColor,
      resolvedHeroImageUrl,
    },
    featuredProduct: featuredProduct || showcaseProducts[0] || null,
    showcaseProducts,
    defaults: {
      ...DEFAULT_LOGIN_CONFIG,
      resolvedHeroImageUrl: DEFAULT_HERO_IMAGE,
    },
  };
};

/**
 * GET /api/login-config
 * Public endpoint returning Admin-configured Login Page metadata + featured MongoDB product.
 */
const getLoginConfig = async (_req, res) => {
  try {
    const configDoc = await getOrCreateLoginConfig();
    const payload = await formatConfigResponse(configDoc);
    return res.json({
      success: true,
      ...payload,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load Login Page configuration.',
      error: error.message,
    });
  }
};

/**
 * PUT /api/admin/login-config
 * Admin endpoint to persist Login Page settings in MongoDB.
 */
const updateLoginConfig = async (req, res) => {
  try {
    const body = req.body || {};
    const current = await getOrCreateLoginConfig();

    const sanitizeText = (val, fallback, maxLen = 220) => {
      if (typeof val !== 'string') return fallback;
      const trimmed = val.trim();
      return trimmed ? trimmed.slice(0, maxLen) : fallback;
    };

    let nextFeaturedId = current.featuredProductId || null;
    if (body.featuredProductId === null || body.featuredProductId === '') {
      nextFeaturedId = null;
    } else if (
      typeof body.featuredProductId === 'string' &&
      mongoose.Types.ObjectId.isValid(body.featuredProductId)
    ) {
      nextFeaturedId = body.featuredProductId;
    }

    const nextCtaColor =
      typeof body.ctaColor === 'string' &&
      VALID_CTA_COLORS.has(body.ctaColor.trim().toUpperCase())
        ? body.ctaColor.trim().toUpperCase()
        : current.ctaColor;

    const nextAuthMethod = VALID_AUTH_METHODS.has(body.defaultAuthMethod)
      ? body.defaultAuthMethod
      : current.defaultAuthMethod;

    const nextCustomImage =
      typeof body.customHeroImageUrl === 'string'
        ? body.customHeroImageUrl.trim()
        : current.customHeroImageUrl;

    const updatedDoc = await LoginPageConfig.findOneAndUpdate(
      { singletonKey: 'LOGIN_PAGE_CONFIG' },
      {
        $set: {
          brandName: sanitizeText(
            body.brandName,
            current.brandName || DEFAULT_LOGIN_CONFIG.brandName,
            80
          ),
          brandLogoUrl:
            typeof body.brandLogoUrl === 'string'
              ? body.brandLogoUrl.trim()
              : current.brandLogoUrl || '',
          browserTabTitle: sanitizeText(
            body.browserTabTitle,
            current.browserTabTitle,
            120
          ),
          welcomeTitle: sanitizeText(
            body.welcomeTitle,
            current.welcomeTitle,
            120
          ),
          welcomeSubtitle: sanitizeText(
            body.welcomeSubtitle,
            current.welcomeSubtitle,
            240
          ),
          heroHeadline: sanitizeText(
            body.heroHeadline,
            current.heroHeadline,
            140
          ),
          heroSubtext: sanitizeText(
            body.heroSubtext,
            current.heroSubtext,
            240
          ),
          customHeroImageUrl: nextCustomImage,
          featuredProductId: nextFeaturedId,
          defaultAuthMethod: nextAuthMethod,
          ctaColor: nextCtaColor,
          updatedBy: req.user?._id || null,
        },
      },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    await BrandSettings.findOneAndUpdate(
      { singletonKey: 'GLOBAL_BRAND_SETTINGS' },
      {
        $set: {
          loginPageBrandName: updatedDoc.brandName,
          loginBrowserTabTitle: updatedDoc.browserTabTitle,
          loginHeroHeadline: updatedDoc.heroHeadline,
          loginHeroSubtext: updatedDoc.heroSubtext,
          loginHeroImageUrl: updatedDoc.customHeroImageUrl,
          loginLogoUrl: updatedDoc.brandLogoUrl,
          loginCtaColor: updatedDoc.ctaColor,
          updatedBy: req.user?._id || null,
        },
        $setOnInsert: { singletonKey: 'GLOBAL_BRAND_SETTINGS' },
      },
      { upsert: true }
    ).catch(() => {});

    const payload = await formatConfigResponse(updatedDoc);
    return res.json({
      success: true,
      message: 'Login Page configuration published.',
      ...payload,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update Login Page configuration.',
      error: error.message,
    });
  }
};

module.exports = {
  getLoginConfig,
  updateLoginConfig,
};
