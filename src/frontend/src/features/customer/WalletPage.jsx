import { useEffect, useState } from 'react';
import api from '../../api/apiClient';

export default function WalletPage() {
  const [wallet, setWallet] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    try {
      setError('');
      const res = await api.get('/customer/wallet');
      setWallet(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load wallet');
    }
  };

  const redeemCoupon = async (code) => {
    try {
      setMessage('');
      setError('');
      const res = await api.post('/customer/redeem', { code, method: 'code' });
      if (res.data.success) {
        setMessage(`Coupon ${code} redeemed successfully!`);
        await load(); // Reload wallet
      } else {
        setError(`Redemption failed: ${res.data.reason}`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to redeem coupon');
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      {error && <div className="text-error" style={{ marginBottom: '1rem' }}>{error}</div>}
      {message && <p className="text-muted" style={{ marginBottom: '1rem', color: '#22c55e' }}>{message}</p>}
      <ul className="list">
        {wallet.length === 0 && (
          <li>
            <span className="text-muted">No coupons in wallet. Browse active coupons and claim them!</span>
          </li>
        )}
        {wallet.map((c) => (
          <li key={c.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
              <div style={{ flex: 1 }}>
                <strong>{c.campaign_name}</strong>
                <div className="meta">{c.description}</div>
                <div className="meta">Code: <span style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{c.code}</span></div>
                <div className="meta">
                  Claimed: {new Date(c.claimed_at).toLocaleDateString()} ·
                  Expires: {new Date(c.expiry_date).toLocaleDateString()}
                </div>
              </div>
              <button
                className="btn btn-primary btn-small"
                onClick={() => redeemCoupon(c.code)}
              >
                Redeem Now
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
