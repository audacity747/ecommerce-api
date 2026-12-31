const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

const createToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });

// Sign up
router.post('/signup', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password || String(password).length < 8) {
    return res.status(400).json({ error: 'Name, email and a password of 8+ characters are required' });
  }

  const exists = await User.findOne({ email: String(email).trim().toLowerCase() });
  if (exists) return res.status(409).json({ error: 'Email already registered' });

  const hashed = await bcrypt.hash(String(password), 10);
  const user = await User.create({ name, email, password: hashed });
  res.status(201).json({ token: createToken(user) });
});

// Log in
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: String(email).trim().toLowerCase() });
  const ok = user && (await bcrypt.compare(String(password), user.password));
  if (!ok) return res.status(401).json({ error: 'Wrong email or password' });

  res.json({ token: createToken(user) });
});

module.exports = router;