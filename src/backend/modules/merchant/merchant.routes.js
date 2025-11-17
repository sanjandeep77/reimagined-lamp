const express = require('express');
const { auth, requireRole } = require('../../middleware/auth');
const {
  createCampaignHandler,
  listCampaignsHandler,
  createCouponHandler,
  analyticsHandler
} = require('./merchant.controller');

const router = express.Router();

router.use(auth(true), requireRole('merchant', 'admin'));

// CV-5 – Coupon creation backend (campaign + coupon)
router.post('/campaigns', createCampaignHandler);
router.get('/campaigns', listCampaignsHandler);
router.post('/campaigns/:campaignId/coupons', createCouponHandler);

// S2-02 – Analytics
router.get('/analytics', analyticsHandler);

module.exports = router;
