import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  fetchCatalogData,
  fetchReviews,
  fetchOrders,
  fetchOrderByTrackingId,
  createOrder,
  subscribeNewsletter,
  fetchBrandConfig,
  trackVisitorSession,
  fetchMe,
} from './services/api.js';
import { Navbar } from './components/Navbar/Navbar.jsx';
import { Home } from './pages/Home/Home.jsx';
import { AuthPage } from './pages/AuthPage/AuthPage.jsx';
import { AccountPage } from './pages/AccountPage/AccountPage.jsx';
import { ProductDetailPage } from './pages/ProductDetailPage/ProductDetailPage.jsx';
import { TrackingModal } from './components/TrackingModal/TrackingModal.jsx';
import { CartDrawer } from './components/CartDrawer/CartDrawer.jsx';
import { ProductQuickViewModal } from './components/ProductQuickViewModal/ProductQuickViewModal.jsx';
import { PurchaseAuthModal } from './components/PurchaseAuthModal/PurchaseAuthModal.jsx';
import { BuyerHubModal } from './components/BuyerHubModal/BuyerHubModal.jsx';
import { TcsTrackingDrawer } from './components/TcsTrackingDrawer/TcsTrackingDrawer.jsx';
import { Footer } from './components/Footer/Footer.jsx';
import { useScrollRevealObserver } from './hooks/useScrollRevealObserver.js';

const INITIAL_FILTERS = {
  category: '',
  minPrice: '',
  maxPrice: '',
  minRating: 0,
  minSentiment: 0,
  flashOnly: false,
};

