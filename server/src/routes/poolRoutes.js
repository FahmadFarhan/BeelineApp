const express = require('express');
const router = express.Router();
const poolController = require('../controllers/poolController');
const { authMiddleware, optionalAuth } = require('../middleware/authMiddleware');

router.post('/', authMiddleware, poolController.createPool);
router.get('/route/:routeId', optionalAuth, poolController.getPoolsByRoute);
router.get('/:id', optionalAuth, poolController.getPoolById);
router.post('/:id/join', authMiddleware, poolController.joinPool);
router.post('/:id/leave', authMiddleware, poolController.leavePool);
router.post('/:id/cancel', authMiddleware, poolController.cancelPool);
router.patch('/:id/find-me', authMiddleware, poolController.updateFindMe);
router.post('/:id/complete', authMiddleware, poolController.completePool);
router.post('/:id/feedback', authMiddleware, poolController.submitPoolFeedback);

module.exports = router;
