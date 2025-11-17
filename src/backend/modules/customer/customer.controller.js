const Joi = require('joi');
const {
  listActiveCoupons,
  claimCouponForCustomer,
  listWallet,
  redeemCoupon
} = require('./customer.service');

const browseSchema = Joi.object({
  merchantId: Joi.number().integer().optional()
});

const claimSchema = Joi.object({
  code: Joi.string().required()
});

const redeemSchema = Joi.object({
  code: Joi.string().required(),
  method: Joi.string().valid('code').default('code')
});

// S2-03 – Browse coupons
function browseCouponsHandler(req, res) {
  const { error, value } = browseSchema.validate(req.query);
  if (error) return res.status(400).json({ message: error.message });

  let merchantId = value.merchantId || null;
  if (merchantId === null && req.query.merchantId === 'me') {
    // if in future we want merchant-specific browsing
    merchantId = null;
  }

  const coupons = listActiveCoupons({ merchantId });
  res.json(coupons);
}

// S2-04 – Wallet
function claimCouponHandler(req, res) {
  const { error, value } = claimSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.message });

  try {
    const result = claimCouponForCustomer(req.user.id, value.code);
    res.json(result);
  } catch (err) {
    if (err.message === 'CUSTOMER_NOT_FOUND') {
      return res.status(400).json({ message: 'Customer not found' });
    }
    if (err.message === 'COUPON_NOT_FOUND') {
      return res.status(404).json({ message: 'Coupon not found' });
    }
    if (err.message === 'ALREADY_CLAIMED') {
      return res.status(400).json({ message: 'Coupon already claimed' });
    }
    if (err.message === 'COUPON_INVALID') {
      return res.status(400).json({ message: `Coupon invalid: ${err.reason}` });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

function walletHandler(req, res) {
  try {
    const wallet = listWallet(req.user.id);
    res.json(wallet);
  } catch (err) {
    if (err.message === 'CUSTOMER_NOT_FOUND') {
      return res.status(400).json({ message: 'Customer not found' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

// S2-05 – Redeem coupon (code)
function redeemHandler(req, res) {
  const { error, value } = redeemSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.message });

  try {
    const result = redeemCoupon(req.user.id, value.code, value.method);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    if (err.message === 'CUSTOMER_NOT_FOUND') {
      return res.status(400).json({ message: 'Customer not found' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  browseCouponsHandler,
  claimCouponHandler,
  walletHandler,
  redeemHandler
};
