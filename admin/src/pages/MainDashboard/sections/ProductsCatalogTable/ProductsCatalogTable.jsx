import { useState } from 'react';
import { Package, Star, Trash2, Sparkles, Zap } from 'lucide-react';
import { formatCurrencyPKR } from '../../../../utils/formatters';
import './ProductsCatalogTable.css';

export default function ProductsCatalogTable({
  products = [],
  searchQuery = '',
  onInspectVendor,
  onDeleteProduct,
}) {
  const [categoryFilter, setCategoryFilter] = useState('All');

  const categories = [
    'All',
    ...Array.from(new Set(products.map((p) => p.category).filter(Boolean))),
  ];

  const q = searchQuery.trim().toLowerCase();
  const filtered = products.filter((p) => {
    const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
    const matchesQuery =
      !q ||
      (p.title || '').toLowerCase().includes(q) ||
      (p.sku || '').toLowerCase().includes(q) ||
      (p.sellerName || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <section className="admin-products-card" aria-label="Marketplace Products and Sales Ledger">
      <div className="admin-products-card__header">
        <div>
          <div className="admin-products-card__title-row">
            <Package size={18} className="admin-products-card__icon" />
            <h2 className="admin-products-card__title">
              Live Marketplace Products &amp; Purchased/Sold Ledger
            </h2>
          </div>
          <p className="admin-products-card__subtitle">
            Synchronized catalog across Customer, Seller &amp; Admin showing stock, units sold, longevity &amp; delete controls
          </p>
        </div>

        <select
          className="admin-products-card__select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter products by category"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              Category: {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="admin-products-card__table-wrap">
        <table className="admin-products-table">
          <thead>
            <tr>
              <th>Product &amp; SKU</th>
              <th>Vendor Store</th>
              <th>Category</th>
              <th>Unit Price</th>
              <th>Stock Left</th>
              <th>Purchased / Sold</th>
              <th>Rating &amp; Longevity</th>
              <th>Status</th>
              {onDeleteProduct && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={onDeleteProduct ? '9' : '8'} className="admin-products-table__empty">
                  <Package size={20} />
                  <span>
                    {products.length === 0
                      ? 'No live products found in MongoDB.'
                      : 'No products match your search or category filter.'}
                  </span>
                </td>
              </tr>
            ) : (
              filtered.map((product) => {
                const sellerId = product.sellerId?._id || product.sellerId || '';
                const soldCount = Number(product.soldCount || 0);
                const longevity = product.longevityPrediction?.longevityScore;

                return (
                  <tr key={product._id}>
                    <td>
                      <div className="admin-product-cell">
                        {product.imageUrl && (
                          <img
                            src={product.imageUrl}
                            alt={product.title}
                            className="admin-product-thumb"
                          />
                        )}
                        <div>
                          <div className="admin-product-title">{product.title}</div>
                          <div className="admin-product-sku tabular-nums">{product.sku || '—'}</div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="admin-product-vendor-btn"
                        onClick={() => sellerId && onInspectVendor && onInspectVendor(sellerId)}
                      >
                        {product.sellerName || 'Verified Store'}
                      </button>
                    </td>

                    <td>{product.category}</td>

                    <td className="tabular-nums">
                      <strong>{formatCurrencyPKR(product.price)}</strong>
                      {product.discountPercent > 0 && (
                        <div className="admin-product-sub">-{product.discountPercent}% off</div>
                      )}
                    </td>

                    <td className="tabular-nums">
                      <span className={product.stock <= 5 ? 'stock-low' : 'stock-ok'}>
                        {product.stock} units
                      </span>
                    </td>

                    <td className="tabular-nums">
                      <strong>{soldCount} sold</strong>
                      <div className="admin-product-sub">
                        {formatCurrencyPKR(soldCount * Number(product.price || 0))}
                      </div>
                    </td>

                    <td className="tabular-nums">
                      <div className="admin-product-rating">
                        <Star size={12} fill="currentColor" />
                        <span>{Number(product.rating || 0).toFixed(1)}</span>
                        <span>({product.reviewCount || 0})</span>
                      </div>
                      {longevity && (
                        <div className="admin-product-longevity">
                          <Sparkles size={11} />
                          <span>{longevity}% · {product.longevityPrediction.expectedLifespanMonths}m</span>
                        </div>
                      )}
                    </td>

                    <td>
                      <span
                        className={`admin-product-pill ${
                          product.isActive !== false ? 'is-live' : 'is-paused'
                        }`}
                      >
                        {product.isFlashSale && <Zap size={11} />}
                        <span>{product.isActive !== false ? 'Active' : 'Paused'}</span>
                      </span>
                    </td>

                    {onDeleteProduct && (
                      <td>
                        <button
                          type="button"
                          className="admin-product-del-btn"
                          onClick={() => onDeleteProduct(product)}
                          title="Permanently delete product & cascade clean reviews"
                          aria-label={`Delete ${product.title}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
