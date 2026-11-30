const express = require('express');
const router = express.Router();
const { calculateFareSplit } = require('../utils/fareCalculator');

router.post('/calculate', (req, res) => {
  const { totalFare, passengerCount } = req.body;
  const result = calculateFareSplit(totalFare, passengerCount);
  res.json(result);
});

module.exports = router;
