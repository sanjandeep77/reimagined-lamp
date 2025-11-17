import { useState } from 'react';
import api from '../../api/apiClient';

export default function MerchantLoginPage({ onLogin }) {
  const [form, setForm] = useState({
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
      
      if (!form.email.trim()) {
        setError('Please enter your email');
        return;
      }
      
      if (!isValidEmail(form.email)) {
        setError('Please enter a valid email address');
        return;
      }
      
      if (!form.password) {
        setError('Please enter your password');
        return;
      }
      
      const res = await api.post('/auth/login', form);
      if (res.data.role !== 'merchant') {
        setError('This account is not a merchant account.');
        return;
      }
      onLogin(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
  };

  return (
    <div className="form-grid">
      {error && <div className="text-error">{error}</div>}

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
        Sign In
      </button>
    </div>
  );
}
