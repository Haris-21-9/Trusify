const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    subOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubOrder',
    },
    rating: {
      type: Number,
      required: [true, 'Rating between 1 and 5 is required'],
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      trim: true,
    },
    reviewType: {
      type: String,
      enum: ['text', 'audio'],
      default: 'text',
    },
    audioUrl: {
      type: String,
      default: '',
    },
    audioDurationSec: {
      type: Number,
      default: 0,
      min: 0,
    },
    transcript: {
      type: String,
      default: '',
      trim: true,
    },
    emotionTag: {
      type: String,
      enum: ['Delighted', 'Satisfied', 'Neutral', 'Frustrated', 'Quality Concern'],
      required: true,
    },
    sentimentScoreDelta: {
      type: Number,
      default: 0,
    },
    isFlaggedAlert: {
      type: Boolean,
      default: false,
      index: true,
    },
    alertReason: {
      type: String,
      default: '',
    },
    matchedKeywords: {
      type: [String],
      default: [],
    },
    adminReviewed: {
      type: Boolean,
      default: false,
    },
    sellerReply: {
      type: String,
      default: '',
      trim: true,
    },
    repliedAt: {
      type: Date,
      default: null,
    },
    isSeeded: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Review', reviewSchema);
