const mongoose = require('mongoose');

const swatchSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    tone: { type: String, required: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    sku: { type: String, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, min: 0 },
    discount: { type: Number, min: 0, max: 100, default: 0 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviews: { type: Number, min: 0, default: 0 },
    image: { type: String, required: true },
    swatches: { type: [swatchSchema], default: [] },
    isFlashSale: { type: Boolean, default: false },
    stockLeft: { type: Number, min: 0, default: 20 },
    stockTotal: { type: Number, min: 1, default: 50 },
    category: { type: String, required: true },
    vendorName: { type: String, required: true, default: 'Trusify Verified Store' },
    aiSentiment: { type: Number, min: 0, max: 100, default: 96 },
    demandTag: { type: String, default: 'Trending' },
    location: { type: String, default: 'Verified Hub' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
