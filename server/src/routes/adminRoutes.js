const express = require('express');
const router = express.Router();
const { authMiddleware, requireAdmin } = require('../middleware/authMiddleware');
const { listSOS, resolveSOS, createRoute, updateRoute, listUsers, moderateUser } = require('../controllers/adminController');

// All admin routes require valid JWT + admin role
router.use(authMiddleware, requireAdmin);

// SOS Governance
router.get('/sos', listSOS);
router.patch('/sos/:id/resolve', resolveSOS);

// Route & Fare Governance
router.post('/routes', createRoute);
router.patch('/routes/:id', updateRoute);

// Student Moderation
router.get('/users', listUsers);
router.patch('/users/:id/moderate', moderateUser);

module.exports = router;
