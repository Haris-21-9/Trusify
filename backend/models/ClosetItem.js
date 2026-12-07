const mongoose = require('mongoose');

const closetItemSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    subOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubOrder',
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      default: 'General',
      trim: true,
    },
    brand: {
      type: String,
      default: 'Trusify Verified',
      trim: true,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    purchasePrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    purchasedAt: {
      type: Date,
      default: Date.now,
    },
    condition: {
      type: String,
      enum: ['Mint', 'Good', 'Fair', 'Needs Repair'],
      default: 'Good',
    },
    usageFrequency: {
      type: String,
      enum: ['Daily', 'Weekly', 'Occasional'],
      default: 'Weekly',
    },
    aiCareTip: {
      type: String,
      default: '',
    },
    isSeeded: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ClosetItem', closetItemSchema);
