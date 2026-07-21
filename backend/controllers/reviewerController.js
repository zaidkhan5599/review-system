const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');

const EMAIL_PATTERN = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const MOBILE_PATTERN = /^[0-9]{10}$/;

// GET /api/reviewers - Fetch all reviewers (Admin Only)
const getAllReviewers = async (req, res) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied. Admin role required.' });
  }

  try {
    const dbPool = await getPool();
    const [rows] = await dbPool.query('SELECT id, name, email, mobile_number FROM reviewers ORDER BY id ASC');

    const reviewers = rows.map(r => ({
      id: r.id,
      name: r.name,
      email: r.email,
      mobileNumber: r.mobile_number
    }));

    return res.json(reviewers);
  } catch (error) {
    console.error('Error fetching reviewers:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /api/reviewers/:id - Fetch single reviewer (Admin Only)
const getReviewerById = async (req, res) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied. Admin role required.' });
  }

  const { id } = req.params;

  try {
    const dbPool = await getPool();
    const [rows] = await dbPool.query('SELECT id, name, email, mobile_number FROM reviewers WHERE id = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Reviewer not found.' });
    }

    const r = rows[0];
    return res.json({
      id: r.id,
      name: r.name,
      email: r.email,
      mobileNumber: r.mobile_number
    });
  } catch (error) {
    console.error('Error fetching reviewer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// PUT /api/reviewers/:id - Update reviewer profile (Admin Only)
const updateReviewer = async (req, res) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied. Admin role required.' });
  }

  const { id } = req.params;
  const { name, email, mobileNumber, password } = req.body;

  if (!name || !name.trim() || !email || !email.trim() || !mobileNumber || !mobileNumber.trim()) {
    return res.status(400).json({ error: 'Name, Email, and Mobile Number are required.' });
  }

  const trimmedName = name.trim();
  const trimmedEmail = email.trim().toLowerCase();
  const trimmedMobile = mobileNumber.trim();

  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  if (!MOBILE_PATTERN.test(trimmedMobile)) {
    return res.status(400).json({ error: 'Mobile number must be exactly 10 digits.' });
  }

  if (password && password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long if provided.' });
  }

  try {
    const dbPool = await getPool();

    // Check existing reviewer
    const [existing] = await dbPool.query('SELECT id FROM reviewers WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Reviewer not found.' });
    }

    // Email uniqueness check (excluding current reviewer)
    const [revByEmail] = await dbPool.query('SELECT id FROM reviewers WHERE email = ? AND id != ?', [trimmedEmail, id]);
    const [compByEmail] = await dbPool.query('SELECT id FROM companies WHERE email = ?', [trimmedEmail]);
    if (revByEmail.length > 0 || compByEmail.length > 0) {
      return res.status(400).json({ error: 'Email is already registered by another account.' });
    }

    // Mobile uniqueness check (excluding current reviewer)
    const [revByMobile] = await dbPool.query('SELECT id FROM reviewers WHERE mobile_number = ? AND id != ?', [trimmedMobile, id]);
    const [compByMobile] = await dbPool.query('SELECT id FROM companies WHERE contact_number = ?', [trimmedMobile]);
    if (revByMobile.length > 0 || compByMobile.length > 0) {
      return res.status(400).json({ error: 'Mobile number is already registered by another account.' });
    }

    if (password && password.trim()) {
      const hashedPassword = await bcrypt.hash(password.trim(), 10);
      await dbPool.query(
        'UPDATE reviewers SET name = ?, email = ?, mobile_number = ?, password = ? WHERE id = ?',
        [trimmedName, trimmedEmail, trimmedMobile, hashedPassword, id]
      );
    } else {
      await dbPool.query(
        'UPDATE reviewers SET name = ?, email = ?, mobile_number = ? WHERE id = ?',
        [trimmedName, trimmedEmail, trimmedMobile, id]
      );
    }

    return res.json({
      message: 'Reviewer profile updated successfully!',
      reviewer: {
        id: parseInt(id, 10),
        name: trimmedName,
        email: trimmedEmail,
        mobileNumber: trimmedMobile
      }
    });
  } catch (error) {
    console.error('Error updating reviewer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// DELETE /api/reviewers/:id - Delete reviewer (Admin Only)
const deleteReviewer = async (req, res) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied. Admin role required.' });
  }

  const { id } = req.params;

  try {
    const dbPool = await getPool();

    const [existing] = await dbPool.query('SELECT id FROM reviewers WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Reviewer not found.' });
    }

    await dbPool.query('DELETE FROM reviewers WHERE id = ?', [id]);

    return res.json({ message: 'Reviewer deleted successfully.' });
  } catch (error) {
    console.error('Error deleting reviewer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getAllReviewers,
  getReviewerById,
  updateReviewer,
  deleteReviewer
};
