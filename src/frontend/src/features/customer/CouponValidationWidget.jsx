import { useState } from 'react';
import api from '../../api/apiClient';

export default function CouponValidationWidget() {
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const validate = async () => {
    try {
      setError('');
      const res = await api.post('/coupons/validate', { code });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Validation failed');
      setResult(null);
    }
  };

  return (
    <div style={{ marginTop: 18 }}>
      <div className="label">Quick Validate</div>
      <div className="form-grid">
        <input
          className="input-field"
          placeholder="Check another code..."
          value={code}
          onChange={e => setCode(e.target.value)}
        />
        <button className="btn btn-outline btn-small" onClick={validate}>
          Validate
        </button>
      </div>

      {error && <div className="text-error">{error}</div>}

      {result && (
        <div className="code-block">
          <pre style={{ margin: 0 }}>
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
