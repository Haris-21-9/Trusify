import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Search,
  Plus,
  Package,
  Edit3,
  Check,
  X,
  ImageOff,
  ToggleLeft,
  ToggleRight,
  Star,
  Sparkles,
  ImagePlus,
  Camera,
  Trash2,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import './ManageProducts.css';

const DEFAULT_STOREFRONT_CATEGORIES = [
  'Leather Goods',
  'Electronics',
  'Apparel',
  'Electronic Devices',
  'Electronic Accessories',
  'Home & Lifestyle',
  "Men's Fashion",
  "Women's Fashion",
  'Watches & Jewellery',
  'Sports & Outdoor',
  'Health & Beauty',
];

const CATEGORY_FALLBACK_IMAGES = {
  'Leather Goods':
    'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=640&q=80',
  Electronics:
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=640&q=80',
  Apparel:
    'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=640&q=80',
};

const buildAiProductImageUrl = (title, category, seed = 1) => {
  const subject = [title, category].filter(Boolean).join(' ').trim() || category || 'ecommerce product';
  const prompt = `commercial studio product photography of ${subject}, centered on clean soft light background, sharp focus, ultra high detail`;
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=640&height=640&seed=${seed}&nologo=true`;
};

const compressProductImageFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      if (file.type === 'image/svg+xml' && result.length < 90000) {
        resolve(result);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });

export default function ManageProducts({
  products,
  searchQuery: externalSearch = '',
  isAddDrawerOpen,
  onOpenAddDrawer,
  onCloseAddDrawer,
  onAddProduct,
  onUpdateProduct,
  onToggleProductActive,
  onRestockProduct,
  onDeleteProduct,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [brokenImages, setBrokenImages] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [editPrice, setEditPrice] = useState('');
  const [editDiscount, setEditDiscount] = useState('');
  const [editStock, setEditStock] = useState('');
  const [productToDelete, setProductToDelete] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(false);

  // Centered Add Product modal + multi-image capture state
  const [newProduct, setNewProduct] = useState({
    name: '',
    sku: '',
    category: 'Leather Goods',
    customCategory: '',
    price: '',
    discountPercent: '0',
    stock: '25',
    imageUrl: '',
    images: [''],
    isFlashSale: false,
  });
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [imageSourceMode, setImageSourceMode] = useState('auto'); // 'auto' | 'ai' | 'device' | 'camera' | 'url'

  const arrangedFilterCategories = useMemo(() => {
    const counts = new Map();
    for (const item of products) {
      const cat = String(item?.category || '').trim();
      if (!cat) continue;
      const key = cat.toLowerCase();
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { name: cat, count: 1 });
      }
    }
    const sorted = Array.from(counts.values())
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .map((entry) => entry.name);

    return ['All', ...sorted];
  }, [products]);

  const modalCategoryOptions = useMemo(() => {
    const seen = new Map();
    for (const cat of [...DEFAULT_STOREFRONT_CATEGORIES, ...arrangedFilterCategories.slice(1)]) {
      const clean = String(cat || '').trim();
      if (!clean) continue;
      if (!seen.has(clean.toLowerCase())) {
        seen.set(clean.toLowerCase(), clean);
      }
    }
    return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
  }, [arrangedFilterCategories]);
  const [aiSeed, setAiSeed] = useState(1);
  const [isAiImageLoading, setIsAiImageLoading] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [formError, setFormError] = useState('');

  const deviceFileInputRef = useRef(null);
  const fallbackCameraInputRef = useRef(null);
  const videoRef = useRef(null);
  const cameraStreamRef = useRef(null);

  const stopCameraStream = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (!isAddDrawerOpen) {
      stopCameraStream();
    }
  }, [isAddDrawerOpen, stopCameraStream]);

  // Attach active MediaStream once video element renders
  useEffect(() => {
    if (isCameraOpen && videoRef.current && cameraStreamRef.current) {
      videoRef.current.srcObject = cameraStreamRef.current;
      videoRef.current.play?.().catch(() => {});
    }
  }, [isCameraOpen]);

  const activeImageUrl = newProduct.images[activeImageIdx] || '';

  const setActiveSlotImage = useCallback(
    (url, targetIdx = activeImageIdx) => {
      setNewProduct((prev) => {
        const nextImages = [...(prev.images && prev.images.length > 0 ? prev.images : [''])];
        while (nextImages.length <= targetIdx) nextImages.push('');
        nextImages[targetIdx] = url;
        return {
          ...prev,
          images: nextImages,
          imageUrl: nextImages.find((u) => String(u || '').trim()) || '',
        };
      });
    },
    [activeImageIdx]
  );

  // Live AI internet image auto-preview when seller types product title (if slot 0 not manually overridden)
  useEffect(() => {
    if (!isAddDrawerOpen || imageSourceMode !== 'auto' || activeImageIdx !== 0) return undefined;
    const trimmedTitle = newProduct.name.trim();
    if (trimmedTitle.length < 3) return undefined;

    const timer = setTimeout(() => {
      const generatedUrl = buildAiProductImageUrl(trimmedTitle, newProduct.category, aiSeed);
      setPreviewError(false);
      setIsAiImageLoading(true);
      setNewProduct((prev) => {
        if (prev.name.trim() !== trimmedTitle) return prev;
        const nextImages = [...(prev.images && prev.images.length > 0 ? prev.images : [''])];
        nextImages[0] = generatedUrl;
        return {
          ...prev,
          images: nextImages,
          imageUrl: generatedUrl,
        };
      });
    }, 700);

    return () => clearTimeout(timer);
  }, [isAddDrawerOpen, imageSourceMode, activeImageIdx, newProduct.name, newProduct.category, aiSeed]);

  const handleCloseModal = () => {
    stopCameraStream();
    setCameraError('');
    setFormError('');
    onCloseAddDrawer();
  };

  const handleAddImageSlot = () => {
    stopCameraStream();
    setCameraError('');
    setPreviewError(false);
    setIsAiImageLoading(false);
    setImageSourceMode('url');
    setNewProduct((prev) => {
      const current = prev.images && prev.images.length > 0 ? [...prev.images] : [''];
      // If active slot is already empty, keep focus there instead of piling empty slots
      if (!String(current[activeImageIdx] || '').trim()) {
        return prev;
      }
      if (current.length >= 10) return prev;
      const nextImages = [...current, ''];
      setActiveImageIdx(nextImages.length - 1);
      return { ...prev, images: nextImages };
    });
  };

  const handleRemoveImageSlot = (idx) => {
    stopCameraStream();
    setPreviewError(false);
    setIsAiImageLoading(false);
    setNewProduct((prev) => {
      const current = prev.images && prev.images.length > 0 ? [...prev.images] : [''];
      if (current.length <= 1) {
        setActiveImageIdx(0);
        setImageSourceMode('url');
        return { ...prev, images: [''], imageUrl: '' };
      }
      const nextImages = current.filter((_, i) => i !== idx);
      const nextActive = Math.min(activeImageIdx, nextImages.length - 1);
      setActiveImageIdx(nextActive);
      return {
        ...prev,
        images: nextImages,
        imageUrl: nextImages.find((u) => String(u || '').trim()) || '',
      };
    });
  };

  const handleGenerateAiImage = () => {
    stopCameraStream();
    setCameraError('');
    const nextSeed = aiSeed + 1;
    setAiSeed(nextSeed);
    setImageSourceMode('ai');
    setPreviewError(false);
    setIsAiImageLoading(true);
    const url = buildAiProductImageUrl(newProduct.name.trim(), newProduct.category, nextSeed);
    setActiveSlotImage(url, activeImageIdx);
  };

  const handleOpenDevicePicker = () => {
    stopCameraStream();
    setCameraError('');
    deviceFileInputRef.current?.click();
  };

  const handleDeviceImageSelect = async (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;
    setPreviewError(false);
    setIsAiImageLoading(false);
    try {
      const compressedList = await Promise.all(files.map((f) => compressProductImageFile(f)));
      setImageSourceMode('device');
      setNewProduct((prev) => {
        const current = prev.images && prev.images.length > 0 ? [...prev.images] : [''];
        let insertIdx = activeImageIdx;
        if (String(current[insertIdx] || '').trim() && compressedList.length > 1) {
          // If first selected file replaces active or appends
          current[insertIdx] = compressedList[0];
          for (let i = 1; i < compressedList.length && current.length < 10; i += 1) {
            current.push(compressedList[i]);
          }
        } else {
          current[insertIdx] = compressedList[0];
          for (let i = 1; i < compressedList.length && current.length < 10; i += 1) {
            current.push(compressedList[i]);
          }
          insertIdx = Math.min(current.length - 1, insertIdx + compressedList.length - 1);
        }
        setActiveImageIdx(insertIdx);
        return {
          ...prev,
          images: current,
          imageUrl: current.find((u) => String(u || '').trim()) || '',
        };
      });
    } catch {
      setFormError('Could not read one of the selected image files.');
    } finally {
      event.target.value = '';
    }
  };

  const handleOpenCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      fallbackCameraInputRef.current?.click();
      return;
    }

    try {
      stopCameraStream();
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      cameraStreamRef.current = stream;
      setIsCameraOpen(true);
    } catch {
      setCameraError(
        'Camera permission was denied or no camera device was found. Opening device image selector instead.'
      );
      fallbackCameraInputRef.current?.click();
    }
  };

  const handleCaptureCameraPhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const maxSide = 540;
    const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setPreviewError(false);
      setIsAiImageLoading(false);
      setImageSourceMode('camera');
      setActiveSlotImage(dataUrl, activeImageIdx);
    }
    stopCameraStream();
  };

  const handlePreviewImageError = () => {
    setIsAiImageLoading(false);
    if (imageSourceMode === 'auto' || imageSourceMode === 'ai') {
      const fallbackUrl =
        CATEGORY_FALLBACK_IMAGES[newProduct.category] ||
        CATEGORY_FALLBACK_IMAGES['Leather Goods'];
      if (activeImageUrl !== fallbackUrl) {
        setActiveSlotImage(fallbackUrl, activeImageIdx);
        return;
      }
    }
    setPreviewError(true);
  };

  const filteredProducts = products.filter((item) => {
    const matchesCategory =
      selectedCategory === 'All' || item.category === selectedCategory;
    const q = (searchQuery || externalSearch).trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const handleImageError = (productId) => {
    setBrokenImages((prev) => ({ ...prev, [productId]: true }));
  };

  const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

  const getProductUnitPrice = (product) =>
    product.originalPrice > product.price ? Number(product.originalPrice) : Number(product.price || 0);

  const startInlineEdit = (product) => {
    setEditingId(product._id);
    setEditPrice(String(getProductUnitPrice(product)));
    setEditDiscount(String(product.discountPercent));
    setEditStock(String(product.stock));
  };

  const saveInlineEdit = (productId) => {
    const parsedUnitPrice = round2(Math.max(1, parseFloat(editPrice) || 1));
    const parsedDiscount = Math.min(80, Math.max(0, parseInt(editDiscount, 10) || 0));
    const parsedStock = Math.max(0, parseInt(editStock, 10) || 0);
    const computedFinalPrice =
      parsedDiscount > 0
        ? round2(parsedUnitPrice * (1 - parsedDiscount / 100))
        : parsedUnitPrice;
    onUpdateProduct(productId, {
      price: computedFinalPrice,
      originalPrice: parsedUnitPrice,
      discountPercent: parsedDiscount,
      stock: parsedStock,
    });
    setEditingId(null);
  };

  const handleCreateSubmit = (event) => {
    event.preventDefault();
    const resolvedCategory =
      newProduct.category === '__custom__'
        ? newProduct.customCategory.trim()
        : newProduct.category;

    if (!newProduct.name.trim() || !newProduct.sku.trim() || !newProduct.price || !resolvedCategory) {
      setFormError('Please provide Product Name, SKU, Category, and Unit Price.');
      return;
    }

    const unitPrice = round2(Math.max(1, parseFloat(newProduct.price) || 1));
    const discountPct = Math.min(80, Math.max(0, parseInt(newProduct.discountPercent, 10) || 0));
    const finalPrice =
      discountPct > 0 ? round2(unitPrice * (1 - discountPct / 100)) : unitPrice;

    const cleanedImages = (newProduct.images || [])
      .map((u) => String(u || '').trim())
      .filter(Boolean);
    const primaryUrl = cleanedImages[0] || newProduct.imageUrl.trim();

    onAddProduct({
      name: newProduct.name.trim(),
      sku: newProduct.sku.trim().toUpperCase(),
      category: resolvedCategory,
      price: finalPrice,
      originalPrice: unitPrice,
      discountPercent: discountPct,
      stock: Math.max(0, parseInt(newProduct.stock, 10) || 0),
      imageUrl: primaryUrl,
      images: cleanedImages.length > 0 ? cleanedImages : primaryUrl ? [primaryUrl] : [],
      isFlashSale: Boolean(newProduct.isFlashSale),
    });

    setNewProduct({
      name: '',
      sku: '',
      category: 'Leather Goods',
      customCategory: '',
      price: '',
      discountPercent: '0',
      stock: '25',
      imageUrl: '',
      images: [''],
      isFlashSale: false,
    });
    setActiveImageIdx(0);
    setImageSourceMode('auto');
    setPreviewError(false);
    setIsAiImageLoading(false);
    setCameraError('');
    setFormError('');
    stopCameraStream();
    onCloseAddDrawer();
  };

  const getStockTone = (stock) => {
    if (stock <= 6) return 'critical';
    if (stock <= 14) return 'amber';
    return 'healthy';
  };

  return (
    <div className="manage-products-page">
      {/* Toolbar */}
      <div className="products-toolbar stagger-1">
        <div className="category-pills-row" role="tablist" aria-label="Filter by category">
          {arrangedFilterCategories.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={selectedCategory === category}
              className={`category-filter-pill ${
                selectedCategory === category ? 'is-active' : ''
              }`}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="toolbar-right-group">
          <div className="search-box-wrap">
            <Search size={16} />
            <input
              type="text"
              className="catalog-search-input"
              placeholder="Search SKU or product name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="add-product-cta"
            onClick={onOpenAddDrawer}
          >
            <Plus size={16} />
            <span>Add New Product</span>
          </button>
        </div>
      </div>

      {/* Catalog Table */}
      <div className="catalog-card stagger-2">
        <div className="catalog-table-wrap">
          <table className="catalog-table">
            <thead>
              <tr>
                <th>Product &amp; SKU</th>
                <th>Category</th>
                <th>Unit Price &amp; Promo</th>
                <th>Stock Level</th>
                <th>Purchased / Sold &amp; Rating</th>
                <th>Visibility</th>
                <th className="align-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => {
                const isEditing = editingId === product._id;
                const unitPrice = getProductUnitPrice(product);
                const finalPrice =
                  product.discountPercent > 0
                    ? round2(unitPrice * (1 - product.discountPercent / 100))
                    : unitPrice;
                const stockTone = getStockTone(product.stock);
                const showFallback = !product.imageUrl || brokenImages[product._id];

                return (
                  <tr key={product._id} className="catalog-row">
                    <td>
                      <div className="product-identity-cell">
                        {showFallback ? (
                          <div
                            className="product-thumb-fallback"
                            title="Image unavailable — safe fallback rendered"
                          >
                            <ImageOff size={17} />
                          </div>
                        ) : (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="product-thumb-img"
                            onError={() => handleImageError(product._id)}
                          />
                        )}
                        <div className="product-name-stack">
                          <span className="product-title-strong">{product.name}</span>
                          <span className="product-sku-code tabular-nums">
                            {product.sku}
                            {product.longevityPrediction?.longevityScore
                              ? ` · AI Longevity ${product.longevityPrediction.longevityScore}% (${product.longevityPrediction.expectedLifespanMonths} mo)`
                              : ''}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="category-chip">{product.category}</span>
                    </td>

                    <td>
                      {isEditing ? (
                        <div className="inline-price-inputs">
                          <label className="mini-edit-label">
                            PKR
                            <input
                              type="number"
                              min="1"
                              step="0.01"
                              className="mini-number-input tabular-nums"
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              aria-label="Edit unit price"
                            />
                          </label>
                          <label className="mini-edit-label">
                            % off
                            <input
                              type="number"
                              min="0"
                              max="80"
                              className="mini-number-input tabular-nums"
                              value={editDiscount}
                              onChange={(e) => setEditDiscount(e.target.value)}
                              aria-label="Edit discount percentage"
                            />
                          </label>
                        </div>
                      ) : (
                        <div className="price-stack">
                          <span className="final-price tabular-nums">
                            PKR {finalPrice.toFixed(2)}
                          </span>
                          {product.discountPercent > 0 ? (
                            <span className="discount-meta tabular-nums">
                              <s>PKR {unitPrice.toFixed(2)}</s> · {product.discountPercent}% off
                            </span>
                          ) : (
                            <span className="no-discount-meta">Standard price</span>
                          )}
                        </div>
                      )}
                    </td>

                    <td>
                      {isEditing ? (
                        <label className="mini-edit-label">
                          Qty
                          <input
                            type="number"
                            min="0"
                            className="mini-number-input tabular-nums"
                            value={editStock}
                            onChange={(e) => setEditStock(e.target.value)}
                            aria-label="Edit stock quantity"
                          />
                        </label>
                      ) : (
                        <div className="stock-cell">
                          <div className="stock-label-row">
                            <span className={`stock-count tabular-nums tone-${stockTone}`}>
                              {product.stock} units
                            </span>
                            <button
                              type="button"
                              className="quick-restock-link"
                              onClick={() => onRestockProduct(product._id, 10)}
                            >
                              +10
                            </button>
                          </div>
                          <progress
                            className={`catalog-stock-bar tone-${stockTone}`}
                            value={Math.min(product.stock, product.maxStock)}
                            max={product.maxStock}
                            aria-label={`${product.name} stock progress`}
                          />
                        </div>
                      )}
                    </td>

                    <td>
                      <div className="sales-rating-cell">
                        <span className="sold-count tabular-nums">{product.sold30d} sold</span>
                        <span className="rating-chip tabular-nums">
                          <Star size={12} />
                          {product.rating.toFixed(1)}
                        </span>
                      </div>
                    </td>

                    <td>
                      <button
                        type="button"
                        className={`visibility-toggle-btn ${
                          product.isActive ? 'is-live' : 'is-paused'
                        }`}
                        onClick={() => onToggleProductActive(product._id)}
                      >
                        {product.isActive ? (
                          <ToggleRight size={18} />
                        ) : (
                          <ToggleLeft size={18} />
                        )}
                        <span>{product.isActive ? 'Active' : 'Paused'}</span>
                      </button>
                    </td>

                    <td className="align-right">
                      {isEditing ? (
                        <div className="edit-actions-pair">
                          <button
                            type="button"
                            className="icon-save-btn"
                            onClick={() => saveInlineEdit(product._id)}
                            aria-label="Save changes"
                          >
                            <Check size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-cancel-btn"
                            onClick={() => setEditingId(null)}
                            aria-label="Cancel edit"
                          >
                            <X size={15} />
                          </button>
                        </div>
                      ) : (
                        <div className="row-actions-pair">
                          <button
                            type="button"
                            className="edit-row-btn"
                            onClick={() => startInlineEdit(product)}
                          >
                            <Edit3 size={14} />
                            <span>Edit</span>
                          </button>
                          {onDeleteProduct && (
                            <button
                              type="button"
                              className="delete-row-btn"
                              onClick={() => setProductToDelete(product)}
                              title="Permanently delete product from MongoDB"
                              aria-label={`Delete ${product.name}`}
                            >
                              <Trash2 size={14} />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-catalog-cell">
                    <Package size={24} />
                    <p>
                      {products.length === 0
                        ? 'No products in your catalog yet. Click "Add New Product" to publish your first item.'
                        : 'No products match your current filter.'}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Centered Add New Product Modal */}
      {isAddDrawerOpen && (
        <div className="drawer-backdrop" role="presentation" onClick={handleCloseModal}>
          <div
            className="add-product-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-product-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-header">
              <div>
                <span className="drawer-eyebrow">Vendor Catalog</span>
                <h2 id="add-product-title" className="drawer-title">
                  Add New Product
                </h2>
              </div>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={handleCloseModal}
                aria-label="Close product form"
              >
                <X size={18} />
              </button>
            </div>

            <form className="drawer-form" onSubmit={handleCreateSubmit}>
              {/* Live Product Image Studio: Multi-Image Gallery + (+) Add More Images */}
              <div className="product-image-studio">
                <div className="product-preview-column">
                  <div className="product-live-preview-box">
                    {isCameraOpen ? (
                      <div className="camera-capture-frame">
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="camera-video-feed"
                        />
                        <div className="camera-capture-controls">
                          <button
                            type="button"
                            className="camera-snap-btn"
                            onClick={handleCaptureCameraPhoto}
                          >
                            <Camera size={15} />
                            <span>Capture Photo</span>
                          </button>
                          <button
                            type="button"
                            className="camera-stop-btn"
                            onClick={stopCameraStream}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : activeImageUrl && !previewError ? (
                      <>
                        <img
                          src={activeImageUrl}
                          alt={newProduct.name || `Product preview ${activeImageIdx + 1}`}
                          className="product-live-preview-img"
                          onLoad={() => setIsAiImageLoading(false)}
                          onError={handlePreviewImageError}
                        />
                        {isAiImageLoading && (
                          <div className="preview-loading-overlay">
                            <Loader2 size={20} className="spin-icon" />
                            <span>Loading AI image...</span>
                          </div>
                        )}
                        <span className="preview-source-badge">
                          Image {activeImageIdx + 1}
                          {activeImageIdx === 0 ? ' (Main)' : ''}
                        </span>
                        <button
                          type="button"
                          className="preview-clear-btn"
                          onClick={() => handleRemoveImageSlot(activeImageIdx)}
                          title="Remove this image"
                          aria-label="Remove product image"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    ) : (
                      <div className="product-live-preview-empty">
                        <Package size={26} />
                        <span>Image {activeImageIdx + 1} Preview</span>
                        <small>
                          Use AI image, select from device, open camera, or paste a URL
                        </small>
                      </div>
                    )}
                  </div>

                  {/* Multi-Image Thumbnail Strip + (+) Add More Images Button */}
                  <div className="image-gallery-strip" aria-label="Product images">
                    {newProduct.images.map((imgUrl, idx) => {
                      const clean = String(imgUrl || '').trim();
                      const isActive = idx === activeImageIdx;
                      return (
                        <div
                          key={`img-slot-${idx}`}
                          className={`image-thumb-slot ${isActive ? 'is-active' : ''}`}
                        >
                          <button
                            type="button"
                            className="image-thumb-btn"
                            onClick={() => {
                              stopCameraStream();
                              setPreviewError(false);
                              setIsAiImageLoading(false);
                              setActiveImageIdx(idx);
                            }}
                            title={`Image ${idx + 1}${idx === 0 ? ' (Main)' : ''}`}
                          >
                            {clean ? (
                              <img src={clean} alt={`Product ${idx + 1}`} />
                            ) : (
                              <span className="image-thumb-placeholder">{idx + 1}</span>
                            )}
                          </button>
                          {(newProduct.images.length > 1 || clean) && (
                            <button
                              type="button"
                              className="image-thumb-remove"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveImageSlot(idx);
                              }}
                              aria-label={`Remove image ${idx + 1}`}
                              title="Remove image"
                            >
                              <X size={10} />
                            </button>
                          )}
                        </div>
                      );
                    })}

                    {newProduct.images.length < 10 && (
                      <button
                        type="button"
                        className="image-add-plus-btn"
                        onClick={handleAddImageSlot}
                        title="Add more images"
                        aria-label="Add more product images"
                      >
                        <Plus size={18} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="product-image-tools">
                  <div className="image-source-btn-row">
                    <button
                      type="button"
                      className="img-source-btn is-ai"
                      onClick={handleGenerateAiImage}
                    >
                      {isAiImageLoading ? <RefreshCw size={14} className="spin-icon" /> : <Sparkles size={14} />}
                      <span>AI Internet Image</span>
                    </button>

                    <button
                      type="button"
                      className="img-source-btn"
                      onClick={handleOpenDevicePicker}
                    >
                      <ImagePlus size={14} />
                      <span>Select Image</span>
                    </button>

                    <button
                      type="button"
                      className="img-source-btn"
                      onClick={handleOpenCamera}
                    >
                      <Camera size={14} />
                      <span>Open Camera</span>
                    </button>
                  </div>

                  {/* Hidden device file & fallback camera inputs */}
                  <input
                    ref={deviceFileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden-media-input"
                    onChange={handleDeviceImageSelect}
                  />
                  <input
                    ref={fallbackCameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden-media-input"
                    onChange={handleDeviceImageSelect}
                  />

                  <div className="drawer-field">
                    <label htmlFor="prod-image">
                      Image {activeImageIdx + 1} URL / Source ({newProduct.images.filter((u) => String(u || '').trim()).length}/10 added)
                    </label>
                    <input
                      id="prod-image"
                      type="text"
                      placeholder="Paste image link (https://...) or click + to add more"
                      value={activeImageUrl}
                      onChange={(e) => {
                        setPreviewError(false);
                        setIsAiImageLoading(false);
                        setImageSourceMode(e.target.value ? 'url' : 'auto');
                        setActiveSlotImage(e.target.value, activeImageIdx);
                      }}
                    />
                    {cameraError && <span className="field-warn">{cameraError}</span>}
                  </div>
                </div>
              </div>

              <div className="drawer-field">
                <label htmlFor="prod-name">Product Title</label>
                <input
                  id="prod-name"
                  type="text"
                  placeholder="e.g. Full-Grain Leather Weekender Duffel"
                  value={newProduct.name}
                  onChange={(e) => {
                    setNewProduct((prev) => ({ ...prev, name: e.target.value }));
                    setFormError('');
                  }}
                />
              </div>

              <div className="drawer-grid-2">
                <div className="drawer-field">
                  <label htmlFor="prod-sku">SKU Code</label>
                  <input
                    id="prod-sku"
                    type="text"
                    className="tabular-nums"
                    placeholder="LTH-WD-099"
                    value={newProduct.sku}
                    onChange={(e) => {
                      setNewProduct((prev) => ({ ...prev, sku: e.target.value }));
                      setFormError('');
                    }}
                  />
                </div>

                <div className="drawer-field">
                  <label htmlFor="prod-category">Category</label>
                  <select
                    id="prod-category"
                    value={newProduct.category}
                    onChange={(e) =>
                      setNewProduct((prev) => ({
                        ...prev,
                        category: e.target.value,
                        customCategory:
                          e.target.value === '__custom__' ? prev.customCategory : '',
                      }))
                    }
                  >
                    {modalCategoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__custom__">+ Create New Category...</option>
                  </select>
                </div>
              </div>

              {newProduct.category === '__custom__' && (
                <div className="drawer-field">
                  <label htmlFor="prod-custom-category">New Storefront Category Name</label>
                  <input
                    id="prod-custom-category"
                    type="text"
                    placeholder="e.g. Ceramics & Decor"
                    value={newProduct.customCategory}
                    onChange={(e) => {
                      setNewProduct((prev) => ({
                        ...prev,
                        customCategory: e.target.value,
                      }));
                      setFormError('');
                    }}
                  />
                </div>
              )}

              <label className="flash-sale-check-row">
                <input
                  type="checkbox"
                  checked={Boolean(newProduct.isFlashSale)}
                  onChange={(e) =>
                    setNewProduct((prev) => ({
                      ...prev,
                      isFlashSale: e.target.checked,
                    }))
                  }
                />
                <span>Feature this item in Customer Terminal Flash Sales</span>
              </label>

              <div className="drawer-grid-3">
                <div className="drawer-field">
                  <label htmlFor="prod-price">Unit Price (PKR)</label>
                  <input
                    id="prod-price"
                    type="number"
                    min="1"
                    step="0.01"
                    className="tabular-nums"
                    placeholder="145.00"
                    value={newProduct.price}
                    onChange={(e) => {
                      setNewProduct((prev) => ({ ...prev, price: e.target.value }));
                      setFormError('');
                    }}
                  />
                </div>

                <div className="drawer-field">
                  <label htmlFor="prod-discount">Discount (%)</label>
                  <input
                    id="prod-discount"
                    type="number"
                    min="0"
                    max="80"
                    className="tabular-nums"
                    value={newProduct.discountPercent}
                    onChange={(e) =>
                      setNewProduct((prev) => ({
                        ...prev,
                        discountPercent: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="drawer-field">
                  <label htmlFor="prod-stock">Initial Stock</label>
                  <input
                    id="prod-stock"
                    type="number"
                    min="0"
                    className="tabular-nums"
                    value={newProduct.stock}
                    onChange={(e) =>
                      setNewProduct((prev) => ({ ...prev, stock: e.target.value }))
                    }
                  />
                </div>
              </div>

              {Number(newProduct.price) > 0 && (
                <p
                  className="tabular-nums"
                  style={{
                    margin: '6px 0 0',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#059669',
                  }}
                >
                  Customer Price After {Math.min(80, Math.max(0, parseInt(newProduct.discountPercent, 10) || 0))}% Off:{' '}
                  <strong>
                    PKR{' '}
                    {round2(
                      Math.max(1, parseFloat(newProduct.price) || 1) *
                        (1 - Math.min(80, Math.max(0, parseInt(newProduct.discountPercent, 10) || 0)) / 100)
                    ).toFixed(2)}
                  </strong>
                </p>
              )}

              {formError && <p className="drawer-form-error">{formError}</p>}

              <div className="drawer-footer">
                <button
                  type="button"
                  className="drawer-cancel-btn"
                  onClick={handleCloseModal}
                >
                  Cancel
                </button>
                <button type="submit" className="drawer-submit-btn">
                  <Plus size={16} />
                  <span>Publish to Storefront</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {productToDelete && (
        <div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => !deletingProduct && setProductToDelete(null)}
        >
          <div
            className="add-product-drawer"
            style={{ maxWidth: 420, padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: '1.05rem', fontWeight: 800 }}>
              Delete Product &ldquo;{productToDelete.name}&rdquo;?
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              This permanently removes the product from MongoDB and cascades to clean up its reviews so it never appears as a broken card on the Customer Storefront.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="drawer-cancel-btn"
                disabled={deletingProduct}
                onClick={() => setProductToDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="delete-confirm-btn"
                disabled={deletingProduct}
                onClick={async () => {
                  setDeletingProduct(true);
                  try {
                    await onDeleteProduct(productToDelete._id);
                    setProductToDelete(null);
                  } finally {
                    setDeletingProduct(false);
                  }
                }}
              >
                <Trash2 size={14} />
                <span>{deletingProduct ? 'Deleting...' : 'Delete Permanently'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
