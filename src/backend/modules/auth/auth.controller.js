const {
  merchantRegisterSchema,
  loginSchema,
  otpRequestSchema,
  otpVerifySchema
} = require('./auth.validators');
const {
  registerMerchant,
  login,
  createLoginOtp,
  verifyLoginOtp
} = require('./auth.service');

async function registerMerchantHandler(req, res) {
  const { error, value } = merchantRegisterSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.message });

  try {
    const result = await registerMerchant(value);
    res.json(result);
  } catch (err) {
    if (err.message === 'EMAIL_EXISTS') {
      return res.status(400).json({ message: 'Email already registered' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function loginHandler(req, res) {
  const { error, value } = loginSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.message });

  try {
    const result = await login(value);
    res.json(result);
  } catch (err) {
    if (err.message === 'INVALID_CREDENTIALS') {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

function otpRequestHandler(req, res) {
  const { error, value } = otpRequestSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.message });

  const code = createLoginOtp(value.phone);
  res.json({ message: 'OTP generated', otp: code });
}

function otpVerifyHandler(req, res) {
  const { error, value } = otpVerifySchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.message });

  try {
    const result = verifyLoginOtp(value);
    res.json(result);
  } catch (err) {
    if (err.message === 'INVALID_OTP')
      return res.status(400).json({ message: 'Invalid OTP' });
    if (err.message === 'OTP_EXPIRED')
      return res.status(400).json({ message: 'OTP expired' });

    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  registerMerchantHandler,
  loginHandler,
  otpRequestHandler,
  otpVerifyHandler
};
