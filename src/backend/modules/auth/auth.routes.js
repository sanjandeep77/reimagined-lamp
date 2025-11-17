const express = require('express');
const {
  registerMerchantHandler,
  loginHandler,
  otpRequestHandler,
  otpVerifyHandler
} = require('./auth.controller');

const router = express.Router();

// CV-4 – Merchant Register/Login
router.post('/register-merchant', registerMerchantHandler);
router.post('/login', loginHandler);

// CV-8 – Customer OTP login
router.post('/customer-otp/request', otpRequestHandler);
router.post('/customer-otp/verify', otpVerifyHandler);

module.exports = router;
