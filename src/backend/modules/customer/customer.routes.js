const express = require('express');
const { auth, requireRole } = require('../../middleware/auth');
const {
  browseCouponsHandler,
  claimCouponHandler,
  walletHandler,
  redeemHandler
} = require('./customer.controller');

const router = express.Router();

router.use(auth(true), requireRole('customer', 'admin'));

// S2-03
router.get('/coupons/active', browseCouponsHandler);

// S2-04
router.post('/wallet/claim', claimCouponHandler);
router.get('/wallet', walletHandler);

// S2-05
router.post('/redeem', redeemHandler);

module.exports = router;
