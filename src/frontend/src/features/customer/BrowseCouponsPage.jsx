import { useEffect, useState } from 'react';
import api from '../../api/apiClient';

export default function BrowseCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [message, setMessage] = useState('');

  const load = async () => {
    try {
      const res = await api.get('/customer/coupons/active');
      setCoupons(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const claimCoupon = async (code) => {
    try {
      setMessage('');
      const res = await api.post('/customer/wallet/claim', { code });
      if (res.data.claimed) {
        setMessage(`Coupon ${code} claimed successfully! Check your wallet.`);
        // Optionally reload the list
        await load();
      }
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to claim coupon');
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      {message && <p className="text-muted" style={{ marginBottom: '1rem' }}>{message}</p>}
      <ul className="list">
        {coupons.length === 0 && (
          <li>
            <span className="text-muted">No active coupons right now.</span>
          </li>
        )}
        {coupons.map((c) => (
          <li key={c.code}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
              <div style={{ flex: 1 }}>
                <strong>{c.campaign_name}</strong>
                <div className="meta">{c.description}</div>
                <div className="meta">
                  Code: {c.code} · Discount: {c.discount_type === 'flat' ? `₹${c.discount_value}` : `${c.discount_value}%`}
                </div>
                <div className="meta">Expires: {new Date(c.expiry_date).toLocaleDateString()}</div>
              </div>
              <button
                className="btn btn-primary btn-small"
                onClick={() => claimCoupon(c.code)}
              >
                Claim to Wallet
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
