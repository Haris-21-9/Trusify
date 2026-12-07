const mongoose = require('mongoose');

const tradeInSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    closetItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClosetItem',
      default: null,
    },
    itemTitle: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    originalPrice: {
      type: Number,
      required: true,
      min: 1,
    },
    condition: {
      type: String,
      enum: ['Mint', 'Good', 'Fair', 'Needs Repair'],
      default: 'Good',
    },
    monthsUsed: {
      type: Number,
      default: 6,
      min: 0,
    },
    defectsNote: {
      type: String,
      default: '',
      trim: true,
    },
    aiEstimatedValue: {
      type: Number,
      required: true,
      min: 0,
    },
    valuationConfidence: {
      type: Number,
      default: 91,
      min: 50,
      max: 99,
    },
    valuationBreakdown: {
      type: String,
      default: '',
    },
    upgradeTargetProductId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    upgradeTargetTitle: {
      type: String,
      default: '',
    },
    upgradeTargetPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    netPayableAfterTrade: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['Quoted', 'Submitted', 'Inspecting', 'Approved', 'Completed', 'Rejected'],
      default: 'Submitted',
      index: true,
    },
    isSeeded: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('TradeIn', tradeInSchema);
