import { useEffect, useState } from 'react';
import api from '../../api/apiClient';

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
};

export default function MerchantAnalyticsPage() {
  const [stats, setStats] = useState(null);

  const load = async () => {
    try {
      const res = await api.get('/merchant/analytics');
      setStats(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (!stats) {
    return <p className="text-muted">Loading analytics...</p>;
  }

  return (
    <div>
      <div className="form-grid">
        <div className="chip">
          Total campaigns: {stats.totalCampaigns}
        </div>
        <div className="chip">
          Active campaigns: {stats.activeCampaigns}
        </div>
        <div className="chip">
          Coupons issued: {stats.totalCoupons}
        </div>
        <div className="chip">
          Successful redemptions: {stats.totalRedemptions}
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <div className="label">Redemptions by Day (last 7)</div>
        <ul className="list">
          {stats.redemptionsByDay.length === 0 && (
            <li>
              <span className="text-muted">No redemptions yet.</span>
            </li>
          )}
          {stats.redemptionsByDay.map((r) => (
            <li key={r.day}>
              <div>
                <strong>{formatDate(r.day)}</strong>
              </div>
              <span className="meta">{r.count} redemptions</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
