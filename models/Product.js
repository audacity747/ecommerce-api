const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },   // in paise
    stock: { type: Number, required: true, min: 0, default: 0 },
    category: { type: String, default: 'general' },
  },
  { timestamps: true }   // records when it was created and updated
);

module.exports = mongoose.model('Product', productSchema);