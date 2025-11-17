const express = require('express');
const { validateCouponHandler } = require('./coupon.controller');

const router = express.Router();

// CV-6 – Coupon validation API
router.post('/validate', validateCouponHandler);

module.exports = router;
