require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./modules/auth/auth.routes');
const merchantRoutes = require('./modules/merchant/merchant.routes');
const couponRoutes = require('./modules/coupons/coupon.routes');
const customerRoutes = require('./modules/customer/customer.routes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'Couponify API' });
});

app.use('/api/auth', authRoutes);        // CV-4, CV-8
app.use('/api/merchant', merchantRoutes); // CV-5, S2-01, S2-02
app.use('/api/coupons', couponRoutes);    // CV-6
app.use('/api/customer', customerRoutes); // S2-03, S2-04, S2-05

module.exports = app;
