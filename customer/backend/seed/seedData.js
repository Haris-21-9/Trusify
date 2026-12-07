const Product = require('../models/Product');
const Category = require('../models/Category');
const Order = require('../models/Order');

const INITIAL_PRODUCTS = [
  {
    id: 1,
    sku: 'AUD-SP-01',
    title: 'StudioPro ANC Wireless Over-Ear Headphones, 40H Battery',
    description:
      'Hybrid 42dB active noise cancellation with memory-protein ear cushions, multipoint Bluetooth 5.3, and fast USB-C charging.',
    price: 49.99,
    originalPrice: 109.0,
    discount: 54,
    rating: 4.9,
    reviews: 412,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=75',
    swatches: [
      { name: 'Matte Obsidian', tone: 'obsidian' },
      { name: 'Sandstone Gold', tone: 'sand' },
      { name: 'Slate Navy', tone: 'navy' },
    ],
    isFlashSale: true,
    stockLeft: 7,
    stockTotal: 50,
    category: 'Electronic Accessories',
    vendorName: 'AudioPeak Official',
    aiSentiment: 99,
    demandTag: 'High Demand',
    location: 'Verified Hub',
  },
  {
    id: 2,
    sku: 'WTC-AF-02',
    title: 'AeroFit Pro AMOLED Smartwatch with SpO2 & GPS Tracking',
    description:
      '1.43-inch crisp AMOLED bezel-less display, dual-band GPS, 5ATM waterproofing, and 14-day endurance battery.',
    price: 64.5,
    originalPrice: 129.0,
    discount: 50,
    rating: 4.8,
    reviews: 289,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=75',
    swatches: [
      { name: 'Graphite Black', tone: 'obsidian' },
      { name: 'Arctic Silver', tone: 'silver' },
    ],
    isFlashSale: true,
    stockLeft: 11,
    stockTotal: 45,
    category: 'Watches & Jewellery',
    vendorName: 'ChronoPulse Lab',
    aiSentiment: 98,
    demandTag: 'Selling Fast',
    location: 'Express Warehouse',
  },
  {
    id: 3,
    sku: 'SPT-VC-03',
    title: 'Veloce Carbon Mesh Running Sneakers — Ultra Breathable',
    description:
      'Featherweight engineered knit upper paired with responsive nitrogen-infused foam midsole for daily road miles.',
    price: 54.0,
    originalPrice: 98.0,
    discount: 45,
    rating: 4.7,
    reviews: 356,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=75',
    swatches: [
      { name: 'Crimson Flare', tone: 'crimson' },
      { name: 'Slate Navy', tone: 'navy' },
      { name: 'Obsidian', tone: 'obsidian' },
    ],
    isFlashSale: true,
    stockLeft: 5,
    stockTotal: 40,
    category: 'Sports & Outdoor',
    vendorName: 'StrideLab Athletics',
    aiSentiment: 97,
    demandTag: 'Selling Fast',
    location: 'Local Dispatch',
  },
  {
    id: 4,
    sku: 'DEV-KC-04',
    title: 'KeyCraft 75% Hot-Swappable Wireless Mechanical Keyboard',
    description:
      'Gasket-mounted aluminum frame with PBT double-shot keycaps, tri-mode 2.4GHz/BT/USB-C connectivity, and tactile switches.',
    price: 58.99,
    originalPrice: 95.0,
    discount: 38,
    rating: 4.9,
    reviews: 194,
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b91a603?w=600&auto=format&fit=crop&q=75',
    swatches: [
      { name: 'Graphite Gray', tone: 'obsidian' },
      { name: 'Chalk White', tone: 'silver' },
    ],
    isFlashSale: true,
    stockLeft: 14,
    stockTotal: 60,
    category: 'Electronic Devices',
    vendorName: 'KeyCraft Studio',
    aiSentiment: 99,
    demandTag: 'Trending',
    location: 'Verified Hub',
  },
  {
    id: 5,
    sku: 'HOM-LM-05',
    title: 'Lumina Minimalist LED Desk Lamp with Qi Wireless Charger',
    description:
      'Flicker-free CRI 95+ stepless dimming bar with integrated 15W Qi wireless charging pad in anodized aluminum.',
    price: 29.99,
    originalPrice: 52.0,
    discount: 42,
    rating: 4.6,
    reviews: 178,
    image: 'https://images.unsplash.com/photo-1507473888900-52e1adad54ac?w=600&auto=format&fit=crop&q=75',
    swatches: [
      { name: 'Warm Chalk', tone: 'sand' },
      { name: 'Charcoal', tone: 'obsidian' },
    ],
    isFlashSale: true,
    stockLeft: 9,
    stockTotal: 35,
    category: 'Home & Lifestyle',
    vendorName: 'NordicNest Living',
    aiSentiment: 96,
    demandTag: 'High Demand',
    location: 'Local Dispatch',
  },
  {
    id: 6,
    sku: 'DEV-HG-06',
    title: 'HyperGlide Ergonomic RGB Gaming Mouse 26,000 DPI',
    description:
      '58g ultra-lightweight shell with optical microswitches rated to 80M clicks and zero-drag PTFE skates.',
    price: 34.5,
    originalPrice: 60.0,
    discount: 43,
    rating: 4.5,
    reviews: 420,
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600&auto=format&fit=crop&q=75',
    swatches: [
      { name: 'Stealth Black', tone: 'obsidian' },
      { name: 'Emerald Accent', tone: 'emerald' },
    ],
    isFlashSale: false,
    stockLeft: 28,
    stockTotal: 60,
    category: 'Electronic Devices',
    vendorName: 'KeyCraft Studio',
    aiSentiment: 97,
    demandTag: 'Trending',
    location: 'Verified Hub',
  },
  {
    id: 7,
    sku: 'MEN-TC-07',
    title: 'Essential Supima Cotton Slim-Fit Crewneck Tee — 2 Pack',
    description:
      '220gsm combed Supima cotton jersey, pre-shrunk tailored cut with reinforced collar ribbing for all-day comfort.',
    price: 22.0,
    originalPrice: 40.0,
    discount: 45,
    rating: 4.4,
    reviews: 215,
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&auto=format&fit=crop&q=75',
    swatches: [
      { name: 'Pure White', tone: 'silver' },
      { name: 'Deep Navy', tone: 'navy' },
      { name: 'Obsidian', tone: 'obsidian' },
    ],
    isFlashSale: false,
    stockLeft: 32,
    stockTotal: 80,
    category: "Men's Fashion",
    vendorName: 'ThreadCraft Basics',
    aiSentiment: 95,
    demandTag: 'High Demand',
    location: 'Local Dispatch',
  },
  {
    id: 8,
    sku: 'WMN-AL-08',
    title: '18K Gold Vermeil Minimalist Pendant Necklace for Women',
    description:
      'Tarnish-resistant 18K gold vermeil layered over recycled sterling silver with adjustable 16-to-18 inch box chain.',
    price: 39.99,
    originalPrice: 75.0,
    discount: 47,
    rating: 4.9,
    reviews: 142,
    image: 'https://images.unsplash.com/photo-1599643478518-17488fbbcd75?w=600&auto=format&fit=crop&q=75',
    swatches: [
      { name: '18K Gold', tone: 'sand' },
      { name: 'Sterling Silver', tone: 'silver' },
    ],
    isFlashSale: false,
    stockLeft: 18,
    stockTotal: 40,
    category: "Women's Fashion",
    vendorName: 'Atelier Lumiere',
    aiSentiment: 99,
    demandTag: 'Trending',
    location: 'Express Warehouse',
  },
  {
    id: 9,
    sku: 'HOM-NB-09',
    title: 'NutriBlend Portable USB-C Smoothie Blender (450ml)',
    description:
      '6-blade stainless vortex motor crushes ice in 25 seconds with leak-proof borosilicate travel jar.',
    price: 24.99,
    originalPrice: 44.0,
    discount: 43,
    rating: 4.6,
    reviews: 164,
    image: 'https://images.unsplash.com/photo-1570222094114-28a9d8894b74?w=600&auto=format&fit=crop&q=75',
    swatches: [
      { name: 'Sage Mint', tone: 'emerald' },
      { name: 'Glacier White', tone: 'silver' },
    ],
    isFlashSale: true,
    stockLeft: 6,
    stockTotal: 30,
    category: 'Home & Lifestyle',
    vendorName: 'NordicNest Living',
    aiSentiment: 96,
    demandTag: 'Selling Fast',
    location: 'Local Dispatch',
  },
  {
    id: 10,
    sku: 'HOM-PW-10',
    title: 'Turkish Combed Cotton Spa Bath Towel Set (4-Piece)',
    description:
      '650 GSM zero-twist Aegean cotton weave engineered for rapid absorption and hotel-grade softness.',
    price: 31.5,
    originalPrice: 54.0,
    discount: 42,
    rating: 4.8,
    reviews: 310,
    image: 'https://images.unsplash.com/photo-1616627781431-23b776aa6a2f?w=600&auto=format&fit=crop&q=75',
    swatches: [
      { name: 'Oatmeal', tone: 'sand' },
      { name: 'Slate', tone: 'navy' },
    ],
    isFlashSale: false,
    stockLeft: 25,
    stockTotal: 50,
    category: 'Home & Lifestyle',
    vendorName: 'PureWeave Home',
    aiSentiment: 98,
    demandTag: 'High Demand',
    location: 'Local Dispatch',
  },
  {
    id: 11,
    sku: 'HLT-VD-11',
    title: 'Botanical Vitamin C + Hyaluronic Glow Serum (50ml)',
    description:
      'Dermatologist-tested 15% L-ascorbic acid stabilized with ferulic acid and triple-weight hyaluronic hydration.',
    price: 26.0,
    originalPrice: 45.0,
    discount: 42,
    rating: 4.7,
    reviews: 274,
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop&q=75',
    swatches: [{ name: 'Amber Glass 50ml', tone: 'sand' }],
    isFlashSale: false,
    stockLeft: 19,
    stockTotal: 45,
    category: 'Health & Beauty',
    vendorName: 'VeraDerma Lab',
    aiSentiment: 98,
    demandTag: 'Trending',
    location: 'Verified Hub',
  },
  {
    id: 12,
    sku: 'AUD-SC-12',
    title: 'SoundCore Mini Pocket Bluetooth 5.3 Waterproof Speaker',
    description:
      'IP67 dustproof and waterproof acoustic cylinder with 18-hour playback and dual-speaker stereo pairing.',
    price: 27.99,
    originalPrice: 49.99,
    discount: 44,
    rating: 4.5,
    reviews: 388,
    image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&auto=format&fit=crop&q=75',
    swatches: [
      { name: 'Cobalt Blue', tone: 'navy' },
      { name: 'Matte Black', tone: 'obsidian' },
      { name: 'Crimson', tone: 'crimson' },
    ],
    isFlashSale: false,
    stockLeft: 21,
    stockTotal: 60,
    category: 'Electronic Accessories',
    vendorName: 'AudioPeak Official',
    aiSentiment: 97,
    demandTag: 'High Demand',
    location: 'Verified Hub',
  },
];

