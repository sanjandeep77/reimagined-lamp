import { useState } from 'react';
import api from '../../api/apiClient';
import CouponValidationWidget from './CouponValidationWidget';

export default function ApplyCouponPage() {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isValid, setIsValid] = useState(false);

  const validateCoupon = async () => {
    try {
      setMessage('');
      setError('');
      setIsValid(false);
      const res = await api.post('/coupons/validate', { code });
      if (res.data.valid) {
        setMessage('Coupon is valid! You can now claim it to your wallet.');
        setIsValid(true);
      } else {
        setError(`Coupon invalid: ${res.data.reason}`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to validate coupon');
    }
  };

  const claimCoupon = async () => {
    try {
      setMessage('');
      setError('');
      const res = await api.post('/customer/wallet/claim', { code });
      if (res.data.claimed) {
        setMessage(`Coupon ${code} claimed successfully! Check your wallet to redeem it.`);
        setCode('');
        setIsValid(false);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to claim coupon');
    }
  };

  return (
    <>
      {error && <div className="text-error" style={{ marginBottom: '1rem' }}>{error}</div>}
      {message && <p className="text-muted" style={{ marginBottom: '1rem', color: isValid ? '#22c55e' : '#9ca3af' }}>{message}</p>}

      <div className="form-grid">
        <div>
          <div className="label">Coupon Code</div>
          <input
            className="input-field"
            placeholder="Enter coupon code"
            value={code}
            onChange={e => setCode(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-outline" onClick={validateCoupon} style={{ flex: 1 }}>
            Validate Coupon
          </button>
          {isValid && (
            <button className="btn btn-primary" onClick={claimCoupon} style={{ flex: 1 }}>
              Claim to Wallet
            </button>
          )}
        </div>
      </div>

      <CouponValidationWidget />
    </>
  );
}
