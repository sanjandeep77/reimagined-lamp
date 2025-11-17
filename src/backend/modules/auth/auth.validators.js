const Joi = require('joi');

const merchantRegisterSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  name: Joi.string().min(2).required()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const otpRequestSchema = Joi.object({
  phone: Joi.string().required()
});

const otpVerifySchema = Joi.object({
  phone: Joi.string().required(),
  code: Joi.string().required()
});

module.exports = {
  merchantRegisterSchema,
  loginSchema,
  otpRequestSchema,
  otpVerifySchema
};
