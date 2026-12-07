const mongoose = require('mongoose');

const returnRequestSchema = new mongoose.Schema(
  {
    subOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubOrder',
      required: true,
      index: true,
    },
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
      default: '',
    },
    trackingNumber: {
      type: String,
      default: '',
      uppercase: true,
    },
    requestType: {
      type: String,
      enum: ['Return', 'Cancellation'],
      default: 'Return',
      index: true,
    },
    reasonCategory: {
      type: String,
      default: 'Quality Issue',
      trim: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['Requested', 'Approved', 'Rejected', 'Completed'],
      default: 'Requested',
      index: true,
    },
    aiRootCauseSummary: {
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

module.exports = mongoose.model('ReturnRequest', returnRequestSchema);
