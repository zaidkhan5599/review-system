const express = require('express');
const router = express.Router();
const reviewerController = require('../controllers/reviewerController');
const { authMiddleware } = require('../middleware/auth');

// All reviewer endpoints require authentication and Admin role checks in controller
router.get('/', authMiddleware, reviewerController.getAllReviewers);
router.get('/:id', authMiddleware, reviewerController.getReviewerById);
router.put('/:id', authMiddleware, reviewerController.updateReviewer);
router.delete('/:id', authMiddleware, reviewerController.deleteReviewer);

module.exports = router;