const INITIAL_CATEGORIES = [
  { id: 1, name: 'Electronic Devices', subCategories: ['Smartphones', 'Laptops', 'Mechanical Keyboards', 'Gaming Gear'] },
  { id: 2, name: 'Electronic Accessories', subCategories: ['Wireless Audio', 'Bluetooth Speakers', 'Power Banks', 'Cables'] },
  { id: 3, name: 'Home & Lifestyle', subCategories: ['Smart Lighting', 'Kitchen Appliances', 'Bedding & Bath', 'Minimalist Decor'] },
  { id: 4, name: "Men's Fashion", subCategories: ['Casual Tees', 'Outerwear', 'Sneakers', 'Everyday Accessories'] },
  { id: 5, name: "Women's Fashion", subCategories: ['Activewear', 'Handbags', 'Fine Jewellery', 'Footwear'] },
  { id: 6, name: 'Watches & Jewellery', subCategories: ['Smart Wearables', 'Chronographs', 'Gold Plated', 'Gift Sets'] },
  { id: 7, name: 'Sports & Outdoor', subCategories: ['Running Shoes', 'Fitness Gear', 'Hydration', 'Camping'] },
  { id: 8, name: 'Health & Beauty', subCategories: ['Skincare', 'Grooming', 'Hair Tools', 'Wellness'] },
];

