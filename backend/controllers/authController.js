const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');
const { sendOtpEmail } = require('../utils/mailer');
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
        if (!reviewer.verified || reviewer.verified === 0 || reviewer.verified === '0' || reviewer.verified === false) {
          try {
            const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
            const purpose = 'SIGNUP_VERIFICATION';
            await dbPool.query('DELETE FROM otps WHERE email = ? AND purpose = ?', [reviewer.email.toLowerCase(), purpose]);
            await dbPool.query(
              'INSERT INTO otps (email, otp, purpose, expires_at) VALUES (?, ?, ?, ?)',
              [reviewer.email.toLowerCase(), otpCode, purpose, Date.now() + 10 * 60 * 1000]
            );
            await sendOtpEmail(reviewer.email.toLowerCase(), otpCode, purpose);
          } catch (otpErr) {
            console.warn('Could not auto-send OTP on unverified login:', otpErr.message);
          }

          return res.status(403).json({ 
            error: 'Your email is not verified. A new OTP has been sent to your email.', 
            email: reviewer.email, 
            role: 'REVIEWER', 
            unverified: true 
          });
        }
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
        if (!company.verified || company.verified === 0 || company.verified === '0' || company.verified === false) {
          try {
            const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
            const purpose = 'SIGNUP_VERIFICATION';
            await dbPool.query('DELETE FROM otps WHERE email = ? AND purpose = ?', [company.email.toLowerCase(), purpose]);
            await dbPool.query(
              'INSERT INTO otps (email, otp, purpose, expires_at) VALUES (?, ?, ?, ?)',
              [company.email.toLowerCase(), otpCode, purpose, Date.now() + 10 * 60 * 1000]
            );
            await sendOtpEmail(company.email.toLowerCase(), otpCode, purpose);
          } catch (otpErr) {
            console.warn('Could not auto-send OTP on unverified login:', otpErr.message);
          }

          return res.status(403).json({ 
            error: 'Your email is not verified. A new OTP has been sent to your email.', 
            email: company.email, 
            role: 'COMPANY', 
            unverified: true 
          });
        }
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
      'INSERT INTO reviewers (name, email, mobile_number, password, verified) VALUES (?, ?, ?, ?, ?)',
      [trimmedName, trimmedEmail.toLowerCase(), trimmedMobile, hashedPassword, false]
    );

    // Generate and send OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const purpose = 'SIGNUP_VERIFICATION';
    await dbPool.query('DELETE FROM otps WHERE email = ? AND purpose = ?', [trimmedEmail.toLowerCase(), purpose]);
    await dbPool.query(
      'INSERT INTO otps (email, otp, purpose, expires_at) VALUES (?, ?, ?, ?)',
      [trimmedEmail.toLowerCase(), otpCode, purpose, Date.now() + 10 * 60 * 1000]
    );
    await sendOtpEmail(trimmedEmail.toLowerCase(), otpCode, purpose);

    return res.json({ 
      message: 'Reviewer registered successfully! An OTP has been sent to your email for verification.',
      email: trimmedEmail.toLowerCase(),
      role: 'reviewer'
    });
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
      'INSERT INTO companies (name, logo, state, city, location, contact_number, email, password, local_street, youtube, instagram, facebook, whatsapp, before_image, after_image, promo_video, verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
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
        promoVideo || '',
        false
      ]
    );

    // Generate and send OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const purpose = 'SIGNUP_VERIFICATION';
    await dbPool.query('DELETE FROM otps WHERE email = ? AND purpose = ?', [trimmedEmail.toLowerCase(), purpose]);
    await dbPool.query(
      'INSERT INTO otps (email, otp, purpose, expires_at) VALUES (?, ?, ?, ?)',
      [trimmedEmail.toLowerCase(), otpCode, purpose, Date.now() + 10 * 60 * 1000]
    );
    await sendOtpEmail(trimmedEmail.toLowerCase(), otpCode, purpose);

    return res.json({ 
      message: 'Company registered successfully! An OTP has been sent to your email for verification.',
      email: trimmedEmail.toLowerCase(),
      role: 'company'
    });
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

