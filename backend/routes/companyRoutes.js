const express = require('express');
const router = express.Router();
const companyController = require('../controllers/companyController');
const { authMiddleware } = require('../middleware/auth');

// Note that authMiddleware is applied optionally to populate req.user,
// and the controller checks roles if the endpoint is protected.

// Public or optionally authenticated routes
router.get('/', companyController.getAllCompanies);
router.get('/search', companyController.searchCompanies);
router.get('/contact/:name', companyController.getContactNumber);
router.get('/:id', companyController.getCompanyById);

// Protected routes (require auth token, checked inside controller)
router.post('/:id/reviews', authMiddleware, companyController.addReview);
router.post('/reviews/:reviewId/flag', companyController.flagReview); // Anyone can flag a review
router.post('/reviews/:reviewId/verify', authMiddleware, companyController.verifyReview); // Admin only
router.delete('/reviews/:reviewId', authMiddleware, companyController.deleteReview); // Admin only
router.put('/reviews/:reviewId', authMiddleware, companyController.updateReview); // Admin only
router.put('/:id', authMiddleware, companyController.updateCompany); // Admin only

// Portfolio routes
router.get('/:id/portfolio', companyController.getCompanyPortfolio);
router.post('/:id/portfolio', authMiddleware, companyController.addPortfolioItem);
router.delete('/portfolio/:itemId', authMiddleware, companyController.deletePortfolioItem);
router.post('/portfolio/:itemId/appreciate', companyController.appreciatePortfolioItem);
router.post('/portfolio/:itemId/view', companyController.viewPortfolioItem);

module.exports = router;
