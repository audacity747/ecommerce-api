const jwt = require('jsonwebtoken');

// Is the user logged in?
const requireLogin = (req, res, next) => {
  const token = (req.headers.authorization || '').split(' ')[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next(); // allowed, carry on
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
};

// Is the user an admin?
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admins only' });
  }
  next();
};

module.exports = { requireLogin, requireAdmin };