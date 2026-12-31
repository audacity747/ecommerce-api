const express = require('express');
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();
router.use(requireLogin);

// Checkout: cart becomes an order
router.post('/checkout', async (req, res) => {
  let order;
  let problem;

  // A transaction: either every change is saved, or none are
  await mongoose.connection.transaction(async (session) => {
    problem = null;
    const cart = await Cart.findOne({ user: req.user.id }).session(session).populate('items.product');
    const items = cart ? cart.items.filter((item) => item.product) : [];
    if (items.length === 0) {
      problem = 'Your cart is empty';
      return;
    }

    for (const { product, quantity } of items) {
      // reduce stock only if enough is left
      const result = await Product.updateOne(
        { _id: product._id, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { session }
      );
      if (result.modifiedCount === 0) {
        problem = `Not enough stock for ${product.name}`;
        throw new Error(problem); // undoes earlier changes
      }
    }

    const lines = items.map(({ product, quantity }) => ({
      product: product._id, name: product.name, price: product.price, quantity,
    }));
    const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);

    [order] = await Order.create([{ user: req.user.id, items: lines, total }], { session });
    await Cart.deleteOne({ _id: cart._id }, { session });
  }).catch((err) => {
    if (!problem) throw err;
  });

  if (problem) return res.status(400).json({ error: problem });
  res.status(201).json(order);
});

// Pretend payment
router.post('/:id/pay', async (req, res) => {
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id, status: 'pending' },
    { status: 'paid' },
    { returnDocument: 'after' }
  );
  if (!order) return res.status(404).json({ error: 'No pending order found' });
  res.json(order);
});

// My order history
router.get('/', async (req, res) => {
  const orders = await Order.find({ user: req.user.id }).sort('-createdAt');
  res.json(orders);
});

module.exports = router;