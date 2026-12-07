import React, { useState, useEffect } from 'react';
import { Header } from './Header.jsx';
import { Hero } from './Hero.jsx';
import { FlashSale } from './FlashSale.jsx';
import { ProductCard } from './ProductCard.jsx';
import { Footer } from './Footer.jsx';
import { Filters } from './Filters.jsx';
import { MOCK_PRODUCTS, CATEGORIES } from './constants.js';
import { X, Plus, Minus, Truck, ShieldCheck, Undo2, ShoppingBag, ChevronLeft, ChevronRight, CheckCircle, Search } from 'lucide-react';

const App = () => {
  const [view, setView] = useState('home');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [isCartAnimating, setIsCartAnimating] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const [filters, setFilters] = useState({
    category: '',
    minPrice: 0,
    maxPrice: 1000,
    minRating: 0,
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filters]);

  const handleProductClick = (product) => {
    setSelectedProduct(product);
    setQuantity(1);
    setView('product');
    window.scrollTo(0, 0);
  };

  const addToCart = (product, qty) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + qty } : item
        );
      }
      return [...prev, { ...product, quantity: qty }];
    });

    setIsCartAnimating(true);
    setTimeout(() => setIsCartAnimating(false), 300);

    setToastMessage(`Added ${qty} x ${product.title} to cart`);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          return { ...item, quantity: Math.max(1, item.quantity + delta) };
        }
        return item;
      })
    );
  };

  const filteredProducts = MOCK_PRODUCTS.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filters.category ? p.category === filters.category : true;
    const matchesPrice =
      p.price >= filters.minPrice && (filters.maxPrice ? p.price <= filters.maxPrice : true);
    const matchesRating = p.rating >= filters.minRating;

    return matchesSearch && matchesCategory && matchesPrice && matchesRating;
  });

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const allCategories = Array.from(new Set(MOCK_PRODUCTS.map((p) => p.category)));

  return (
    <div className="min-h-screen flex flex-col font-sans relative">
      {showToast && (
        <div className="fixed top-20 right-4 z-[60] bg-[#4caf50] text-white px-4 py-3 rounded shadow-lg flex items-center gap-2 animate-in slide-in-from-right fade-in duration-300">
          <CheckCircle size={20} />
          <span className="text-sm font-medium">{toastMessage}</span>
          <button
            onClick={() => setShowToast(false)}
            className="ml-2 hover:bg-white/20 rounded-full p-1"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <Header
        cart={cart}
        onCartClick={() => setView('cart')}
        onLogoClick={() => setView('home')}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        isCartAnimating={isCartAnimating}
      />

      <main className="flex-grow">
        {view === 'home' && (
          <>
            {!searchQuery && <Hero categories={CATEGORIES} />}

            <div className="container mx-auto px-4 max-w-[1188px]">
              <Filters filters={filters} setFilters={setFilters} categories={allCategories} />
            </div>

            {!searchQuery && (
              <FlashSale products={MOCK_PRODUCTS} onProductClick={handleProductClick} />
            )}

            <div className="container mx-auto px-4 max-w-[1188px] mt-6">
              <h2 className="text-xl font-normal text-text_dark mb-4">
                {searchQuery ? `Search Results for "${searchQuery}"` : 'Just For You'}
                <span className="text-xs text-gray-500 ml-2">({filteredProducts.length} items)</span>
              </h2>

              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {paginatedProducts.map((product) => (
                  <div key={product.id} className="h-full">
                    <ProductCard product={product} onClick={handleProductClick} />
                  </div>
                ))}
              </div>

              {filteredProducts.length === 0 && (
                <div className="text-center py-20 text-gray-500 bg-white rounded shadow-sm">
                  <div className="flex justify-center mb-4 text-gray-300">
                    <Search size={48} />
                  </div>
                  <p className="text-lg font-medium text-gray-600">No products found</p>
                  <p className="text-sm">Try adjusting your filters or search query</p>
                </div>
              )}

              {filteredProducts.length > 0 && (
                <div className="flex justify-center mt-8 gap-2">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="w-10 h-10 flex items-center justify-center border rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed bg-white"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-10 h-10 flex items-center justify-center border rounded text-sm font-medium transition-colors ${
                        currentPage === page
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-text_dark hover:bg-gray-50'
                      }`}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="w-10 h-10 flex items-center justify-center border rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed bg-white"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
              <div className="h-10" />
            </div>
          </>
        )}

        {view === 'product' && selectedProduct && (
          <div className="container mx-auto px-4 max-w-[1188px] mt-4">
            <div className="text-xs text-gray-500 mb-4">
              <span className="cursor-pointer hover:underline" onClick={() => setView('home')}>
                Home
              </span>
              <span className="mx-2">/</span>
              <span className="cursor-pointer hover:underline">{selectedProduct.category}</span>
              <span className="mx-2">/</span>
              <span className="text-text_dark truncate">{selectedProduct.title}</span>
            </div>

            <div className="bg-white rounded-sm p-4 grid grid-cols-1 md:grid-cols-3 gap-8 shadow-sm">
              <div className="md:col-span-1">
                <div className="aspect-square bg-gray-100 mb-2">
                  <img
                    src={selectedProduct.image}
                    alt={selectedProduct.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex gap-2 overflow-x-auto">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`w-16 h-16 border cursor-pointer hover:border-primary ${
                        i === 1 ? 'border-primary' : 'border-gray-200'
                      }`}
                    >
                      <img src={selectedProduct.image} alt="" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2 flex flex-col md:flex-row gap-6">
                <div className="flex-grow">
                  <h1 className="text-xl text-text_dark font-medium mb-2">{selectedProduct.title}</h1>

                  <div className="flex items-center gap-4 text-xs text-gray-500 mb-4 border-b border-gray-100 pb-4">
                    <div className="flex items-center text-primary">
                      <span>★★★★★</span>
                      <span className="text-text_dark ml-1 border-r border-gray-300 pr-2">
                        {selectedProduct.rating}
                      </span>
                    </div>
                    <span>{selectedProduct.reviews} Ratings</span>
                    <span>•</span>
                    <span>
                      Brand: <a href="#" className="text-blue-500">No Brand</a>
                    </span>
                  </div>

                  <div className="mb-6">
                    <div className="text-3xl text-primary font-medium">
                      ${selectedProduct.price.toFixed(2)}
                    </div>
                    {selectedProduct.originalPrice && (
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm text-gray-400 line-through">
                          ${selectedProduct.originalPrice.toFixed(2)}
                        </span>
                        <span className="text-sm text-text_dark">-{selectedProduct.discount}%</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4 mb-6">
                    <span className="text-sm text-gray-500">Quantity</span>
                    <div className="flex items-center">
                      <button
                        className="w-8 h-8 bg-gray-100 flex items-center justify-center hover:bg-gray-200"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-12 text-center text-sm">{quantity}</span>
                      <button
                        className="w-8 h-8 bg-gray-100 flex items-center justify-center hover:bg-gray-200"
                        onClick={() => setQuantity(quantity + 1)}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      className="flex-1 bg-[#2abbe8] text-white py-3 font-medium text-sm rounded-sm hover:opacity-90 transition-opacity"
                      onClick={() => {
                        addToCart(selectedProduct, quantity);
                        setView('cart');
                      }}
                    >
                      Buy Now
                    </button>
                    <button
                      className="flex-1 bg-[#f85606] text-white py-3 font-medium text-sm rounded-sm hover:opacity-90 transition-opacity"
                      onClick={() => addToCart(selectedProduct, quantity)}
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>

                <div className="w-full md:w-64 bg-gray-50 p-3 text-xs text-gray-600 rounded">
                  <div className="space-y-3">
                    <div>
                      <span className="text-gray-400 block text-[10px] mb-1">Delivery</span>
                      <div className="flex items-start gap-2">
                        <Truck size={16} />
                        <div>
                          <p className="font-medium text-text_dark">Standard Delivery</p>
                          <p>3 - 5 Days</p>
                          <p className="text-text_dark font-medium">$2.00</p>
                        </div>
                      </div>
                    </div>
                    <div className="border-t border-gray-200 pt-3">
                      <span className="text-gray-400 block text-[10px] mb-1">Service</span>
                      <div className="flex items-start gap-2 mb-2">
                        <ShieldCheck size={16} />
                        <div>
                          <p className="font-medium text-text_dark">100% Authentic</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Undo2 size={16} />
                        <div>
                          <p className="font-medium text-text_dark">14 days free return</p>
                          <p>Change of mind not applicable</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 mt-4 shadow-sm">
                <h3 className="text-sm font-bold bg-gray-50 p-2 mb-4">
                  Product details of {selectedProduct.title}
                </h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut
                  labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco
                  laboris nisi ut aliquip ex ea commodo consequat.
                  <br />
                  <br />• High quality material
                  <br />• Durable and long lasting
                  <br />• Best value for price
                  <br />• {selectedProduct.category} essential
                </p>
              </div>
            </div>
          </div>
        )}

        {view === 'cart' && (
          <div className="container mx-auto px-4 max-w-[1188px] mt-4">
            <h2 className="text-xl mb-4 text-text_dark">Shopping Cart</h2>
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-grow bg-white p-4 shadow-sm min-h-[400px]">
                {cart.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full py-10">
                    <div className="bg-gray-100 p-6 rounded-full mb-4">
                      <ShoppingBag size={48} className="text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-600 mb-2">Your cart is empty</h3>
                    <p className="text-sm text-gray-400 mb-6">
                      Looks like you haven't added anything to your cart yet.
                    </p>
                    <button
                      onClick={() => setView('home')}
                      className="bg-[#f85606] text-white px-8 py-2.5 rounded shadow hover:bg-orange-600 transition-colors font-medium uppercase text-sm"
                    >
                      Continue Shopping
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-12 text-xs text-gray-500 pb-2 border-b uppercase">
                      <div className="col-span-6">Details</div>
                      <div className="col-span-2 text-center">Price</div>
                      <div className="col-span-2 text-center">Quantity</div>
                      <div className="col-span-2 text-center">Total</div>
                    </div>
                    {cart.map((item) => (
                      <div key={item.id} className="grid grid-cols-12 items-center border-b pb-4 last:border-0">
                        <div className="col-span-6 flex gap-4">
                          <img src={item.image} className="w-16 h-16 object-cover" alt={item.title} />
                          <div>
                            <h3 className="text-sm font-medium line-clamp-2">{item.title}</h3>
                            <p className="text-xs text-gray-500 mt-1">Category: {item.category}</p>
                            <button
                              onClick={() => removeFromCart(item.id)}
                              className="text-xs text-red-500 hover:underline mt-2 flex items-center gap-1"
                            >
                              <X size={12} /> Remove
                            </button>
                          </div>
                        </div>
                        <div className="col-span-2 text-center text-sm">
                          ${item.price.toFixed(2)}
                        </div>
                        <div className="col-span-2 flex justify-center">
                          <div className="flex items-center">
                            <button
                              className="w-6 h-6 bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-xs"
                              onClick={() => updateCartQty(item.id, -1)}
                            >
                              -
                            </button>
                            <span className="w-8 text-center text-sm">{item.quantity}</span>
                            <button
                              className="w-6 h-6 bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-xs"
                              onClick={() => updateCartQty(item.id, 1)}
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <div className="col-span-2 text-center text-primary font-medium">
                          ${(item.price * item.quantity).toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {cart.length > 0 && (
                <div className="w-full md:w-80 bg-white p-4 h-fit shadow-sm">
                  <h3 className="text-sm font-medium mb-4">Order Summary</h3>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-500">
                      Subtotal ({cart.reduce((a, c) => a + c.quantity, 0)} items)
                    </span>
                    <span className="font-medium">
                      ${cart.reduce((a, c) => a + c.price * c.quantity, 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm mb-4">
                    <span className="text-gray-500">Shipping Fee</span>
                    <span className="font-medium">$10.00</span>
                  </div>
                  <div className="flex justify-between text-base font-medium mb-6 pt-2 border-t">
                    <span>Total</span>
                    <span className="text-primary">
                      ${(cart.reduce((a, c) => a + c.price * c.quantity, 0) + (cart.length > 0 ? 10 : 0)).toFixed(2)}
                    </span>
                  </div>
                  <button className="w-full bg-[#f85606] text-white py-2.5 text-sm uppercase font-medium hover:bg-orange-600 transition-colors">
                    Proceed to Checkout
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default App;