const INITIAL_ORDERS = [
  {
    trackingId: 'TRK-98421',
    itemSummary: 'StudioPro ANC Wireless Over-Ear Headphones',
    vendorName: 'AudioPeak Official',
    vendorCount: 1,
    paymentMethod: 'online',
    subtotal: 49.99,
    shippingCost: 4.99,
    total: 54.98,
    savings: 59.01,
    courier: 'Trusify Express Logistics',
    eta: 'Today, 4:30 PM - 6:00 PM',
    currentStepIndex: 3,
    steps: [
      { title: 'Order Placed', detail: 'Payment verified & AI escrow protection activated', time: 'Nov 24, 10:15 AM' },
      { title: 'Packed by Vendor', detail: 'Quality inspected & sealed by AudioPeak Official', time: 'Nov 24, 04:40 PM' },
      { title: 'In Transit', detail: 'Arrived at Central Sorting Hub — Cleared customs & scan', time: 'Nov 25, 08:20 PM' },
      { title: 'Out for Delivery', detail: 'Courier Hasan R. is 4 stops away from your address', time: 'Nov 26, 09:05 AM' },
    ],
  },
  {
    trackingId: 'TRK-77310',
    itemSummary: 'KeyCraft 75% Wireless Mechanical Keyboard',
    vendorName: 'KeyCraft Studio',
    vendorCount: 1,
    paymentMethod: 'cod',
    subtotal: 58.99,
    shippingCost: 4.99,
    total: 63.98,
    savings: 36.01,
    courier: 'BlueDart Priority Air',
    eta: 'Tomorrow, Nov 27',
    currentStepIndex: 2,
    steps: [
      { title: 'Order Placed', detail: 'Order confirmed with COD buyer protection', time: 'Nov 25, 01:10 PM' },
      { title: 'Packed by Vendor', detail: 'Dispatched from KeyCraft Studio fulfillment desk', time: 'Nov 25, 06:55 PM' },
      { title: 'In Transit', detail: 'Line-haul transit to destination regional hub', time: 'Nov 26, 07:30 AM' },
      { title: 'Out for Delivery', detail: 'Awaiting local courier assignment', time: 'Pending' },
    ],
  },
  {
    trackingId: 'TRK-55109',
    itemSummary: 'Lumina Minimalist LED Desk Lamp',
    vendorName: 'NordicNest Living',
    vendorCount: 1,
    paymentMethod: 'cod',
    subtotal: 29.99,
    shippingCost: 4.99,
    total: 34.98,
    savings: 22.01,
    courier: 'Trusify Standard Courier',
    eta: 'Nov 28, 2026',
    currentStepIndex: 1,
    steps: [
      { title: 'Order Placed', detail: 'Order confirmed and routed to NordicNest Living', time: 'Nov 26, 09:40 AM' },
      { title: 'Packed by Vendor', detail: 'Barcode labeled & awaiting courier pickup', time: 'Nov 26, 12:15 PM' },
      { title: 'In Transit', detail: 'Scheduled for evening hub departure', time: 'Pending' },
      { title: 'Out for Delivery', detail: 'Scheduled upon regional arrival', time: 'Pending' },
    ],
  },
];

