const mongoose = require('mongoose');

const subOrderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    title: { type: String, required: true },
    sku: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, default: 0, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, default: '' },
  },
  { _id: false }
);

const timelineEventSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    courierName: { type: String, default: 'Trusify Fulfillment' },
    location: { type: String, default: 'Seller Warehouse' },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const subOrderSchema = new mongoose.Schema(
  {
    masterOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MasterOrder',
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sellerName: {
      type: String,
      required: true,
    },
    items: {
      type: [subOrderItemSchema],
      validate: [(val) => val.length > 0, 'SubOrder must contain at least one item'],
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    commissionRate: {
      type: Number,
      default: 0.10,
      min: 0,
      max: 1,
    },
    commissionDeducted: {
      type: Number,
      required: true,
      min: 0,
    },
    sellerNetEarning: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['Pending', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Returned'],
      default: 'Pending',
      index: true,
    },
    courierName: {
      type: String,
      enum: ['Pending Assignment', 'TCS', 'Leopards', 'DHL', 'FedEx'],
      default: 'Pending Assignment',
    },
    trackingNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      index: true,
    },
    tcsConsignmentNumber: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    tcsTraceId: {
      type: String,
      trim: true,
      default: '',
    },
    tcsServiceCode: {
      type: String,
      trim: true,
      default: 'O',
    },
    tcsCostCenterCode: {
      type: String,
      trim: true,
      default: '',
    },
    tcsCurrentStatus: {
      type: String,
      trim: true,
      default: '',
    },
    tcsWeightKg: {
      type: Number,
      default: 0.5,
      min: 0.5,
    },
    tcsPieces: {
      type: Number,
      default: 1,
      min: 1,
    },
    tcsFragile: {
      type: Boolean,
      default: false,
    },
    tcsMode: {
      type: String,
      enum: ['live', 'sandbox-fallback', ''],
      default: '',
    },
    tcsBookedAt: {
      type: Date,
      default: null,
    },
    tcsCheckpoints: {
      type: [
        {
          consignmentno: { type: String, default: '' },
          datetime: { type: String, default: '' },
          recievedby: { type: String, default: null },
          status: { type: String, default: '' },
        },
      ],
      default: [],
    },
    tcsReverseCn: {
      type: String,
      trim: true,
      default: '',
    },
    tcsReverseBookedAt: {
      type: Date,
      default: null,
    },
    payoutStatus: {
      type: String,
      enum: ['Pending', 'Settled'],
      default: 'Pending',
    },
    returnRequested: {
      type: Boolean,
      default: false,
    },
    returnReason: {
      type: String,
      default: '',
    },
    returnCategory: {
      type: String,
      default: '',
    },
    returnStatus: {
      type: String,
      enum: ['None', 'Requested', 'Approved', 'Rejected', 'Completed'],
      default: 'None',
    },
    cancellationReason: {
      type: String,
      default: '',
    },
    cancellationCategory: {
      type: String,
      default: '',
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    timeline: {
      type: [timelineEventSchema],
      default: [],
    },
    isSeeded: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SubOrder', subOrderSchema);
