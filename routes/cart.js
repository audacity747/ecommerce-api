const express = require('express');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();
router.use(requireLogin); // every cart route needs login

// View my cart
router.get('/', async (req, res) => {
  const cart = await Cart.findOne({ user: req.user.id }).populate('items.product', 'name price stock');
  const items = cart ? cart.items.filter((item) => item.product) : []; // skip deleted products
  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  res.json({ items, total });
});

// Add to cart
router.post('/', async (req, res) => {
  const { productId, quantity = 1 } = req.body || {};
  if (!productId || !Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({ error: 'Send a productId and a quantity of 1 or more' });
  }

  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const cart = (await Cart.findOne({ user: req.user.id })) || new Cart({ user: req.user.id, items: [] });
  const existing = cart.items.find((item) => item.product.equals(product._id));
  const newQuantity = (existing ? existing.quantity : 0) + quantity;

  if (newQuantity > product.stock) {
    return res.status(400).json({ error: `Only ${product.stock} in stock` });
  }

  if (existing) existing.quantity = newQuantity;
  else cart.items.push({ product: product._id, quantity });

  await cart.save();
  res.json({ message: 'Added to cart', items: cart.items });
});

// Remove from cart
router.delete('/:productId', async (req, res) => {
  await Cart.updateOne(
    { user: req.user.id },
    { $pull: { items: { product: req.params.productId } } }
  );
  res.json({ message: 'Removed from cart' });
});

module.exports = router;