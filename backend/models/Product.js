const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller reference is required'],
      index: true,
    },
    sellerName: {
      type: String,
      required: true,
      trim: true,
    },
    sku: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      index: true,
    },
    subCategory: {
      type: String,
      trim: true,
      default: '',
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: 0,
    },
    originalPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    discountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 95,
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    soldCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    imageUrl: {
      type: String,
      default: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
    },
    images: {
      type: [String],
      default: [],
    },
    isFlashSale: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    demandPrediction: {
      predictedNext30Days: { type: Number, default: 25 },
      confidenceScore: { type: Number, default: 88 },
      trend: {
        type: String,
        enum: ['Surging', 'Steady', 'Cooling'],
        default: 'Steady',
      },
      recommendedRestock: { type: Number, default: 15 },
    },
    longevityPrediction: {
      longevityScore: { type: Number, default: 84, min: 0, max: 100 },
      expectedLifespanMonths: { type: Number, default: 24, min: 1 },
      marketRelevanceTrend: {
        type: String,
        enum: ['Rising', 'Sustained', 'Maturing', 'Phasing Out'],
        default: 'Sustained',
      },
      careAndUpgradeTip: {
        type: String,
        default: 'Maintain regular care to preserve high resale and trade-in value.',
      },
    },
    isSeeded: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
