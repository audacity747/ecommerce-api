const express = require('express');
const Product = require('../models/Product');
const { requireLogin, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Add a product
router.post('/', requireLogin, requireAdmin, async (req, res) => {
  const product = await Product.create(req.body);
  res.status(201).json(product);
});

// List all products
router.get('/', async (req, res) => {
  const products = await Product.find();
  res.json(products);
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