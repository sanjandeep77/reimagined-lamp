const { validateCouponSchema } = require('./coupon.validators');
const { validateCoupon } = require('./coupon.service');

function validateCouponHandler(req, res) {
  const { error, value } = validateCouponSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.message });

  const result = validateCoupon(value.code);
  if (!result.valid && result.reason === 'not_found') {
    return res.status(404).json(result);
  }
  res.json(result);
}

module.exports = { validateCouponHandler };
