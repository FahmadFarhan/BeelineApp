const express = require('express');
const router = express.Router();
const routeController = require('../controllers/routeController');
const { authMiddleware, optionalAuth } = require('../middleware/authMiddleware');

router.get('/', optionalAuth, routeController.getRoutes);
router.get('/matches', optionalAuth, routeController.matchRoutesEndpoint);
router.get('/:id', optionalAuth, routeController.getRouteById);
router.post('/', authMiddleware, routeController.createRoute);
router.post('/:id/subscribe', authMiddleware, routeController.toggleRouteSubscription);
router.get('/:id/subscribed', authMiddleware, routeController.getRouteSubscriptionStatus);

module.exports = router;
