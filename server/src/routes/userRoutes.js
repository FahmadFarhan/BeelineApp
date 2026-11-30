const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.get('/profile', authMiddleware, userController.getProfile);
router.patch('/profile', authMiddleware, userController.updateProfile);
router.get('/rides', authMiddleware, userController.getUserRides);
router.get('/karma', authMiddleware, userController.getKarmaHistory);

module.exports = router;
