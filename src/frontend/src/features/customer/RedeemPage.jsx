import { useState } from 'react';
import api from '../../api/apiClient';

export default function RedeemPage() {
  const [code, setCode] = useState('');
  const [method, setMethod] = useState('code');
  const [message, setMessage] = useState('');

  const redeem = async () => {
    try {
      setMessage('');
      const res = await api.post('/customer/redeem', { code, method });
      if (res.data.success) {
        setMessage('Redemption successful!');
      } else {
        setMessage(`Failed: ${res.data.reason}`);
      }
    } catch (err) {
      setMessage(err.response?.data?.message || 'Redemption failed');
    }
  };

  return (
    <div className="form-grid">
      {message && <p className="text-muted">{message}</p>}

      <div>
        <div className="label">Coupon Code</div>
        <input
          className="input-field"
          placeholder="Enter coupon code"
          value={code}
          onChange={e => setCode(e.target.value)}
        />
      </div>

      <div>
        <div className="label">Redemption Method</div>
        <select
          className="input-field"
          value={method}
          onChange={e => setMethod(e.target.value)}
        >
          <option value="code">Code</option>
          <option value="qr">QR</option>
          <option value="otp">OTP</option>
        </select>
      </div>

      <button className="btn btn-primary" onClick={redeem}>
        Redeem
      </button>
    </div>
  );
}
