import React, { useState, useEffect, useCallback } from 'react';
import axiosClient from '../../api/axiosConfig.js';
import { EditorialHeroPanel } from './sections/EditorialHeroPanel/EditorialHeroPanel.jsx';
import { EditorialAuthForm } from './sections/EditorialAuthForm/EditorialAuthForm.jsx';
import './AuthPage.css';

const DEFAULT_FAVICON_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23FF5A1F'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' font-family='Inter,Arial,sans-serif' font-weight='800' font-size='34' fill='%23FFFFFF'%3ET%3C/text%3E%3C/svg%3E";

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
  resolvedHeroImageUrl:
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&auto=format&fit=crop&q=85',
  defaultAuthMethod: 'email',
  ctaColor: '#0F172A',
};

const readCachedLoginConfig = () => {
  try {
    const raw = localStorage.getItem('trusify_login_config');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const applyLoginBrowserIdentity = (tabTitle, logoUrl) => {
  if (typeof document === 'undefined') return;
  document.title = tabTitle || DEFAULT_LOGIN_CONFIG.browserTabTitle;

  const faviconHref = String(logoUrl || '').trim() || DEFAULT_FAVICON_SVG;
  ['icon', 'shortcut icon'].forEach((relName) => {
    let link = document.querySelector(`link[rel='${relName}']`);
    if (!link) {
      link = document.createElement('link');
      link.rel = relName;
      document.head.appendChild(link);
    }
    link.href = faviconHref;
  });
};

export const AuthPage = ({
  initialMode = 'login',
  initialRole = 'customer',
  onBackToStore,
  onAuthSuccess,
}) => {
  const [authMode, setAuthMode] = useState(initialMode);
  const [config, setConfig] = useState(() => ({
    ...DEFAULT_LOGIN_CONFIG,
    ...(readCachedLoginConfig()?.config || {}),
  }));
  const [featuredProduct, setFeaturedProduct] = useState(
    () => readCachedLoginConfig()?.featuredProduct || null
  );
  const [showcaseProducts, setShowcaseProducts] = useState(
    () => readCachedLoginConfig()?.showcaseProducts || []
  );

  useEffect(() => {
    setAuthMode(initialMode);
  }, [initialMode]);

  const loadLoginConfig = useCallback(async () => {
    try {
      const res = await axiosClient.get('/login-config', {
        params: { t: Date.now() },
      });

      if (res.data?.config) {
        const merged = {
          ...DEFAULT_LOGIN_CONFIG,
          ...res.data.config,
        };
        setConfig(merged);
        if (res.data.featuredProduct) {
          setFeaturedProduct(res.data.featuredProduct);
        }
        if (Array.isArray(res.data.showcaseProducts)) {
          setShowcaseProducts(res.data.showcaseProducts);
        }
        try {
          localStorage.setItem(
            'trusify_login_config',
            JSON.stringify({
              config: merged,
              featuredProduct: res.data.featuredProduct || featuredProduct,
              showcaseProducts: Array.isArray(res.data.showcaseProducts)
                ? res.data.showcaseProducts
                : showcaseProducts,
            })
          );
        } catch {
          // Ignore storage errors
        }
      }
    } catch {
      // Keep cached or default editorial config when API is offline
    }
  }, []);

  useEffect(() => {
    loadLoginConfig();

    const handleFocusSync = () => {
      if (document.visibilityState === 'visible') {
        loadLoginConfig();
      }
    };

    window.addEventListener('focus', loadLoginConfig);
    document.addEventListener('visibilitychange', handleFocusSync);
    const pollId = setInterval(loadLoginConfig, 10000);

    return () => {
      window.removeEventListener('focus', loadLoginConfig);
      document.removeEventListener('visibilitychange', handleFocusSync);
      clearInterval(pollId);
    };
  }, [loadLoginConfig]);

  useEffect(() => {
    applyLoginBrowserIdentity(config.browserTabTitle, config.brandLogoUrl);
  }, [config.browserTabTitle, config.brandLogoUrl]);

  return (
    <div className="auth-editorial-shell">
      <EditorialHeroPanel
        heroImageUrl={config.resolvedHeroImageUrl}
        heroHeadline={config.heroHeadline}
        heroSubtext={config.heroSubtext}
        featuredProduct={featuredProduct}
        showcaseProducts={showcaseProducts}
        onBackToStore={onBackToStore}
      />

      <EditorialAuthForm
        authMode={authMode}
        initialRole={initialRole}
        onChangeMode={setAuthMode}
        brandName={config.brandName}
        brandLogoUrl={config.brandLogoUrl}
        welcomeSubtitle={config.welcomeSubtitle}
        defaultAuthMethod={config.defaultAuthMethod}
        ctaColor={config.ctaColor}
        onAuthSuccess={onAuthSuccess}
      />
    </div>
  );
};
