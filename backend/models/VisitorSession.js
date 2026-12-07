const mongoose = require('mongoose');

const visitorSessionSchema = new mongoose.Schema(
  {
    visitorKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    visitCount: {
      type: Number,
      default: 1,
      min: 1,
    },
    isFirstTimeVisitor: {
      type: Boolean,
      default: true,
      index: true,
    },
    firstVisitedAt: {
      type: Date,
      default: Date.now,
    },
    lastVisitedAt: {
      type: Date,
      default: Date.now,
    },
    landingPage: {
      type: String,
      default: '/',
      trim: true,
    },
    deviceType: {
      type: String,
      enum: ['Desktop', 'Mobile', 'Tablet'],
      default: 'Desktop',
    },
    city: {
      type: String,
      default: 'Lahore',
      trim: true,
    },
    convertedToOrder: {
      type: Boolean,
      default: false,
    },
    isSeeded: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('VisitorSession', visitorSessionSchema);
