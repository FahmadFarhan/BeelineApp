const express = require('express');
const router = express.Router();
const seedData = require('../seed');
const { resetRateLimits } = require('../middleware/rateLimiter');

// Demo Reset Endpoint: Cleans collections and re-seeds pristine demonstration data
router.post('/reset-demo', async (req, res) => {
  try {
    resetRateLimits();
    await seedData({ disconnectOnFinish: false });
    return res.json({
      status: 'ok',
      message: 'Demo database and local store successfully reset to pristine evaluation state.',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error during demo reset:', error);
    return res.status(500).json({
      error: 'Failed to reset demo data.',
      details: error.message
    });
  }
});

module.exports = router;
