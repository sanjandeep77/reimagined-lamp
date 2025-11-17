const Joi = require('joi');

const validateCouponSchema = Joi.object({
  code: Joi.string().required()
});

module.exports = { validateCouponSchema };
