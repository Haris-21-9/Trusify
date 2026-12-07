const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    name: { type: String, required: true, unique: true, trim: true },
    subCategories: { type: [String], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Category', categorySchema);
