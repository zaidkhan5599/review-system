const { getPool } = require('../config/db');
const bcrypt = require('bcryptjs');

// Helper to calculate Jaccard Similarity between two comments
const calculateJaccardSimilarity = (s1, s2) => {
  if (!s1 || !s2) return 0.0;
  
  const words1 = new Set(s1.toLowerCase().trim().split(/\W+/).filter(Boolean));
  const words2 = new Set(s2.toLowerCase().trim().split(/\W+/).filter(Boolean));
  
  if (words1.size === 0 || words2.size === 0) {
    return 0.0;
  }
  
  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);
  
  return intersection.size / union.size;
};

// Helper to fetch reviews for a list of company IDs and format them in camelCase
const getReviewsForCompanies = async (dbPool, companyIds) => {
  if (companyIds.length === 0) return {};
  
  const placeholders = companyIds.map(() => '?').join(', ');
  const [reviews] = await dbPool.query(
    `SELECT * FROM reviews WHERE company_id IN (${placeholders}) ORDER BY timestamp DESC`,
    companyIds
  );
  
  const mapping = {};
  companyIds.forEach(id => { mapping[id] = []; });
  reviews.forEach(r => {
    // Map database properties (snake_case) to frontend properties (camelCase)
    const review = {
      id: r.id,
      reviewerName: r.reviewer_name,
      rating: r.rating,
      comment: r.comment,
      timestamp: typeof r.timestamp === 'string' ? parseInt(r.timestamp, 10) : Number(r.timestamp),
      email: r.email,
      uploadedInvoiceName: r.uploaded_invoice_name,
      invoiceNumber: r.invoice_number,
      flagCount: r.flag_count,
      verified: !!r.verified,
      status: r.status,
      companyId: r.company_id,
      reviewerId: r.reviewer_id
    };
    
    if (mapping[r.company_id]) {
      mapping[r.company_id].push(review);
    }
  });
  return mapping;
};

// Helper to calculate ratings and map company properties to camelCase
const formatCompany = (c, reviews = []) => {
  const company = {
    id: c.id,
    name: c.name,
    logo: c.logo,
    state: c.state,
    city: c.city,
    location: c.location,
    localStreet: c.local_street,
    youtube: c.youtube,
    instagram: c.instagram,
    facebook: c.facebook,
    whatsapp: c.whatsapp,
    beforeImage: c.before_image,
    afterImage: c.after_image,
    promoVideo: c.promo_video || 'https://assets.mixkit.co/videos/preview/mixkit-kitchen-interior-design-with-wooden-details-42036-large.mp4',
    contactNumber: c.contact_number,
    email: c.email,
    reviews: reviews,
    description: c.description || '',
    extraVideo1: c.extra_video_1 || '',
    extraVideo2: c.extra_video_2 || '',
    extraVideo3: c.extra_video_3 || ''
  };

  const verifiedReviews = company.reviews.filter(r => r.verified);
  company.reviewCount = verifiedReviews.length;
  
  if (company.reviewCount === 0) {
    company.averageRating = 0.0;
  } else {
    const sum = verifiedReviews.reduce((acc, r) => acc + r.rating, 0);
    company.averageRating = Math.round((sum / company.reviewCount) * 10) / 10;
  }
  
  return company;
};

