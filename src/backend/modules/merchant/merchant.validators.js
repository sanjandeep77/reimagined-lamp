const Joi = require('joi');

const createCampaignSchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().allow(''),
  discount_type: Joi.string().valid('flat', 'percent').default('flat'),
  discount_value: Joi.number().positive().required(),
  start_date: Joi.date().required(),
  end_date: Joi.date().required()
});

const createCouponSchema = Joi.object({
  campaignId: Joi.number().integer().required(),
  expiry_date: Joi.date().required(),
  max_redemptions: Joi.number().integer().min(1).default(1)
});

module.exports = { createCampaignSchema, createCouponSchema };
