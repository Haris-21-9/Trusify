const mongoose = require('mongoose');

const trackingStepSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    detail: { type: String, required: true },
    time: { type: String, required: true },
  },
  { _id: false }
);

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: Number, required: true },
    title: { type: String, required: true },
    price: { type: Number, required: true },
    originalPrice: { type: Number },
    quantity: { type: Number, required: true, min: 1 },
    vendorName: { type: String, required: true },
    image: { type: String },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    trackingId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    itemSummary: { type: String, required: true },
    vendorName: { type: String, required: true },
    vendorCount: { type: Number, default: 1 },
    items: { type: [orderItemSchema], default: [] },
    paymentMethod: { type: String, enum: ['cod', 'online'], default: 'cod' },
    subtotal: { type: Number, default: 0 },
    shippingCost: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    savings: { type: Number, default: 0 },
    courier: { type: String, default: 'Trusify Express Logistics' },
    eta: { type: String, default: '2 - 3 Business Days' },
    currentStepIndex: { type: Number, default: 0, min: 0, max: 3 },
    steps: { type: [trackingStepSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