/**
 * Seeds or upgrades initial products, categories, and sample tracking orders in MongoDB.
 */
const seedDatabase = async () => {
  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    await Product.insertMany(INITIAL_PRODUCTS);
    console.log(`🌱 Seeded ${INITIAL_PRODUCTS.length} products into MongoDB`);
  } else {
    // Upgrade earlier seeded documents that lack storefront metadata fields
    const needsSync = await Product.exists({ vendorName: { $exists: false } });
    if (needsSync) {
      await Promise.all(
        INITIAL_PRODUCTS.map((item) =>
          Product.updateOne({ id: item.id }, { $set: item }, { upsert: true })
        )
      );
      console.log('🔄 Synchronized storefront product fields in MongoDB');
    }
  }

  const categoryCount = await Category.countDocuments();
  if (categoryCount === 0) {
    await Category.insertMany(INITIAL_CATEGORIES);
    console.log(`🌱 Seeded ${INITIAL_CATEGORIES.length} categories into MongoDB`);
  }

  const orderCount = await Order.countDocuments();
  if (orderCount === 0) {
    await Order.insertMany(INITIAL_ORDERS);
    console.log(`🌱 Seeded ${INITIAL_ORDERS.length} tracking orders into MongoDB`);
  }
};

module.exports = {
  INITIAL_PRODUCTS,
  INITIAL_CATEGORIES,
  INITIAL_ORDERS,
  seedDatabase,
};
