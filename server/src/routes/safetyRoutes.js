const express = require('express');
const router = express.Router();
const safetyController = require('../controllers/safetyController');
const { authMiddleware } = require('../middleware/authMiddleware');
const { sosLimiter } = require('../middleware/rateLimiter');

router.get('/contacts', authMiddleware, safetyController.getTrustedContacts);
router.post('/contacts', authMiddleware, safetyController.addTrustedContact);
router.delete('/contacts/:contactId', authMiddleware, safetyController.deleteTrustedContact);
router.post('/sos', authMiddleware, sosLimiter, safetyController.triggerSOS);
router.get('/alerts', authMiddleware, safetyController.getEmergencyAlerts);

module.exports = router;
