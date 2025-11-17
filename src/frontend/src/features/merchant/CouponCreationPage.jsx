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

export default function CouponCreationPage() {
  const [campaignForm, setCampaignForm] = useState({
    name: '',
    description: '',
    discount_type: 'flat',
    discount_value: 10,
    start_date: '',
    end_date: ''
  });
  const [campaigns, setCampaigns] = useState([]);
  const [message, setMessage] = useState('');

  const loadCampaigns = async () => {
    try {
      const res = await api.get('/merchant/campaigns');
      setCampaigns(res.data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadCampaigns();
  }, []);

  const createCampaign = async () => {
    try {
      setMessage('');
      await api.post('/merchant/campaigns', campaignForm);
      setMessage('Campaign created successfully');
      setCampaignForm({
        ...campaignForm,
        name: '',
        description: '',
        start_date: '',
        end_date: ''
      });
      await loadCampaigns();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to create campaign');
    }
  };

  const createCoupon = async (campaignId) => {
    const expiry = window.prompt('Enter coupon expiry (DD-MM-YYYY):');
    if (!expiry) return;
    try {
      // Convert DD-MM-YYYY to YYYY-MM-DD for backend
      const parts = expiry.split('-');
      const formattedExpiry = parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : expiry;
      
      const res = await api.post(`/merchant/campaigns/${campaignId}/coupons`, {
        expiry_date: formattedExpiry,
        max_redemptions: 1
      });
      alert('Coupon created: ' + res.data.code);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create coupon');
    }
  };

  return (
    <>
      {message && <p className="text-muted">{message}</p>}

      <div className="form-grid">
        <div>
          <div className="label">Campaign Name</div>
          <input
            className="input-field"
            placeholder="Diwali Mega Sale"
            value={campaignForm.name}
            onChange={e =>
              setCampaignForm({ ...campaignForm, name: e.target.value })
            }
          />
        </div>

        <div>
          <div className="label">Description</div>
          <input
            className="input-field"
            placeholder="Flat ₹200 off on orders above ₹999"
            value={campaignForm.description}
            onChange={e =>
              setCampaignForm({ ...campaignForm, description: e.target.value })
            }
          />
        </div>

        <div>
          <div className="label">Discount Value</div>
          <input
            className="input-field"
            type="number"
            value={campaignForm.discount_value}
            onChange={e =>
              setCampaignForm({
                ...campaignForm,
                discount_value: Number(e.target.value)
              })
            }
          />
        </div>

        <div>
          <div className="label">Start Date</div>
          <input
            className="input-field"
            type="date"
            value={campaignForm.start_date}
            onChange={e =>
              setCampaignForm({ ...campaignForm, start_date: e.target.value })
            }
          />
        </div>

        <div>
          <div className="label">End Date</div>
          <input
            className="input-field"
            type="date"
            value={campaignForm.end_date}
            onChange={e =>
              setCampaignForm({ ...campaignForm, end_date: e.target.value })
            }
          />
        </div>

        <button className="btn btn-primary" onClick={createCampaign}>
          Create Campaign
        </button>
      </div>

      <div style={{ marginTop: 18 }}>
        <div className="label">Existing Campaigns</div>
        <ul className="list">
          {campaigns.length === 0 && (
            <li>
              <span className="text-muted">No campaigns yet.</span>
            </li>
          )}
          {campaigns.map((c) => (
            <li key={c.id}>
              <div>
                <strong>{c.name}</strong>
                <div className="meta">
                  {formatDate(c.start_date)} → {formatDate(c.end_date)}
                </div>
              </div>
              <button
                className="btn btn-outline btn-small"
                onClick={() => createCoupon(c.id)}
              >
                Generate Coupon
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