const consumeIncomingAuthToken = () => {
  if (typeof window === 'undefined') return false;
  try {
    const hash = window.location.hash || '';
    if (hash.startsWith('#authToken=')) {
      const token = decodeURIComponent(hash.slice('#authToken='.length));
      if (token) {
        localStorage.setItem('trusify_customer_token', token);
        localStorage.setItem('trusify_token', token);
      }
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}`
      );
      return Boolean(token);
    }
  } catch {
    // Ignore storage errors
  }
  return false;
};

const CAME_FROM_LOGIN = consumeIncomingAuthToken();

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem('trusify_customer_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const readStoredToken = () => {
  try {
    return (
      localStorage.getItem('trusify_customer_token') ||
      localStorage.getItem('trusify_token') ||
      ''
    );
  } catch {
    return '';
  }
};

export const App = () => {
  const [products, setProducts] = useState([]);
  const [serverCategories, setServerCategories] = useState([]);
  const [publicReviews, setPublicReviews] = useState([]);
  const [trackingOrders, setTrackingOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [sortBy, setSortBy] = useState('featured');
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [activeTrackingId, setActiveTrackingId] = useState('');
  const [tcsTrackingCn, setTcsTrackingCn] = useState('');
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [isCartBumping, setIsCartBumping] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [activePage, setActivePage] = useState(CAME_FROM_LOGIN ? 'account' : 'home');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [accountTab, setAccountTab] = useState('manage');
  const [authMode, setAuthMode] = useState('login');
  const [currentUser, setCurrentUser] = useState(readStoredUser);
  const [buyerToken, setBuyerToken] = useState(readStoredToken);
  const [isPurchaseAuthOpen, setIsPurchaseAuthOpen] = useState(false);
  const [purchaseAuthTab, setPurchaseAuthTab] = useState('login');
  const [pendingPurchaseAction, setPendingPurchaseAction] = useState(null);
  const [isBuyerHubOpen, setIsBuyerHubOpen] = useState(false);
  const [buyerHubTab, setBuyerHubTab] = useState('orders');
  const [brandConfig, setBrandConfig] = useState(null);
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const toastTimerRef = useRef(null);

  useScrollRevealObserver(`${activePage}-${products.length}-${selectedProduct?.id || ''}`);

  useEffect(() => {
    if (!buyerToken) return;
    let active = true;
    fetchMe()
      .then((res) => {
        if (!active || !res?.user) return;
        setCurrentUser(res.user);
        try {
          localStorage.setItem('trusify_customer_user', JSON.stringify(res.user));
        } catch {
          // Ignore storage quota errors
        }
      })
      .catch(() => {
        // Keep cached user if offline; 401 handled gracefully on actions
      });
    return () => {
      active = false;
    };
  }, [buyerToken]);

  useEffect(() => {
    try {
      let visitorKey = localStorage.getItem('trusify_visitor_key');
      if (!visitorKey) {
        visitorKey = `vis-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
        localStorage.setItem('trusify_visitor_key', visitorKey);
      }
      const signature = `${visitorKey}:${currentUser?._id || 'anon'}`;
      if (window.__trusifyLastTrackedSig === signature) {
        return;
      }
      window.__trusifyLastTrackedSig = signature;
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
      trackVisitorSession({
        visitorKey,
        userId: currentUser?._id || null,
        landingPage: typeof window !== 'undefined' ? window.location.pathname : '/',
        deviceType: isMobile ? 'Mobile' : 'Desktop',
      }).catch(() => {});
    } catch {
      // Ignore visitor tracking failure when offline
    }
  }, [currentUser?._id]);

  useEffect(() => {
    let active = true;

    const syncBrand = async () => {
      try {
        const res = await fetchBrandConfig();
        if (active && res?.config) {
          setBrandConfig(res.config);
        }
      } catch {
        // Keep defaults if offline
      }
    };

    syncBrand();
    const onFocus = () => syncBrand();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncBrand();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    const timer = setInterval(syncBrand, 30000);

    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(timer);
    };
  }, []);

  const hydrateFromBackend = useCallback(async () => {
    const [catalogRes, reviewsRes, ordersRes] = await Promise.allSettled([
      fetchCatalogData(),
      fetchReviews(),
      buyerToken ? fetchOrders() : Promise.resolve([]),
    ]);

    if (catalogRes.status === 'fulfilled' && catalogRes.value) {
      if (Array.isArray(catalogRes.value.products)) {
        const freshProducts = catalogRes.value.products;
        setProducts(freshProducts);
        const byId = new Map(freshProducts.map((p) => [String(p.id || p._id), p]));
        setCart((prevCart) =>
          prevCart.map((item) => {
            const latest = byId.get(String(item.id || item._id));
            if (!latest) return item;
            return {
              ...item,
              title: latest.title,
              price: latest.price,
              originalPrice: latest.originalPrice,
              discount: latest.discount,
              image: latest.image,
              vendorName: latest.vendorName,
            };
          })
        );
      }
      if (Array.isArray(catalogRes.value.categories)) {
        setServerCategories(catalogRes.value.categories);
      }
      setCatalogError('');
    } else if (catalogRes.status === 'rejected') {
      setCatalogError(
        catalogRes.reason?.message || 'Unable to connect to Trusify backend API.'
      );
    }
    setIsCatalogLoading(false);

    if (reviewsRes.status === 'fulfilled' && Array.isArray(reviewsRes.value)) {
      setPublicReviews(reviewsRes.value);
    }

    if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value)) {
      setTrackingOrders(ordersRes.value);
    }
  }, [buyerToken]);

  useEffect(() => {
    hydrateFromBackend();
    const onFocusSync = () => hydrateFromBackend();
    const onVisibleSync = () => {
      if (document.visibilityState === 'visible') hydrateFromBackend();
    };
    window.addEventListener('focus', onFocusSync);
    document.addEventListener('visibilitychange', onVisibleSync);
    const syncTimer = setInterval(hydrateFromBackend, 6000);

    return () => {
      window.removeEventListener('focus', onFocusSync);
      document.removeEventListener('visibilitychange', onVisibleSync);
      clearInterval(syncTimer);
    };
  }, [hydrateFromBackend]);

  const showToast = () => {};

  const scrollToSection = (sectionId) => {
    const performScroll = () => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    if (activePage !== 'home') {
      setActivePage('home');
      setTimeout(performScroll, 60);
      return;
    }
    performScroll();
  };

  const isBuyerAuthenticated = Boolean(buyerToken && currentUser);

  const commitAddToCart = (product, quantity = 1) => {
    const targetId = product.id || product._id;
    setCart((prev) => {
      const existing = prev.find((item) => (item.id || item._id) === targetId);
      if (existing) {
        return prev.map((item) =>
          (item.id || item._id) === targetId
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { ...product, id: targetId, quantity }];
    });

    setIsCartBumping(true);
    setTimeout(() => setIsCartBumping(false), 360);
    showToast(`Added ${quantity} × "${product.title}" to cart`);
  };

  const openPurchaseAuthGate = (actionPayload, preferredTab = 'login') => {
    setPendingPurchaseAction(actionPayload);
    setPurchaseAuthTab(preferredTab);
    setIsPurchaseAuthOpen(true);
  };

  const handleAddToCart = (product, quantity = 1) => {
    if (!isBuyerAuthenticated) {
      openPurchaseAuthGate(
        {
          productId: product.id || product._id,
          product,
          quantity,
          mode: 'add_to_cart',
        },
        'login'
      );
      return;
    }
    commitAddToCart(product, quantity);
  };

  const handleBuyNow = (product, quantity = 1) => {
    if (!isBuyerAuthenticated) {
      openPurchaseAuthGate(
        {
          productId: product.id || product._id,
          product,
          quantity,
          mode: 'buy_now',
        },
        'login'
      );
      return;
    }
    commitAddToCart(product, quantity);
    setQuickViewProduct(null);
    setIsCartOpen(true);
  };

  const handleRequireAuthForCheckout = (cartItems, totalQty) => {
    const firstItem = cartItems[0] || null;
    setIsCartOpen(false);
    openPurchaseAuthGate(
      {
        productId: firstItem ? firstItem.id || firstItem._id : null,
        product: firstItem,
        quantity: totalQty || 1,
        mode: 'checkout',
      },
      'login'
    );
  };

  const handleUpdateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePlaceOrder = async ({ items, paymentMethod, shippingAddress }) => {
    const savedOrder = await createOrder({ items, paymentMethod, shippingAddress });
    setTrackingOrders((prev) => [savedOrder, ...prev]);
    setCart([]);
    setActiveTrackingId(savedOrder.trackingId);
    if (savedOrder.customerEstimatedSavings !== undefined) {
      setCurrentUser((prev) => {
        if (!prev) return prev;
        const nextUser = {
          ...prev,
          estimatedSavings: savedOrder.customerEstimatedSavings,
        };
        try {
          localStorage.setItem('trusify_customer_user', JSON.stringify(nextUser));
        } catch {
          // Ignore storage errors
        }
        return nextUser;
      });
    }
    showToast(`Order ${savedOrder.trackingId} placed on Trusify`);
    return savedOrder;
  };

  const handleLookupOrder = async (trackingId) => {
    try {
      const found = await fetchOrderByTrackingId(trackingId);
      return found;
    } catch {
      return (
        trackingOrders.find(
          (o) => o.trackingId.toUpperCase() === trackingId.toUpperCase()
        ) || null
      );
    }
  };

  const handleSubscribeNewsletter = async (email) => {
    try {
      await subscribeNewsletter(email);
      showToast('Subscribed to verified deal alerts');
    } catch (error) {
      showToast(error.message || 'Unable to subscribe right now.');
    }
  };

  const handleToggleWishlist = (productId) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      const next = exists
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      return next;
    });
  };

  const handleSelectCategory = (categoryName) => {
    setFilters((prev) => ({
      ...prev,
      category: prev.category === categoryName ? '' : categoryName,
    }));
    scrollToSection('catalog-section');
  };

  const handleApplyQuickFilter = (pill) => {
    if (pill.filterType === 'reset') {
      setFilters(INITIAL_FILTERS);
      setSearchQuery('');
      return;
    }

    if (pill.filterType === 'flash') {
      setFilters((prev) => ({
        ...INITIAL_FILTERS,
        flashOnly: !prev.flashOnly,
      }));
    } else if (pill.filterType === 'sentiment') {
      setFilters((prev) => ({
        ...INITIAL_FILTERS,
        minSentiment: prev.minSentiment === pill.value ? 0 : pill.value,
      }));
    } else if (pill.filterType === 'category') {
      setFilters((prev) => ({
        ...INITIAL_FILTERS,
        category: prev.category === pill.value ? '' : pill.value,
      }));
    }
    scrollToSection('catalog-section');
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSearchQuery('');
    setSortBy('featured');
  };

  const catalogCategories = useMemo(() => {
    const countsMap = new Map();
    for (const p of products) {
      const raw = String(p?.category || '').trim().replace(/\s+/g, ' ');
      if (!raw) continue;
      const key = raw.toLowerCase();
      const existing = countsMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        countsMap.set(key, { name: raw, count: 1 });
      }
    }
    const arrangedFromProducts = Array.from(countsMap.values())
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .map((c) => c.name);

    if (serverCategories.length > 0) {
      const seen = new Map();
      for (const cat of [...serverCategories, ...arrangedFromProducts]) {
        const clean = String(cat || '').trim();
        if (!clean) continue;
        const key = clean.toLowerCase();
        if (!seen.has(key)) seen.set(key, clean);
      }
      return Array.from(seen.values());
    }

    return arrangedFromProducts;
  }, [products, serverCategories]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const minPrice = filters.minPrice !== '' ? Number(filters.minPrice) : 0;
    const maxPrice = filters.maxPrice !== '' ? Number(filters.maxPrice) : Infinity;

    const matching = products.filter((product) => {
      const matchesQuery =
        !query ||
        product.title.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.vendorName.toLowerCase().includes(query);

      const matchesCategory =
        !filters.category ||
        product.category.trim().toLowerCase() === filters.category.trim().toLowerCase();

      const matchesPrice =
        product.price >= minPrice && product.price <= maxPrice;

      const matchesRating = product.rating >= filters.minRating;
      const matchesSentiment = product.aiSentiment >= filters.minSentiment;
      const matchesFlash = !filters.flashOnly || product.isFlashSale;

      return (
        matchesQuery &&
        matchesCategory &&
        matchesPrice &&
        matchesRating &&
        matchesSentiment &&
        matchesFlash
      );
    });

    if (sortBy === 'price-asc') {
      return [...matching].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...matching].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'rating') {
      return [...matching].sort((a, b) => b.rating - a.rating);
    }
    if (sortBy === 'sentiment') {
      return [...matching].sort((a, b) => b.aiSentiment - a.aiSentiment);
    }
    return matching;
  }, [products, searchQuery, filters, sortBy]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSavings = useMemo(
    () =>
      Math.round(
        (cart.reduce((sum, item) => {
          const diff = item.originalPrice
            ? Math.max(0, Number(item.originalPrice) - Number(item.price))
            : 0;
          return sum + diff * item.quantity;
        }, 0) +
          Number.EPSILON) *
          100
      ) / 100,
    [cart]
  );

  const totalEstimatedSavings =
    cartSavings + Number(currentUser?.estimatedSavings || 0);

  useEffect(() => {
    if (activePage === 'auth') return;
    const brandName = brandConfig?.mainBrandName || 'Trusify';
    const defaultTitle =
      brandConfig?.customerTerminalName ||
      `${brandName} — Verified Multi-Vendor Shopping`;
    if (cartCount > 0) {
      document.title = `(${cartCount}) ${brandName} — Verified Shopping`;
    } else if (filters.category) {
      document.title = `${filters.category} — ${brandName}`;
    } else {
      document.title = defaultTitle;
    }

    const iconUrl = (brandConfig?.brandLogoUrl || '').trim();
    let link = document.querySelector("link[rel~='icon']");
    if (iconUrl) {
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = iconUrl;
    }
  }, [activePage, cartCount, filters.category, brandConfig]);

  const openBuyerHub = (tab = 'orders') => {
    if (!isBuyerAuthenticated) {
      openPurchaseAuthGate({ mode: 'buyer_hub', tab }, 'login');
      return;
    }
    setBuyerHubTab(tab);
    setIsBuyerHubOpen(true);
  };

  const openTrackingModal = (trackingId = '') => {
    if (trackingId) setActiveTrackingId(trackingId);
    setIsTrackingOpen(true);
  };

  const handleOpenAuth = (mode = 'login') => {
    const isLocalhost =
      typeof window !== 'undefined' &&
      ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
    const envLoginUrl = String(import.meta.env?.VITE_LOGIN_URL || '').trim();
    const isStaleDeletedOrigin =
      !isLocalhost &&
      (/trusify-r9cj\.vercel\.app/i.test(envLoginUrl) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(envLoginUrl));
    const loginOrigin = (
      (!isStaleDeletedOrigin && envLoginUrl) ||
      (isLocalhost ? 'http://localhost:3003' : 'https://trusify-login-chi.vercel.app')
    ).replace(/\/+$/, '');
    const cleanMode = mode === 'signup' ? 'signup' : 'login';
    window.location.href = `${loginOrigin}/?mode=${cleanMode}`;
  };

  const handleOpenProduct = useCallback((product) => {
    if (!product) return;
    setSelectedProduct(product);
    setActivePage('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleProductStatsUpdated = useCallback((updatedProduct) => {
    if (!updatedProduct?.id) return;
    setSelectedProduct((prev) =>
      prev && prev.id === updatedProduct.id ? { ...prev, ...updatedProduct } : prev
    );
    setProducts((prev) =>
      prev.map((item) =>
        item.id === updatedProduct.id ? { ...item, ...updatedProduct } : item
      )
    );
  }, []);

  const handleRequireAuthForReview = useCallback((product) => {
    openPurchaseAuthGate(
      {
        productId: product?.id || product?._id,
        product,
        quantity: 1,
        mode: 'review',
      },
      'login'
    );
  }, []);

  const handleBackToStore = () => {
    setSelectedProduct(null);
    setActivePage('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAccount = (tab = 'manage') => {
    if (!isBuyerAuthenticated) {
      handleOpenAuth('login');
      return;
    }
    setAccountTab(tab);
    setActivePage('account');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUserUpdated = (updatedUser) => {
    if (!updatedUser) return;
    try {
      localStorage.setItem('trusify_customer_user', JSON.stringify(updatedUser));
    } catch {
      // Ignore storage errors
    }
    setCurrentUser(updatedUser);
  };

  const executePendingPurchaseAction = (action) => {
    if (!action) return;
    if (action.mode === 'add_to_cart' && action.product) {
      commitAddToCart(action.product, action.quantity || 1);
    } else if (action.mode === 'buy_now' && action.product) {
      commitAddToCart(action.product, action.quantity || 1);
      setQuickViewProduct(null);
      setIsCartOpen(true);
    } else if (action.mode === 'checkout') {
      setIsCartOpen(true);
    } else if (action.mode === 'buyer_hub') {
      setBuyerHubTab(action.tab || 'orders');
      setIsBuyerHubOpen(true);
    } else if (action.mode === 'review' && action.product) {
      setSelectedProduct(action.product);
      setActivePage('product');
    } else if (action.mode === 'account_login') {
      setAccountTab(action.tab || 'manage');
      setActivePage('account');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const persistAuthSession = ({ token, user }) => {
    try {
      if (token) {
        localStorage.setItem('trusify_customer_token', token);
        localStorage.setItem('trusify_token', token);
        if (user?.role === 'seller') {
          localStorage.setItem('trusify_seller_token', token);
        } else if (user?.role === 'admin') {
          localStorage.setItem('trusify_admin_token', token);
        }
      }
      if (user) {
        localStorage.setItem('trusify_customer_user', JSON.stringify(user));
      }
    } catch {
      // Ignore storage quota errors
    }

    setBuyerToken(token || readStoredToken());
    setCurrentUser(user || null);
  };

  const handleAuthSuccess = ({ token, user, routing }) => {
    persistAuthSession({ token, user });

    const role = String(user?.role || routing?.terminal || 'customer').toLowerCase();
    if (role === 'admin' || role === 'seller') {
      const isLocalhost =
        typeof window !== 'undefined' &&
        ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
      const configuredOrigin =
        role === 'admin'
          ? import.meta.env?.VITE_ADMIN_URL
          : import.meta.env?.VITE_SELLER_URL;
      const fallbackOrigin =
        role === 'admin'
          ? isLocalhost
            ? 'http://localhost:3001'
            : 'https://trusify-admin.vercel.app'
          : isLocalhost
            ? 'http://localhost:3002'
            : 'https://trusify-seller.vercel.app';
      const targetOrigin = (
        configuredOrigin ||
        fallbackOrigin ||
        routing?.origin
      ).replace(/\/+$/, '');
      const vendorId = user?._id || user?.id || '';
      const vendorQuery =
        role === 'seller' && vendorId ? `/?vendorId=${encodeURIComponent(vendorId)}` : '';
      const redirectUrl = token
        ? `${targetOrigin}${vendorQuery}#authToken=${encodeURIComponent(token)}`
        : `${targetOrigin}${vendorQuery}`;
      showToast(`Redirecting to ${role === 'seller' ? 'Seller' : 'Admin'} dashboard...`);
      window.location.href = redirectUrl;
      return;
    }

    if (pendingPurchaseAction) {
      const queued = pendingPurchaseAction;
      setPendingPurchaseAction(null);
      setActivePage('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Signed in as ${user?.name || 'Buyer'}`);
      executePendingPurchaseAction(queued);
      return;
    }

    setAccountTab('manage');
    setActivePage('account');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Signed in as ${user?.name || 'Buyer'}`);
  };

  const handlePurchaseAuthSuccess = ({ token, user }) => {
    persistAuthSession({ token, user });
    setIsPurchaseAuthOpen(false);

    const queued = pendingPurchaseAction;
    setPendingPurchaseAction(null);

    const verifiedLabel = user?.isWhatsAppVerified ? ' (WhatsApp 2FA Verified)' : '';
    showToast(`Welcome, ${user?.name || 'Buyer'}${verifiedLabel}!`);

    if (queued) {
      executePendingPurchaseAction(queued);
    }
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('trusify_customer_token');
      localStorage.removeItem('trusify_token');
      localStorage.removeItem('trusify_seller_token');
      localStorage.removeItem('trusify_admin_token');
      localStorage.removeItem('trusify_customer_user');
      localStorage.removeItem('trusify_user');
    } catch {
      // Ignore storage errors
    }
    setBuyerToken('');
    setCurrentUser(null);
    setPendingPurchaseAction(null);
    setIsBuyerHubOpen(false);
    setIsCartOpen(false);
    setAccountTab('manage');
    setActivePage('home');
    showToast('Signed out of Trusify');
  };

  return (
    <div className="app-shell">

      {activePage === 'auth' ? (
        <AuthPage
          initialMode={authMode}
          onBackToStore={handleBackToStore}
          onAuthSuccess={handleAuthSuccess}
        />
      ) : (
        <>
          <Navbar
            products={products}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            cartCount={cartCount}
            wishlistCount={wishlist.length}
            totalSavings={totalEstimatedSavings}
            isCartBumping={isCartBumping}
            currentUser={currentUser}
            onOpenAuth={handleOpenAuth}
            onOpenAccount={handleOpenAccount}
            onLogout={handleLogout}
            onOpenCart={() => setIsCartOpen(true)}
            onOpenTracking={(trackingId) => openTrackingModal(trackingId)}
            onOpenBuyerHub={openBuyerHub}
            onLogoClick={() => {
              handleResetFilters();
              setActivePage('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSearchSubmit={() => scrollToSection('catalog-section')}
            onNavigateSection={scrollToSection}
          />

          <main className="app-main">
            {activePage === 'account' && isBuyerAuthenticated ? (
              <AccountPage
                activeTab={accountTab}
                onSelectTab={setAccountTab}
                currentUser={currentUser}
                onUserUpdated={handleUserUpdated}
                allProducts={products}
                wishlist={wishlist}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onOpenTracking={(trackingId) => openTrackingModal(trackingId)}
                onOpenTcsTracking={(cn) => setTcsTrackingCn(cn)}
                onFilterByVendor={(vendorName) => {
                  setSearchQuery(vendorName);
                  setFilters(INITIAL_FILTERS);
                  scrollToSection('catalog-section');
                }}
                onBackToStore={handleBackToStore}
                onToast={showToast}
              />
            ) : activePage === 'product' && selectedProduct ? (
              <ProductDetailPage
                product={selectedProduct}
                allProducts={products}
                wishlist={wishlist}
                currentUser={currentUser}
                isBuyerAuthenticated={isBuyerAuthenticated}
                onBackToStore={handleBackToStore}
                onSelectCategory={(categoryName) => {
                  setFilters({ ...INITIAL_FILTERS, category: categoryName });
                  scrollToSection('catalog-section');
                }}
                onFilterByVendor={(vendorName) => {
                  setSearchQuery(vendorName);
                  setFilters(INITIAL_FILTERS);
                  scrollToSection('catalog-section');
                }}
                onOpenProduct={handleOpenProduct}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onRequireAuthForReview={handleRequireAuthForReview}
                onProductStatsUpdated={handleProductStatsUpdated}
              />
            ) : (
              <Home
                allProducts={products}
                filteredProducts={filteredProducts}
                categories={catalogCategories}
                reviews={publicReviews}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                filters={filters}
                setFilters={setFilters}
                sortBy={sortBy}
                setSortBy={setSortBy}
                onResetFilters={handleResetFilters}
                onSelectCategory={handleSelectCategory}
                onApplyQuickFilter={handleApplyQuickFilter}
                wishlist={wishlist}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onOpenProduct={handleOpenProduct}
                onQuickView={handleOpenProduct}
                onOpenTracking={() => openTrackingModal()}
                isCatalogLoading={isCatalogLoading}
                catalogError={catalogError}
                onRetryCatalog={hydrateFromBackend}
              />
            )}
          </main>

          <Footer
            onOpenTracking={() => openTrackingModal()}
            onSelectCategory={handleSelectCategory}
            onSubscribe={handleSubscribeNewsletter}
          />
        </>
      )}

      <ProductQuickViewModal
        product={quickViewProduct}
        isWishlisted={quickViewProduct ? wishlist.includes(quickViewProduct.id) : false}
        onClose={() => setQuickViewProduct(null)}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />

      <TrackingModal
        isOpen={isTrackingOpen}
        onClose={() => setIsTrackingOpen(false)}
        orders={trackingOrders}
        initialTrackingId={activeTrackingId}
        onLookupOrder={handleLookupOrder}
        onOpenTcsTracking={(cn) => setTcsTrackingCn(cn)}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        currentUser={currentUser}
        isBuyerAuthenticated={isBuyerAuthenticated}
        onRequireAuthForCheckout={handleRequireAuthForCheckout}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onPlaceOrder={handlePlaceOrder}
        onOpenTracking={(id) => openTrackingModal(id)}
      />

      <PurchaseAuthModal
        isOpen={isPurchaseAuthOpen}
        initialTab={purchaseAuthTab}
        pendingAction={pendingPurchaseAction}
        onClose={() => {
          setIsPurchaseAuthOpen(false);
          setPendingPurchaseAction(null);
        }}
        onAuthSuccess={handlePurchaseAuthSuccess}
      />

      <BuyerHubModal
        isOpen={isBuyerHubOpen}
        initialTab={buyerHubTab}
        onClose={() => setIsBuyerHubOpen(false)}
        allProducts={products}
        onAddToCart={handleAddToCart}
        onOpenTcsTracking={(cn) => setTcsTrackingCn(cn)}
        onToast={showToast}
      />

      <TcsTrackingDrawer
        isOpen={Boolean(tcsTrackingCn)}
        consignmentNo={tcsTrackingCn}
        onClose={() => setTcsTrackingCn('')}
      />
    </div>
  );
};

export default App;
