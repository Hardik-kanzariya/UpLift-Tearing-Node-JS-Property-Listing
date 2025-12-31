// middleware/auth.utils.js
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

// 1 Create JWT token
const createToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

// 2 Send token in HttpOnly cookie
const sendToken = (userId, res) => {
  const token = createToken(userId);
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production', // only https in prod
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });
  return token; // optional if you want to send in JSON too
};

// 3 Verify token middleware
const verifyToken = async (req, res, next) => {
  try {
    // 1. Check token in Authorization header or cookie
    const authHeader = req.headers['authorization'];
    const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : req.cookies.token;

    if (!token) {
      return res.status(403).json({ message: 'No token provided' });
    }

    // 2. Verify JWT
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Find user in DB
    const user = await User.findById(payload.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // 4. Attach user to request object
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// 4 Role-based authorization middleware
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    // console.log("User Role:", req.user.role);
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied: insufficient permissions' });
    }
    next();
  };
};

module.exports = {
  createToken,
  sendToken,
  verifyToken,
  authorizeRoles
};
