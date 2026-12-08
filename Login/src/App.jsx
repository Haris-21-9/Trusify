import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { AuthPage } from './pages/AuthPage/AuthPage.jsx';
import {
  fetchBackendHealth,
  fetchBrandConfig,
} from './api/axiosConfig.js';

const isLocalhostHost =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);

const isValidHttpOrigin = (val) => {
  const s = String(val || '').trim();
  if (!s || /[<>]|%3C|%3E/i.test(s)) return false;
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const resolveTerminalUrl = (envVal, localUrl, vercelUrl) => {
  const clean = String(envVal || '').trim().replace(/\/+$/, '');
  if (
    isValidHttpOrigin(clean) &&
    (isLocalhostHost || !/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(clean))
  ) {
    return clean;
  }
  return isLocalhostHost ? localUrl : vercelUrl;
};

const TERMINAL_ORIGINS = {
  customer: resolveTerminalUrl(
    import.meta.env?.VITE_CUSTOMER_URL,
    'http://localhost:3000',
    'https://trusify-customer.vercel.app'
  ),
  admin: resolveTerminalUrl(
    import.meta.env?.VITE_ADMIN_URL,
    'http://localhost:3001',
    'https://trusify-admin.vercel.app'
  ),
  seller: resolveTerminalUrl(
    import.meta.env?.VITE_SELLER_URL,
    'http://localhost:3002',
    'https://trusify-seller.vercel.app'
  ),
};

export const App = () => {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('trusify_auth_theme') || 'light';
    } catch {
      return 'light';
    }
  });
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef(null);

  const initialMode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('mode') === 'signup'
      ? 'signup'
      : 'login';

  useEffect(() => {
    try {
      localStorage.setItem('trusify_auth_theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    let active = true;

    const syncTabBrand = async () => {
      try {
        await fetchBackendHealth().catch(() => null);
        const res = await fetchBrandConfig();
        if (!active || !res?.config) return;
        const cfg = res.config;
        const brandName = cfg.loginPageBrandName || cfg.mainBrandName || 'Trusify';
        document.title =
          cfg.loginBrowserTabTitle || `${brandName} — Sign In & Create Account`;

        const faviconUrl = (cfg.loginLogoUrl || cfg.brandLogoUrl || '').trim();
        if (faviconUrl) {
          ['icon', 'shortcut icon'].forEach((relName) => {
            let link = document.querySelector(`link[rel='${relName}']`);
            if (!link) {
              link = document.createElement('link');
              link.rel = relName;
              document.head.appendChild(link);
            }
            link.href = faviconUrl;
          });
        }
      } catch {
        // Ignore offline errors
      }
    };

    syncTabBrand();
    return () => {
      active = false;
    };
  }, []);

  const showToast = (message) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 2800);
  };

  const persistTokens = (token, user) => {
    try {
      if (token) {
        localStorage.setItem('trusify_token', token);
        if (user?.role === 'admin') {
          localStorage.setItem('trusify_admin_token', token);
        } else if (user?.role === 'seller') {
          localStorage.setItem('trusify_seller_token', token);
          const vendorId = user?._id || user?.id;
          if (vendorId) {
            localStorage.setItem('trusify_seller_vendor_id', String(vendorId));
          }
          localStorage.setItem('trusify_launched_by_admin', 'false');
        } else {
          localStorage.setItem('trusify_customer_token', token);
        }
      }
      if (user) {
        localStorage.setItem('trusify_user', JSON.stringify(user));
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  const getTargetTerminalUrl = (role, routing) => {
    const normalizedRole = String(role || routing?.terminal || 'customer').toLowerCase();
    const envOrigin =
      normalizedRole === 'admin'
        ? import.meta.env?.VITE_ADMIN_URL
        : normalizedRole === 'seller'
          ? import.meta.env?.VITE_SELLER_URL
          : import.meta.env?.VITE_CUSTOMER_URL;

    if (
      isValidHttpOrigin(envOrigin) &&
      (isLocalhostHost || !/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(envOrigin))
    ) {
      return String(envOrigin).trim().replace(/\/+$/, '');
    }
    if (isValidHttpOrigin(routing?.origin)) {
      return String(routing.origin).trim().replace(/\/+$/, '');
    }
    return TERMINAL_ORIGINS[normalizedRole] || TERMINAL_ORIGINS.customer;
  };

  const handleAuthSuccess = ({ token, user, routing }) => {
    persistTokens(token, user);

    const role = String(user?.role || routing?.terminal || 'customer').toLowerCase();
    const targetOrigin = getTargetTerminalUrl(role, routing).replace(/\/+$/, '');
    const vendorId = user?._id || user?.id || '';
    const vendorQuery =
      role === 'seller' && vendorId ? `/?vendorId=${encodeURIComponent(vendorId)}` : '';
    const redirectUrl = token
      ? `${targetOrigin}${vendorQuery}#authToken=${encodeURIComponent(token)}`
      : `${targetOrigin}${vendorQuery}`;

    showToast(`Redirecting to ${role} dashboard...`);
    window.location.href = redirectUrl;
  };

  const handleBackToStore = () => {
    window.location.href = TERMINAL_ORIGINS.customer;
  };

  return (
    <div className="login-app-shell">
      {toastMessage && (
        <div className="login-toast" role="status" aria-live="polite">
          <CheckCircle2 size={18} className="login-toast__icon" />
          <span>{toastMessage}</span>
          <button
            type="button"
            className="login-toast__close"
            onClick={() => setToastMessage('')}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <AuthPage
        initialMode={initialMode}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
        }
        onBackToStore={handleBackToStore}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
};

export default App;