// POST /api/auth/verify-otp
const verifyOtp = async (req, res) => {
  const { email, otp, role } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ error: 'Email and OTP are required.' });
  }
  const dbPool = await getPool();
  try {
    const purpose = 'SIGNUP_VERIFICATION';
    const [otps] = await dbPool.query(
      'SELECT * FROM otps WHERE email = ? AND otp = ? AND purpose = ?',
      [email.trim().toLowerCase(), otp.trim(), purpose]
    );
    if (otps.length === 0) {
      return res.status(400).json({ error: 'Invalid OTP code. Please try again.' });
    }
    const otpRecord = otps[0];
    if (BigInt(otpRecord.expires_at) < BigInt(Date.now())) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }
    
    // OTP is valid! Mark user as verified
    let targetTable = (role && role.toUpperCase() === 'COMPANY') ? 'companies' : 'reviewers';
    if (!role) {
      const [revs] = await dbPool.query('SELECT id FROM reviewers WHERE email = ?', [email.trim().toLowerCase()]);
      if (revs.length === 0) {
        targetTable = 'companies';
      }
    }
    await dbPool.query(
      `UPDATE ${targetTable} SET verified = ? WHERE email = ?`,
      [true, email.trim().toLowerCase()]
    );

    // Fetch the updated user details to generate token
    const [users] = await dbPool.query(
      `SELECT * FROM ${targetTable} WHERE email = ?`,
      [email.trim().toLowerCase()]
    );
    if (users.length === 0) {
      return res.status(404).json({ error: 'User account not found.' });
    }
    const user = users[0];
    
    // Delete the verified OTP
    await dbPool.query(
      'DELETE FROM otps WHERE id = ?',
      [otpRecord.id]
    );

    // Generate JWT token
    const roleString = targetTable === 'companies' ? 'COMPANY' : 'REVIEWER';
    const mobileKey = roleString === 'COMPANY' ? 'contact_number' : 'mobile_number';
    const payload = {
      id: user.id,
      role: roleString,
      name: user.name,
      email: user.email,
      mobileNumber: user[mobileKey]
    };
    const token = generateToken({ id: user.id, role: roleString, email: user.email });

    return res.json({ 
      message: 'Account verified successfully! Logging you in...',
      ...payload,
      token
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/auth/resend-otp
const resendOtp = async (req, res) => {
  const { email, role } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email is required.' });
  }
  const dbPool = await getPool();
  try {
    // Generate new OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const purpose = 'SIGNUP_VERIFICATION';
    
    // Delete old OTPs first
    await dbPool.query('DELETE FROM otps WHERE email = ? AND purpose = ?', [email.trim().toLowerCase(), purpose]);
    
    // Save new OTP
    await dbPool.query(
      'INSERT INTO otps (email, otp, purpose, expires_at) VALUES (?, ?, ?, ?)',
      [email.trim().toLowerCase(), otpCode, purpose, Date.now() + 10 * 60 * 1000]
    );
    
    // Send email
    await sendOtpEmail(email.trim().toLowerCase(), otpCode, purpose);
    
    return res.json({ message: 'A new OTP has been sent to your email.' });
  } catch (error) {
    console.error('Resend OTP error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!email || !email.trim()) {
    return res.status(400).json({ error: 'Email is required.' });
  }
  const trimmedEmail = email.trim().toLowerCase();
  const dbPool = await getPool();
  try {
    // Find email in reviewers or companies
    const [reviewers] = await dbPool.query('SELECT id FROM reviewers WHERE email = ?', [trimmedEmail]);
    const [companies] = await dbPool.query('SELECT id FROM companies WHERE email = ?', [trimmedEmail]);
    
    if (reviewers.length === 0 && companies.length === 0) {
      return res.status(404).json({ error: 'No account registered with this email address.' });
    }
    
    // Generate OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const purpose = 'PASSWORD_RESET';
    
    // Delete old reset OTPs
    await dbPool.query('DELETE FROM otps WHERE email = ? AND purpose = ?', [trimmedEmail, purpose]);
    
    // Save OTP
    await dbPool.query(
      'INSERT INTO otps (email, otp, purpose, expires_at) VALUES (?, ?, ?, ?)',
      [trimmedEmail, otpCode, purpose, Date.now() + 10 * 60 * 1000]
    );
    
    // Send email
    await sendOtpEmail(trimmedEmail, otpCode, purpose);
    
    return res.json({ message: 'Password reset OTP has been sent to your email.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) {
    return res.status(400).json({ error: 'Email, OTP, and New Password are required.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  const trimmedEmail = email.trim().toLowerCase();
  const dbPool = await getPool();
  try {
    const purpose = 'PASSWORD_RESET';
    const [otps] = await dbPool.query(
      'SELECT * FROM otps WHERE email = ? AND otp = ? AND purpose = ?',
      [trimmedEmail, otp.trim(), purpose]
    );
    if (otps.length === 0) {
      return res.status(400).json({ error: 'Invalid OTP code. Please try again.' });
    }
    const otpRecord = otps[0];
    if (BigInt(otpRecord.expires_at) < BigInt(Date.now())) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }
    
    // OTP is valid! Find role of account
    const [reviewers] = await dbPool.query('SELECT id FROM reviewers WHERE email = ?', [trimmedEmail]);
    const [companies] = await dbPool.query('SELECT id FROM companies WHERE email = ?', [trimmedEmail]);
    
    let targetTable = '';
    if (reviewers.length > 0) {
      targetTable = 'reviewers';
    } else if (companies.length > 0) {
      targetTable = 'companies';
    } else {
      return res.status(404).json({ error: 'Account not found.' });
    }
    
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // Update password (and also auto-verify just in case they were unverified)
    await dbPool.query(
      `UPDATE ${targetTable} SET password = ?, verified = ? WHERE email = ?`,
      [hashedPassword, true, trimmedEmail]
    );
    
    // Delete OTP
    await dbPool.query('DELETE FROM otps WHERE id = ?', [otpRecord.id]);
    
    return res.json({ message: 'Password has been reset successfully! You can now log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  login,
  logout,
  me,
  registerReviewer,
  registerCompany,
  updateProfile,
  verifyOtp,
  resendOtp,
  forgotPassword,
  resetPassword
};
