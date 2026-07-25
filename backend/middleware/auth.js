const jwt = require('jsonwebtoken');
const { getPool } = require('../config/db');
require('dotenv').config();

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    try {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || '9a4f2c8d3b7a1e5f8c6b2d4e7a9f0c2d3b4a5e6f7c8b9d0e1a2f3c4b5d6e7f8a'
      );
      
      const { id, role, email } = decoded;
      if (email && role) {
        if (role === 'ADMIN') {
          req.user = {
            id: 0,
            role: 'ADMIN',
            name: 'Administrator',
            email: 'admin@genuinereviews.com',
            mobileNumber: '9999999999'
          };
        } else {
          const dbPool = await getPool();
          
          if (role === 'REVIEWER') {
            const [reviewers] = await dbPool.query('SELECT * FROM reviewers WHERE id = ?', [id]);
            if (reviewers.length > 0) {
              const reviewer = reviewers[0];
              req.user = {
                id: reviewer.id,
                role: 'REVIEWER',
                name: reviewer.name,
                email: reviewer.email,
                mobileNumber: reviewer.mobile_number
              };
            }
          } else if (role === 'COMPANY') {
            const [companies] = await dbPool.query('SELECT * FROM companies WHERE id = ?', [id]);
            if (companies.length > 0) {
              const company = companies[0];
              req.user = {
                id: company.id,
                role: 'COMPANY',
                name: company.name,
                email: company.email,
                mobileNumber: company.contact_number
              };
            }
          }
        }
      }
    } catch (err) {
      // Token expired or invalid
    }
  }
  next();
};

module.exports = {
  authMiddleware,
};