// GET /api/companies & GET /api/management/companies
const getAllCompanies = async (req, res) => {
  const dbPool = await getPool();
  try {
    const [companies] = await dbPool.query('SELECT * FROM companies');
    const companyIds = companies.map(c => c.id);
    const reviewsMap = await getReviewsForCompanies(dbPool, companyIds);
    
    const formattedCompanies = companies.map(c => 
      formatCompany(c, reviewsMap[c.id])
    );
    
    return res.json(formattedCompanies);
  } catch (error) {
    console.error('Error fetching companies:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /api/companies/:id
const getCompanyById = async (req, res) => {
  const { id } = req.params;
  const targetId = parseInt(id, 10);
  const dbPool = await getPool();
  try {
    const [companies] = await dbPool.query('SELECT * FROM companies WHERE id = ?', [targetId]);
    if (companies.length === 0) {
      return res.status(404).json({ error: 'Company not found with ID: ' + targetId });
    }
    const reviewsMap = await getReviewsForCompanies(dbPool, [targetId]);
    const formatted = formatCompany(companies[0], reviewsMap[targetId]);
    return res.json(formatted);
  } catch (error) {
    console.error('Error fetching company:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /api/companies/search
const searchCompanies = async (req, res) => {
  const { location, sublocation } = req.query;
  if (!location) {
    return res.status(400).json({ error: 'Location search parameter is required' });
  }
  
  const dbPool = await getPool();
  try {
    const [companies] = await dbPool.query('SELECT * FROM companies');
    const filtered = companies.filter(company => {
      const locMatch = 
        company.location.toLowerCase() === location.toLowerCase() ||
        company.city.toLowerCase() === location.toLowerCase() ||
        company.state.toLowerCase() === location.toLowerCase();
        
      if (locMatch) {
        if (!sublocation || !sublocation.trim() || company.location.toLowerCase() === sublocation.trim().toLowerCase()) {
          return true;
        }
      }
      return false;
    });
    
    const companyIds = filtered.map(c => c.id);
    const reviewsMap = await getReviewsForCompanies(dbPool, companyIds);
    
    const formattedCompanies = filtered.map(c => 
      formatCompany(c, reviewsMap[c.id])
    );
    
    return res.json(formattedCompanies);
  } catch (error) {
    console.error('Error searching companies:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /api/companies/contact/:name
const getContactNumber = async (req, res) => {
  const { name } = req.params;
  const dbPool = await getPool();
  try {
    const [companies] = await dbPool.query('SELECT contact_number FROM companies WHERE name = ?', [name]);
    if (companies.length > 0) {
      return res.send(companies[0].contact_number);
    }
    return res.send('Company not found');
  } catch (error) {
    console.error('Error getting company contact:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/management/companies
const addCompany = async (req, res) => {
  if (!req.user || (req.user.role !== 'COMPANY' && req.user.role !== 'ADMIN')) {
    return res.status(403).json({ error: 'Access denied. Only registered companies or admins can add companies.' });
  }
  
  const { name, logo, state, city, location, contactNumber, email, password, localStreet, youtube, instagram, facebook, whatsapp, beforeImage, afterImage, promoVideo, description, extraVideo1, extraVideo2, extraVideo3 } = req.body;
  if (!name || !state || !city || !location || !localStreet || !contactNumber) {
    return res.status(400).json({ error: 'Missing required company fields.' });
  }
  
  const dbPool = await getPool();
  try {
    const hashedPass = password ? await bcrypt.hash(password, 10) : null;
    await dbPool.query(
      'INSERT INTO companies (name, logo, state, city, location, contact_number, email, password, local_street, youtube, instagram, facebook, whatsapp, before_image, after_image, promo_video, description, extra_video_1, extra_video_2, extra_video_3) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [name, logo || '', state, city, location, contactNumber, email || null, hashedPass, localStreet, youtube || '', instagram || '', facebook || '', whatsapp || '', beforeImage || '', afterImage || '', promoVideo || '', description || '', extraVideo1 || '', extraVideo2 || '', extraVideo3 || '']
    );
    return res.json({ message: 'Company added successfully!' });
  } catch (error) {
    console.error('Error adding company:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// PUT /api/companies/:id
const updateCompany = async (req, res) => {
  const { id } = req.params;
  const targetId = parseInt(id, 10);

  if (!req.user || (req.user.role !== 'ADMIN' && (req.user.role !== 'COMPANY' || req.user.id !== targetId))) {
    return res.status(403).json({ error: 'Access denied. You can only update your own company profile.' });
  }

  const { name, logo, state, city, location, contactNumber, email, password, localStreet, youtube, instagram, facebook, whatsapp, beforeImage, afterImage, promoVideo, description, extraVideo1, extraVideo2, extraVideo3 } = req.body;
  const dbPool = await getPool();
  try {
    const [companies] = await dbPool.query('SELECT * FROM companies WHERE id = ?', [targetId]);
    if (companies.length === 0) {
      return res.status(400).json({ error: 'Company not found with ID: ' + targetId });
    }
    
    const company = companies[0];
    const updateName = name !== undefined ? name.trim() : company.name;
    const updateLogo = logo !== undefined ? logo : company.logo;
    const updateState = state !== undefined ? state.trim() : company.state;
    const updateCity = city !== undefined ? city.trim() : company.city;
    const updateLoc = location !== undefined ? location.trim() : company.location;
    const updateLocStreet = localStreet !== undefined ? localStreet.trim() : company.local_street;
    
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
    
    const updateContact = contactNumber !== undefined ? contactNumber.trim() : company.contact_number;
    
    // Email is strictly non-editable for company users (only admin can change email)
    const updateEmail = (req.user.role === 'ADMIN' && email !== undefined) ? email.trim().toLowerCase() : company.email;
    
    let updatePass = company.password;
    if (password && password.trim() !== '') {
      updatePass = await bcrypt.hash(password, 10);
    }
    
    await dbPool.query(
      'UPDATE companies SET name = ?, logo = ?, state = ?, city = ?, location = ?, contact_number = ?, email = ?, password = ?, local_street = ?, youtube = ?, instagram = ?, facebook = ?, whatsapp = ?, before_image = ?, after_image = ?, promo_video = ?, description = ?, extra_video_1 = ?, extra_video_2 = ?, extra_video_3 = ? WHERE id = ?',
      [updateName, updateLogo, updateState, updateCity, updateLoc, updateContact, updateEmail, updatePass, updateLocStreet, updateYoutube, updateInstagram, updateFacebook, updateWhatsapp, updateBeforeImage, updateAfterImage, updatePromoVideo, updateDescription, updateExtraVideo1, updateExtraVideo2, updateExtraVideo3, id]
    );
    
    const [updated] = await dbPool.query('SELECT * FROM companies WHERE id = ?', [id]);
    const updatedCompany = updated[0];
    
    // Fetch associated reviews
    const reviewsMap = await getReviewsForCompanies(dbPool, [parseInt(id, 10)]);
    const formatted = formatCompany(updatedCompany, reviewsMap[id]);
    
    return res.json(formatted);
  } catch (error) {
    console.error('Error updating company:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/companies/:id/reviews
const addReview = async (req, res) => {
  if (!req.user || req.user.role !== 'REVIEWER') {
    return res.status(401).json({ error: 'You must be logged in as a Reviewer to write reviews.' });
  }
  
  const companyId = parseInt(req.params.id, 10);
  const { rating, comment, invoiceNumber, uploadedInvoiceName } = req.body;
  
  const ratingInt = parseInt(rating, 10);
  if (isNaN(ratingInt) || ratingInt < 1 || ratingInt > 5) {
    return res.status(400).json({ error: 'Rating must be an integer between 1 and 5 stars.' });
  }
  
  const dbPool = await getPool();
  try {
    const [companies] = await dbPool.query('SELECT * FROM companies WHERE id = ?', [companyId]);
    if (companies.length === 0) {
      return res.status(400).json({ error: 'Company not found with ID: ' + companyId });
    }
    
    const [existingReviews] = await dbPool.query('SELECT * FROM reviews WHERE company_id = ?', [companyId]);
    
    // Frequency rule: one review per company per email within a 30-day (1 month) window
    const userReviews = existingReviews.filter(r => {
      const emailMatch = req.user.email && r.email && r.email.toLowerCase().trim() === req.user.email.toLowerCase().trim();
      const idMatch = req.user.id && r.reviewer_id === req.user.id;
      return emailMatch || idMatch;
    });

    if (userReviews.length > 0) {
      const latestTimestamp = Math.max(...userReviews.map(r => {
        const t = typeof r.timestamp === 'string' ? parseInt(r.timestamp, 10) : Number(r.timestamp);
        return isNaN(t) ? 0 : t;
      }));
      const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
      const elapsed = Date.now() - latestTimestamp;

      if (elapsed < ONE_MONTH_MS) {
        const remainingMs = ONE_MONTH_MS - elapsed;
        const remainingDays = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
        const eligibleDate = new Date(latestTimestamp + ONE_MONTH_MS).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
        return res.status(400).json({
          error: `You have already reviewed this company recently. To ensure genuine ratings, duplicate reviews within 30 days are not allowed. You can post another review in ${remainingDays} day(s) on ${eligibleDate}.`
        });
      }
    }
    
    // Verified customer verification via invoice is removed: all genuine customer reviews are verified by default
    let verified = true;
    let status = 'VERIFIED';
    
    // Jaccard similarity check
    if (comment && comment.trim() !== '') {
      const normComment = comment.toLowerCase().trim();
      for (const r of existingReviews) {
        if (r.comment) {
          const similarity = calculateJaccardSimilarity(normComment, r.comment);
          if (similarity >= 0.70) {
            status = 'FLAGGED';
            verified = false;
            break;
          }
        }
      }
    }
    
    // Spam keyword check
    if (comment) {
      const commentLower = comment.toLowerCase();
      const spamKeywords = ['earn money', 'free gift', 'click here', 'whatsapp me', 'make cash', 'subscribe'];
      const hasSpam = spamKeywords.some(kw => commentLower.includes(kw));
      if (hasSpam) {
        status = 'FLAGGED';
        verified = false;
      }
    }
    
    const timestamp = Date.now();
    
    const [result] = await dbPool.query(
      'INSERT INTO reviews (reviewer_name, rating, comment, timestamp, email, uploaded_invoice_name, invoice_number, flag_count, verified, status, company_id, reviewer_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        req.user.name,
        ratingInt,
        comment || '',
        timestamp,
        req.user.email,
        uploadedInvoiceName || null,
        invoiceNumber || null,
        0,
        verified,
        status,
        companyId,
        req.user.id
      ]
    );
    
    const [inserted] = await dbPool.query('SELECT * FROM reviews WHERE id = ?', [result.insertId]);
    const r = inserted[0];
    
    const savedReview = {
      id: r.id,
      reviewerName: r.reviewer_name,
      rating: r.rating,
      comment: r.comment,
      timestamp: typeof r.timestamp === 'string' ? parseInt(r.timestamp, 10) : Number(r.timestamp),
      email: r.email,
      uploadedInvoiceName: r.uploaded_invoice_name,
      invoiceNumber: r.invoice_number,
      flagCount: r.flag_count,
      verified: !!r.verified,
      status: r.status,
      companyId: r.company_id,
      reviewerId: r.reviewer_id
    };
    
    return res.json(savedReview);
  } catch (error) {
    console.error('Error adding review:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/companies/reviews/:reviewId/flag
const flagReview = async (req, res) => {
  const { reviewId } = req.params;
  const dbPool = await getPool();
  try {
    const [reviews] = await dbPool.query('SELECT * FROM reviews WHERE id = ?', [reviewId]);
    if (reviews.length === 0) {
      return res.status(400).json({ error: 'Review not found with ID: ' + reviewId });
    }
    
    const review = reviews[0];
    const newFlagCount = review.flag_count + 1;
    let newStatus = review.status;
    let newVerified = !!review.verified;
    
    if (newFlagCount >= 3) {
      newStatus = 'FLAGGED';
      newVerified = false;
    }
    
    await dbPool.query(
      'UPDATE reviews SET flag_count = ?, status = ?, verified = ? WHERE id = ?',
      [newFlagCount, newStatus, newVerified, reviewId]
    );
    
    const [updated] = await dbPool.query('SELECT * FROM reviews WHERE id = ?', [reviewId]);
    const r = updated[0];
    
    const updatedReview = {
      id: r.id,
      reviewerName: r.reviewer_name,
      rating: r.rating,
      comment: r.comment,
      timestamp: typeof r.timestamp === 'string' ? parseInt(r.timestamp, 10) : Number(r.timestamp),
      email: r.email,
      uploadedInvoiceName: r.uploaded_invoice_name,
      invoiceNumber: r.invoice_number,
      flagCount: r.flag_count,
      verified: !!r.verified,
      status: r.status,
      companyId: r.company_id,
      reviewerId: r.reviewer_id
    };
    
    return res.json(updatedReview);
  } catch (error) {
    console.error('Error flagging review:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/companies/reviews/:reviewId/verify
const verifyReview = async (req, res) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied. Admin role required.' });
  }
  
  const { reviewId } = req.params;
  const dbPool = await getPool();
  try {
    const [reviews] = await dbPool.query('SELECT * FROM reviews WHERE id = ?', [reviewId]);
    if (reviews.length === 0) {
      return res.status(400).json({ error: 'Review not found with ID: ' + reviewId });
    }
    
    await dbPool.query(
      "UPDATE reviews SET verified = true, status = 'VERIFIED' WHERE id = ?",
      [reviewId]
    );
    
    const [updated] = await dbPool.query('SELECT * FROM reviews WHERE id = ?', [reviewId]);
    const r = updated[0];
    
    const updatedReview = {
      id: r.id,
      reviewerName: r.reviewer_name,
      rating: r.rating,
      comment: r.comment,
      timestamp: typeof r.timestamp === 'string' ? parseInt(r.timestamp, 10) : Number(r.timestamp),
      email: r.email,
      uploadedInvoiceName: r.uploaded_invoice_name,
      invoiceNumber: r.invoice_number,
      flagCount: r.flag_count,
      verified: !!r.verified,
      status: r.status,
      companyId: r.company_id,
      reviewerId: r.reviewer_id
    };
    
    return res.json(updatedReview);
  } catch (error) {
    console.error('Error verifying review:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// DELETE /api/companies/reviews/:reviewId
const deleteReview = async (req, res) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied. Admin role required.' });
  }
  
  const { reviewId } = req.params;
  const dbPool = await getPool();
  try {
    const [reviews] = await dbPool.query('SELECT * FROM reviews WHERE id = ?', [reviewId]);
    if (reviews.length === 0) {
      return res.status(400).json({ error: 'Review not found with ID: ' + reviewId });
    }
    
    await dbPool.query('DELETE FROM reviews WHERE id = ?', [reviewId]);
    return res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    console.error('Error deleting review:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// PUT /api/companies/reviews/:reviewId
const updateReview = async (req, res) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied. Admin role required.' });
  }
  
  const { reviewId } = req.params;
  const { rating, comment, verified, status } = req.body;
  
  const ratingInt = parseInt(rating, 10);
  if (ratingInt < 1 || ratingInt > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
  }
  
  const dbPool = await getPool();
  try {
    const [reviews] = await dbPool.query('SELECT * FROM reviews WHERE id = ?', [reviewId]);
    if (reviews.length === 0) {
      return res.status(400).json({ error: 'Review not found with ID: ' + reviewId });
    }
    
    const dbVerified = verified === true || verified === 'true';
    
    await dbPool.query(
      'UPDATE reviews SET rating = ?, comment = ?, verified = ?, status = ? WHERE id = ?',
      [ratingInt, comment || '', dbVerified, status, reviewId]
    );
    
    const [updated] = await dbPool.query('SELECT * FROM reviews WHERE id = ?', [reviewId]);
    const r = updated[0];
    
    const updatedReview = {
      id: r.id,
      reviewerName: r.reviewer_name,
      rating: r.rating,
      comment: r.comment,
      timestamp: typeof r.timestamp === 'string' ? parseInt(r.timestamp, 10) : Number(r.timestamp),
      email: r.email,
      uploadedInvoiceName: r.uploaded_invoice_name,
      invoiceNumber: r.invoice_number,
      flagCount: r.flag_count,
      verified: !!r.verified,
      status: r.status,
      companyId: r.company_id,
      reviewerId: r.reviewer_id
    };
    
    return res.json(updatedReview);
  } catch (error) {
    console.error('Error updating review:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /api/companies/:id/portfolio
const getCompanyPortfolio = async (req, res) => {
  const { id } = req.params;
  const companyId = parseInt(id, 10);
  const dbPool = await getPool();
  try {
    const [items] = await dbPool.query(
      'SELECT id, company_id as companyId, title, description, image, category, created_at as createdAt, appreciations, views, budget, area, year, tags FROM portfolio_items WHERE company_id = ? ORDER BY created_at DESC',
      [companyId]
    );
    return res.json(items);
  } catch (error) {
    console.error('Error fetching company portfolio:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/companies/:id/portfolio
const addPortfolioItem = async (req, res) => {
  const { id } = req.params;
  const companyId = parseInt(id, 10);

  if (!req.user || (req.user.role !== 'ADMIN' && (req.user.role !== 'COMPANY' || req.user.id !== companyId))) {
    return res.status(403).json({ error: 'Access denied. You can only add portfolio items for your own company.' });
  }

  const { title, description, image, category, budget, area, year, tags } = req.body;
  if (!title || !category || !image) {
    return res.status(400).json({ error: 'Title, category, and image are required.' });
  }

  const dbPool = await getPool();
  try {
    const timestamp = Date.now();
    const [result] = await dbPool.query(
      'INSERT INTO portfolio_items (company_id, title, description, image, category, created_at, appreciations, views, budget, area, year, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [companyId, title, description || '', image, category, timestamp, 0, 0, budget || '', area || '', year || '', tags || '']
    );
    
    return res.json({
      id: result.insertId,
      companyId,
      title,
      description: description || '',
      image,
      category,
      createdAt: timestamp,
      appreciations: 0,
      views: 0,
      budget: budget || '',
      area: area || '',
      year: year || '',
      tags: tags || ''
    });
  } catch (error) {
    console.error('Error adding portfolio item:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// DELETE /api/companies/portfolio/:itemId
const deletePortfolioItem = async (req, res) => {
  const { itemId } = req.params;
  const targetItemId = parseInt(itemId, 10);
  const dbPool = await getPool();
  try {
    const [items] = await dbPool.query('SELECT * FROM portfolio_items WHERE id = ?', [targetItemId]);
    if (items.length === 0) {
      return res.status(404).json({ error: 'Portfolio item not found.' });
    }
    
    const item = items[0];
    if (!req.user || (req.user.role !== 'ADMIN' && (req.user.role !== 'COMPANY' || req.user.id !== item.company_id))) {
      return res.status(403).json({ error: 'Access denied. You can only delete portfolio items for your own company.' });
    }

    await dbPool.query('DELETE FROM portfolio_items WHERE id = ?', [targetItemId]);
    return res.json({ message: 'Portfolio item deleted successfully.' });
  } catch (error) {
    console.error('Error deleting portfolio item:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/companies/portfolio/:itemId/appreciate
const appreciatePortfolioItem = async (req, res) => {
  const { itemId } = req.params;
  const targetItemId = parseInt(itemId, 10);
  const dbPool = await getPool();
  try {
    await dbPool.query('UPDATE portfolio_items SET appreciations = appreciations + 1 WHERE id = ?', [targetItemId]);
    const [items] = await dbPool.query('SELECT appreciations FROM portfolio_items WHERE id = ?', [targetItemId]);
    if (items.length === 0) {
      return res.status(404).json({ error: 'Portfolio item not found.' });
    }
    return res.json({ success: true, appreciations: items[0].appreciations });
  } catch (error) {
    console.error('Error appreciating portfolio item:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/companies/portfolio/:itemId/view
const viewPortfolioItem = async (req, res) => {
  const { itemId } = req.params;
  const targetItemId = parseInt(itemId, 10);
  const dbPool = await getPool();
  try {
    await dbPool.query('UPDATE portfolio_items SET views = views + 1 WHERE id = ?', [targetItemId]);
    const [items] = await dbPool.query('SELECT views FROM portfolio_items WHERE id = ?', [targetItemId]);
    if (items.length === 0) {
      return res.status(404).json({ error: 'Portfolio item not found.' });
    }
    return res.json({ success: true, views: items[0].views });
  } catch (error) {
    console.error('Error viewing portfolio item:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getAllCompanies,
  getCompanyById,
  searchCompanies,
  getContactNumber,
  addCompany,
  updateCompany,
  addReview,
  flagReview,
  verifyReview,
  deleteReview,
  updateReview,
  getCompanyPortfolio,
  addPortfolioItem,
  deletePortfolioItem,
  appreciatePortfolioItem,
  viewPortfolioItem,
};
