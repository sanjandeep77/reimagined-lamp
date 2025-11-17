import { useState } from 'react';
import api from '../../api/apiClient';

export default function MerchantRegisterPage({ onLogin }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [error, setError] = useState('');

  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const submit = async () => {
    try {
      setError('');
      
      if (!form.name.trim()) {
        setError('Please enter merchant name');
        return;
      }
      
      if (!form.email.trim()) {
        setError('Please enter your email');
        return;
      }
      
      if (!isValidEmail(form.email)) {
        setError('Please enter a valid email address');
        return;
      }
      
      if (!form.password || form.password.length < 6) {
        setError('Password must be at least 6 characters long');
        return;
      }
      
      const res = await api.post('/auth/register-merchant', form);
      onLogin(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="form-grid">
      {error && <div className="text-error">{error}</div>}

      <div>
        <div className="label">Merchant Name</div>
        <input
          className="input-field"
          placeholder="Acme Stores"
          value={form.name}
          onChange={e => setForm({ ...form, name: e.target.value })}
        />
      </div>

      <div>
        <div className="label">Email</div>
        <input
          className="input-field"
          type="email"
          placeholder="you@business.com"
          value={form.email}
          onChange={e => setForm({ ...form, email: e.target.value })}
          required
        />
      </div>

      <div>
        <div className="label">Password</div>
        <input
          className="input-field"
          type="password"
          placeholder="••••••••"
          value={form.password}
          onChange={e => setForm({ ...form, password: e.target.value })}
        />
      </div>

      <button className="btn btn-primary" onClick={submit}>
        Create Merchant Account
      </button>
    </div>
  );
}
