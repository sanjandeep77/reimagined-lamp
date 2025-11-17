const { createCampaignSchema, createCouponSchema } = require('./merchant.validators');
const {
  createCampaign,
  listCampaigns,
  createCoupon,
  getMerchantAnalytics
} = require('./merchant.service');

function createCampaignHandler(req, res) {
  const { error, value } = createCampaignSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.message });

  try {
    const result = createCampaign(req.user.id, value);
    res.json(result);
  } catch (err) {
    if (err.message === 'MERCHANT_NOT_FOUND') {
      return res.status(400).json({ message: 'Merchant not found' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

function listCampaignsHandler(req, res) {
  try {
    const campaigns = listCampaigns(req.user.id);
    res.json(campaigns);
  } catch (err) {
    if (err.message === 'MERCHANT_NOT_FOUND') {
      return res.status(400).json({ message: 'Merchant not found' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

function createCouponHandler(req, res) {
  const { error, value } = createCouponSchema.validate({
    ...req.body,
    campaignId: Number(req.params.campaignId)
  });
  if (error) return res.status(400).json({ message: error.message });

  try {
    const result = createCoupon(req.user.id, value);
    res.json(result);
  } catch (err) {
    if (err.message === 'MERCHANT_NOT_FOUND') {
      return res.status(400).json({ message: 'Merchant not found' });
    }
    if (err.message === 'CAMPAIGN_NOT_FOUND') {
      return res.status(404).json({ message: 'Campaign not found' });
    }
    if (err.message === 'NOT_OWNER') {
      return res.status(403).json({ message: 'Not your campaign' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

function analyticsHandler(req, res) {
  try {
    const stats = getMerchantAnalytics(req.user.id);
    res.json(stats);
  } catch (err) {
    if (err.message === 'MERCHANT_NOT_FOUND') {
      return res.status(400).json({ message: 'Merchant not found' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  createCampaignHandler,
  listCampaignsHandler,
  createCouponHandler,
  analyticsHandler
};
