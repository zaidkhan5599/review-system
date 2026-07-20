const jwt = require('jsonwebtoken');
require('dotenv').config();

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    try {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || '9a4f2c8d3b7a1e5f8c6b2d4e7a9f0c2d3b4a5e6f7c8b9d0e1a2f3c4b5d6e7f8a'
      );
      req.user = decoded; // { id, role, name, email, mobileNumber }
    } catch (err) {
      // Token expired or invalid
    }
  }
  next();
};

module.exports = {
  authMiddleware,
};
