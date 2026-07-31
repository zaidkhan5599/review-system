const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');
require('dotenv').config();

const EMAIL_PATTERN = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const MOBILE_PATTERN = /^[0-9]{10}$/;

const generateToken = (payload) => {
  const secret = process.env.JWT_SECRET || '9a4f2c8d3b7a1e5f8c6b2d4e7a9f0c2d3b4a5e6f7c8b9d0e1a2f3c4b5d6e7f8a';
  const expiration = parseInt(process.env.JWT_EXPIRATION || '86400000', 10);
  return jwt.sign(payload, secret, { expiresIn: expiration / 1000 });
};

const verifyPassword = async (rawPassword, hashedPassword) => {
  if (!rawPassword || !hashedPassword) return false;
  // If stored password looks like BCrypt ($2a$, $2b$, or $2y$)
  if (hashedPassword.startsWith('$2a$') || hashedPassword.startsWith('$2b$') || hashedPassword.startsWith('$2y$')) {
    return await bcrypt.compare(rawPassword, hashedPassword);
  }
  // Fallback to plain-text
  return rawPassword === hashedPassword;
};

// POST /api/auth/login
const login = async (req, res) => {
  const { identifier, password } = req.body;
  if (!identifier || !identifier.trim() || !password || !password.trim()) {
    return res.status(400).json({ error: 'Email/Mobile and Password are required.' });
  }

  const trimmedIdentifier = identifier.trim();

  // 1. Check Hardcoded Admin
  if (trimmedIdentifier.toLowerCase() === 'admin@genuinereviews.com' || trimmedIdentifier === '9999999999') {
    if (password === 'adminpassword') {
      const payload = {
        id: 0,
        role: 'ADMIN',
        name: 'Administrator',
        email: 'admin@genuinereviews.com',
        mobileNumber: '9999999999'
      };
      const token = generateToken({ id: 0, role: 'ADMIN', email: 'admin@genuinereviews.com' });
      return res.json({ ...payload, token });
    } else {
      return res.status(401).json({ error: 'Invalid email/mobile number or password.' });
    }
  }

  const dbPool = await getPool();

  try {
    // 2. Check Reviewers Table (query using snake_case column: mobile_number)
    const [reviewers] = await dbPool.query(
      'SELECT * FROM reviewers WHERE email = ? OR mobile_number = ?',
      [trimmedIdentifier, trimmedIdentifier]
    );

    if (reviewers.length > 0) {
      const reviewer = reviewers[0];
      const isMatch = await verifyPassword(password, reviewer.password);
      if (isMatch) {
        const payload = {
          id: reviewer.id,
          role: 'REVIEWER',
          name: reviewer.name,
          email: reviewer.email,
          mobileNumber: reviewer.mobile_number
        };
        const token = generateToken({ id: reviewer.id, role: 'REVIEWER', email: reviewer.email });
        return res.json({ ...payload, token });
      }
    }

    // 3. Check Companies Table (query using snake_case column: contact_number)
    const [companies] = await dbPool.query(
      'SELECT * FROM companies WHERE email = ? OR contact_number = ?',
      [trimmedIdentifier, trimmedIdentifier]
    );

    if (companies.length > 0) {
      const company = companies[0];
      const isMatch = await verifyPassword(password, company.password);
      if (isMatch) {
        const payload = {
          id: company.id,
          role: 'COMPANY',
          name: company.name,
          email: company.email,
          mobileNumber: company.contact_number // Map contact_number to mobileNumber
        };
        const token = generateToken({ id: company.id, role: 'COMPANY', email: company.email });
        return res.json({ ...payload, token });
      }
    }

    return res.status(401).json({ error: 'Invalid email/mobile number or password.' });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/auth/logout
const logout = (req, res) => {
  return res.json({ message: 'Logged out successfully' });
};

// GET /api/auth/me
const me = (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  // Return user info, omitting token
  return res.json({
    role: req.user.role,
    id: req.user.id,
    name: req.user.name,
    email: req.user.email,
    mobileNumber: req.user.mobileNumber,
    token: null
  });
};

// POST /api/auth/register/reviewer
const registerReviewer = async (req, res) => {
  const { name, email, mobileNumber, password } = req.body;

  if (!name || !name.trim() || !email || !email.trim() || !mobileNumber || !mobileNumber.trim() || !password) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const trimmedEmail = email.trim();
  const trimmedMobile = mobileNumber.trim();
  const trimmedName = name.trim();

  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (!MOBILE_PATTERN.test(trimmedMobile)) {
    return res.status(400).json({ error: 'Mobile number must be exactly 10 digits.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const dbPool = await getPool();

  try {
    // Unique email check across both tables
    const [revByEmail] = await dbPool.query('SELECT id FROM reviewers WHERE email = ?', [trimmedEmail]);
    const [compByEmail] = await dbPool.query('SELECT id FROM companies WHERE email = ?', [trimmedEmail]);
    if (revByEmail.length > 0 || compByEmail.length > 0) {
      return res.status(400).json({ error: 'Email is already registered.' });
    }

    // Unique mobile check across both tables (using mobile_number / contact_number)
    const [revByMobile] = await dbPool.query('SELECT id FROM reviewers WHERE mobile_number = ?', [trimmedMobile]);
    const [compByMobile] = await dbPool.query('SELECT id FROM companies WHERE contact_number = ?', [trimmedMobile]);
    if (revByMobile.length > 0 || compByMobile.length > 0) {
      return res.status(400).json({ error: 'Mobile number is already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await dbPool.query(
      'INSERT INTO reviewers (name, email, mobile_number, password) VALUES (?, ?, ?, ?)',
      [trimmedName, trimmedEmail.toLowerCase(), trimmedMobile, hashedPassword]
    );

    return res.json({ message: 'Reviewer registered successfully!' });
  } catch (error) {
    console.error('Register reviewer error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/auth/register/company
const registerCompany = async (req, res) => {
  const { name, logo, state, city, location, contactNumber, email, password, localStreet, youtube, instagram, facebook, whatsapp, beforeImage, afterImage } = req.body;

  if (
    !name || !name.trim() ||
    !state || !state.trim() ||
    !city || !city.trim() ||
    !location || !location.trim() ||
    !localStreet || !localStreet.trim() ||
    !contactNumber || !contactNumber.trim() ||
    !email || !email.trim() ||
    !password
  ) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const trimmedEmail = email.trim();
  const trimmedContact = contactNumber.trim();
  const trimmedName = name.trim();
  const trimmedLogo = logo ? logo.trim() : '';
  const trimmedLocalStreet = localStreet.trim();

  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  const digitsOnly = trimmedContact.replace(/[^0-9]/g, '');
  if (digitsOnly.length < 10) {
    return res.status(400).json({ error: 'Contact number must contain at least 10 digits.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const dbPool = await getPool();

  try {
    // Unique email check across both tables
    const [revByEmail] = await dbPool.query('SELECT id FROM reviewers WHERE email = ?', [trimmedEmail]);
    const [compByEmail] = await dbPool.query('SELECT id FROM companies WHERE email = ?', [trimmedEmail]);
    if (revByEmail.length > 0 || compByEmail.length > 0) {
      return res.status(400).json({ error: 'Email is already registered.' });
    }

    // Unique mobile check across both tables (using mobile_number / contact_number)
    const [revByMobile] = await dbPool.query('SELECT id FROM reviewers WHERE mobile_number = ?', [trimmedContact]);
    const [compByMobile] = await dbPool.query('SELECT id FROM companies WHERE contact_number = ?', [trimmedContact]);
    if (revByMobile.length > 0 || compByMobile.length > 0) {
      return res.status(400).json({ error: 'Contact number is already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Destructure promoVideo from request body
    const { promoVideo } = req.body;

    await dbPool.query(
      'INSERT INTO companies (name, logo, state, city, location, contact_number, email, password, local_street, youtube, instagram, facebook, whatsapp, before_image, after_image, promo_video) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        trimmedName,
        trimmedLogo,
        state.trim(),
        city.trim(),
        location.trim(),
        trimmedContact,
        trimmedEmail.toLowerCase(),
        hashedPassword,
        trimmedLocalStreet,
        youtube || '',
        instagram || '',
        facebook || '',
        whatsapp || '',
        beforeImage || '',
        afterImage || '',
        promoVideo || ''
      ]
    );

    return res.json({ message: 'Company registered successfully!' });
  } catch (error) {
    console.error('Register company error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// PUT /api/auth/profile
const updateProfile = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const { name, mobileNumber, password } = req.body;
  const dbPool = await getPool();

  try {
    if (req.user.role === 'REVIEWER') {
      const [reviewers] = await dbPool.query('SELECT * FROM reviewers WHERE id = ?', [req.user.id]);
      if (reviewers.length === 0) {
        return res.status(404).json({ error: 'Reviewer not found.' });
      }

      const reviewer = reviewers[0];
      const updateName = name && name.trim() ? name.trim() : reviewer.name;
      const updateMobile = mobileNumber && mobileNumber.trim() ? mobileNumber.trim() : reviewer.mobile_number;

      if (!MOBILE_PATTERN.test(updateMobile)) {
        return res.status(400).json({ error: 'Mobile number must be exactly 10 digits.' });
      }

      if (updateMobile !== reviewer.mobile_number) {
        const [revByMobile] = await dbPool.query('SELECT id FROM reviewers WHERE mobile_number = ? AND id != ?', [updateMobile, req.user.id]);
        const [compByMobile] = await dbPool.query('SELECT id FROM companies WHERE contact_number = ?', [updateMobile]);
        if (revByMobile.length > 0 || compByMobile.length > 0) {
          return res.status(400).json({ error: 'Mobile number is already registered by another account.' });
        }
      }

      let updatePass = reviewer.password;
      if (password && password.trim()) {
        if (password.length < 6) {
          return res.status(400).json({ error: 'Password must be at least 6 characters.' });
        }
        updatePass = await bcrypt.hash(password.trim(), 10);
      }

      // Email is strictly non-editable (remains reviewer.email)
      await dbPool.query(
        'UPDATE reviewers SET name = ?, mobile_number = ?, password = ? WHERE id = ?',
        [updateName, updateMobile, updatePass, req.user.id]
      );

      const payload = {
        id: req.user.id,
        role: 'REVIEWER',
        name: updateName,
        email: reviewer.email,
        mobileNumber: updateMobile
      };
      const token = generateToken({ id: reviewer.id, role: 'REVIEWER', email: reviewer.email });
      return res.json({ ...payload, token, message: 'Profile updated successfully!' });
    } else if (req.user.role === 'COMPANY') {
      const { logo, state, city, location, contactNumber, localStreet, youtube, instagram, facebook, whatsapp, beforeImage, afterImage, promoVideo, description, extraVideo1, extraVideo2, extraVideo3 } = req.body;
      const [companies] = await dbPool.query('SELECT * FROM companies WHERE id = ?', [req.user.id]);
      if (companies.length === 0) {
        return res.status(404).json({ error: 'Company not found.' });
      }

      const company = companies[0];
      const updateName = name && name.trim() ? name.trim() : company.name;
      const updateLogo = logo !== undefined ? logo : company.logo;
      const updateState = state && state.trim() ? state.trim() : company.state;
      const updateCity = city && city.trim() ? city.trim() : company.city;
      const updateLoc = location && location.trim() ? location.trim() : company.location;
      const updateLocStreet = localStreet && localStreet.trim() ? localStreet.trim() : company.local_street;
      const updateContact = (contactNumber || mobileNumber) ? (contactNumber || mobileNumber).trim() : company.contact_number;

      const updateYoutube = youtube !== undefined ? youtube.trim() : company.youtube;
      const updateInstagram = instagram !== undefined ? instagram.trim() : company.instagram;
      const updateFacebook = facebook !== undefined ? facebook.trim() : company.facebook;
      const updateWhatsapp = whatsapp !== undefined ? whatsapp.trim() : company.whatsapp;
      const updateBeforeImage = beforeImage !== undefined ? beforeImage.trim() : company.before_image;
      const updateAfterImage = afterImage !== undefined ? afterImage.trim() : company.after_image;
      const updatePromoVideo = promoVideo !== undefined ? promoVideo.trim() : company.promo_video;
      const updateDescription = description !== undefined ? description.trim() : company.description;
      const updateExtraVideo1 = extraVideo1 !== undefined ? extraVideo1.trim() : company.extra_video_1;
      const updateExtraVideo2 = extraVideo2 !== undefined ? extraVideo2.trim() : company.extra_video_2;
      const updateExtraVideo3 = extraVideo3 !== undefined ? extraVideo3.trim() : company.extra_video_3;

      let updatePass = company.password;
      if (password && password.trim()) {
        if (password.length < 6) {
          return res.status(400).json({ error: 'Password must be at least 6 characters.' });
        }
        updatePass = await bcrypt.hash(password.trim(), 10);
      }

      // Email is strictly non-editable (remains company.email)
      await dbPool.query(
        'UPDATE companies SET name = ?, logo = ?, state = ?, city = ?, location = ?, contact_number = ?, password = ?, local_street = ?, youtube = ?, instagram = ?, facebook = ?, whatsapp = ?, before_image = ?, after_image = ?, promo_video = ?, description = ?, extra_video_1 = ?, extra_video_2 = ?, extra_video_3 = ? WHERE id = ?',
        [updateName, updateLogo, updateState, updateCity, updateLoc, updateContact, updatePass, updateLocStreet, updateYoutube, updateInstagram, updateFacebook, updateWhatsapp, updateBeforeImage, updateAfterImage, updatePromoVideo, updateDescription, updateExtraVideo1, updateExtraVideo2, updateExtraVideo3, req.user.id]
      );

      const payload = {
        id: req.user.id,
        role: 'COMPANY',
        name: updateName,
        email: company.email,
        mobileNumber: updateContact
      };
      const token = generateToken({ id: company.id, role: 'COMPANY', email: company.email });
      return res.json({ ...payload, token, message: 'Profile updated successfully!' });
    } else {
      return res.status(400).json({ error: 'Invalid user role for self profile update.' });
    }
  } catch (error) {
    console.error('Error updating profile:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  login,
  logout,
  me,
  registerReviewer,
  registerCompany,
  updateProfile
};
