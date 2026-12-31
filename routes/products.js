const express = require('express');
const Product = require('../models/Product');
const { requireLogin, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Add a product
router.post('/', requireLogin, requireAdmin, async (req, res) => {
  const product = await Product.create(req.body);
  res.status(201).json(product);
});

// List and search products
router.get('/', async (req, res) => {
  const { search, category, minPrice, maxPrice, sort } = req.query;
  const filter = {};

  if (search) {
    // treat symbols like * or ( as ordinary text
    const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.name = { $regex: safe, $options: 'i' }; // 'i' ignores capitals
  }
  if (category) filter.category = String(category);
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice); // at least
    if (maxPrice) filter.price.$lte = Number(maxPrice); // at most
  }

  const sortOptions = { price_asc: 'price', price_desc: '-price', newest: '-createdAt' };

  // send 10 products per page
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 10;

  const products = await Product.find(filter)
    .sort(sortOptions[sort] || '-createdAt')
    .skip((page - 1) * limit)
    .limit(limit);
  const total = await Product.countDocuments(filter);

  res.json({ page, totalPages: Math.ceil(total / limit), total, products });
});

// View one product
router.get('/:id', async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

// Edit a product
router.patch('/:id', requireLogin, requireAdmin, async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    returnDocument: 'after', // send back the updated version
    runValidators: true,     // still apply the model's rules
  });
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

// Delete a product
router.delete('/:id', requireLogin, requireAdmin, async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json({ message: 'Product deleted' });
});

module.exports = router;