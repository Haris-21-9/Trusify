import React, { useState, useEffect, useMemo } from 'react';
import {
  Monitor,
  Save,
  RotateCcw,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import axiosClient from '../../api/axiosConfig';
import LoginConfigForm from './sections/LoginConfigForm/LoginConfigForm';
import LiveLoginTabPreview from './sections/LiveLoginTabPreview/LiveLoginTabPreview';
import './LoginSettingsPage.css';

const DEFAULT_HERO_IMAGE =
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&auto=format&fit=crop&q=85';

const DEFAULT_CONFIG = {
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

export default function LoginSettingsPage({ onShowToast }) {
  const [draft, setDraft] = useState(DEFAULT_CONFIG);
  const [savedSnapshot, setSavedSnapshot] = useState(DEFAULT_CONFIG);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    const loadStudioData = async () => {
      setLoading(true);
      const [configRes, productsRes] = await Promise.allSettled([
        axiosClient.get('/login-config'),
        axiosClient.get('/customer/products'),
      ]);

      if (!active) return;

      if (configRes.status === 'fulfilled' && configRes.value?.data?.config) {
        const loadedConfig = {
          ...DEFAULT_CONFIG,
          ...configRes.value.data.config,
          featuredProductId:
            configRes.value.data.config.featuredProductId || null,
        };
        setDraft(loadedConfig);
        setSavedSnapshot(loadedConfig);
      } else {
        try {
          const cached = localStorage.getItem('trusify_login_config');
          if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed?.config) {
              const merged = { ...DEFAULT_CONFIG, ...parsed.config };
              setDraft(merged);
              setSavedSnapshot(merged);
            }
          }
        } catch {
          // Keep defaults
        }
      }

      if (productsRes.status === 'fulfilled') {
        const list = Array.isArray(productsRes.value?.data)
          ? productsRes.value.data
          : productsRes.value?.data?.products || [];
        if (list.length > 0) {
          setProducts(list);
        }
      }

      setLoading(false);
    };

    loadStudioData();
    return () => {
      active = false;
    };
  }, []);

  const handleFieldChange = (field, value) => {
    setDraft((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const selectedProduct = useMemo(() => {
    if (draft.featuredProductId) {
      const matched = products.find(
        (p) => String(p._id) === String(draft.featuredProductId)
      );
      if (matched) return matched;
    }
    return products[0] || null;
  }, [products, draft.featuredProductId]);

  const resolvedHeroImage =
    String(draft.customHeroImageUrl || '').trim() ||
    selectedProduct?.imageUrl ||
    DEFAULT_HERO_IMAGE;

  const isDirty = JSON.stringify(draft) !== JSON.stringify(savedSnapshot);

  const handleResetDefaults = () => {
    setDraft(DEFAULT_CONFIG);
    if (onShowToast) {
      onShowToast('Reset form to Trusify Editorial defaults. Click Save to publish.', 'warning');
    }
  };

  const handleSavePublish = async (event) => {
    event.preventDefault();
    setSaving(true);

    const payload = {
      browserTabTitle: draft.browserTabTitle,
      welcomeTitle: draft.welcomeTitle,
      welcomeSubtitle: draft.welcomeSubtitle,
      heroHeadline: draft.heroHeadline,
      heroSubtext: draft.heroSubtext,
      customHeroImageUrl: draft.customHeroImageUrl,
      featuredProductId: draft.featuredProductId || null,
      defaultAuthMethod: draft.defaultAuthMethod,
      ctaColor: draft.ctaColor,
    };

    try {
      const res = await axiosClient.put('/admin/login-config', payload);
      const publishedConfig = {
        ...DEFAULT_CONFIG,
        ...(res.data?.config || payload),
      };
      const publishedProduct = res.data?.featuredProduct || selectedProduct;

      setDraft(publishedConfig);
      setSavedSnapshot(publishedConfig);

      try {
        localStorage.setItem(
          'trusify_login_config',
          JSON.stringify({
            config: {
              ...publishedConfig,
              resolvedHeroImageUrl:
                publishedConfig.resolvedHeroImageUrl || resolvedHeroImage,
            },
            featuredProduct: publishedProduct,
          })
        );
      } catch {
        // Ignore storage errors
      }

      if (onShowToast) {
        onShowToast('Login Page settings saved and published to MongoDB!', 'success');
      }
    } catch (error) {
      const status = error.response?.status;
      if (status === 401 || status === 403) {
        if (onShowToast) {
          onShowToast(
            error.response?.data?.message ||
              'Admin authentication required to publish changes.',
            'danger'
          );
        }
      } else {
        // Cache locally when backend is unreachable
        try {
          localStorage.setItem(
            'trusify_login_config',
            JSON.stringify({
              config: { ...payload, resolvedHeroImageUrl: resolvedHeroImage },
              featuredProduct: selectedProduct,
            })
          );
        } catch {
          // Ignore storage errors
        }
        setSavedSnapshot(payload);
        if (onShowToast) {
          onShowToast(
            'Saved Login Page preview locally (backend unavailable).',
            'warning'
          );
        }
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="login-settings-page" onSubmit={handleSavePublish}>
      <header className="login-settings-banner">
        <div className="login-settings-banner__copy">
          <nav className="login-settings-breadcrumb" aria-label="Breadcrumb">
            <span>System</span>
            <ChevronRight size={13} />
            <span>Settings</span>
            <ChevronRight size={13} />
            <strong>Login Page</strong>
          </nav>

          <div className="login-settings-title-row">
            <Monitor size={20} className="login-settings-icon" />
            <h2>Login Page Settings Studio</h2>
            <span className="login-settings-pill">
              <CheckCircle2 size={12} />
              <span>Gateway</span>
            </span>
          </div>
          <p>
            Customize the editorial 50/50 Login Page hero product, browser tab
            title, welcome copy, and primary CTA styling.
          </p>
        </div>

        <div className="login-settings-actions">
          <button
            type="button"
            className="login-settings-btn login-settings-btn--ghost"
            onClick={handleResetDefaults}
            disabled={saving}
          >
            <RotateCcw size={14} />
            <span>Reset Defaults</span>
          </button>

          <button
            type="submit"
            className="login-settings-btn login-settings-btn--primary"
            disabled={loading || saving}
          >
            <Save size={15} />
            <span>
              {saving ? 'Publishing...' : 'Save & Publish to Login Page'}
            </span>
          </button>
        </div>
      </header>

      <div className="login-settings-grid">
        <LoginConfigForm
          draft={draft}
          products={products}
          productsLoading={loading}
          onChangeField={handleFieldChange}
          onUploadError={onShowToast}
        />

        <LiveLoginTabPreview
          draft={draft}
          resolvedHeroImage={resolvedHeroImage}
          featuredProduct={selectedProduct}
        />
      </div>

      <footer className="login-settings-footer">
        <span className="login-settings-footer__status">
          {isDirty
            ? 'Unsaved edits ready — publish to update the live Login Page.'
            : 'All Login Page gateway settings synchronized.'}
        </span>
      </footer>
    </form>
  );
}
