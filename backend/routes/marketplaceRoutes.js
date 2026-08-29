const express = require('express');
const router = express.Router();
const marketplaceController = require('../controllers/marketplaceController');
const { authMiddleware } = require('../middleware/auth');

// Public or optionally authenticated routes
router.get('/floor-plans', marketplaceController.getFloorPlans);
router.post('/estimate', marketplaceController.calculateEstimate);

// Protected routes (require auth token, checked inside controller via authMiddleware)
router.get('/boards', authMiddleware, marketplaceController.getIdeaBoards);
router.post('/boards', authMiddleware, marketplaceController.createIdeaBoard);
router.delete('/boards/:id', authMiddleware, marketplaceController.deleteIdeaBoard);

router.get('/boards/:id/items', marketplaceController.getBoardItems);
router.post('/boards/:id/items', authMiddleware, marketplaceController.addBoardItem);
router.delete('/boards/:id/items/:itemId', authMiddleware, marketplaceController.removeBoardItem);

router.get('/rfqs', authMiddleware, marketplaceController.getRFQs);
router.post('/rfqs', authMiddleware, marketplaceController.createRFQ);
router.put('/rfqs/:id', authMiddleware, marketplaceController.respondRFQ);

module.exports = router;
