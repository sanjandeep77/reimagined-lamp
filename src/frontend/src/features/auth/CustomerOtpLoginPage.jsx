import { useState } from 'react';
import api from '../../api/apiClient';

export default function CustomerOtpLoginPage({ onLogin }) {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [serverOtp, setServerOtp] = useState('');
  const [step, setStep] = useState('request');
  const [error, setError] = useState('');

  const isValidPhone = (phone) => {
    // Validate phone number format (10 digits or with country code)
    const phoneRegex = /^[+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,9}$/;
    return phoneRegex.test(phone.replace(/\s/g, '')) && phone.replace(/[^0-9]/g, '').length >= 10;
  };

  const requestOtp = async () => {
    try {
      setError('');
      
      if (!phone.trim()) {
        setError('Please enter your phone number');
        return;
      }
      
      if (!isValidPhone(phone)) {
        setError('Please enter a valid phone number (minimum 10 digits)');
        return;
      }
      
      const res = await api.post('/auth/customer-otp/request', { phone });
      setServerOtp(res.data.otp); // demo only
      setStep('verify');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to request OTP');
    }
  };

  const verifyOtp = async () => {
    try {
      setError('');
      const res = await api.post('/auth/customer-otp/verify', { phone, code: otp });
      onLogin(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'OTP verification failed');
    }
  };

  return (
    <div className="form-grid">
      {error && <div className="text-error">{error}</div>}

      <div>
        <div className="label">Phone</div>
        <input
          className="input-field"
          type="tel"
          placeholder="+91 9XXXXXXXXX"
          value={phone}
          onChange={e => setPhone(e.target.value)}
          disabled={step === 'verify'}
          pattern="[+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,9}"
          title="Please enter a valid phone number"
        />
      </div>

      {step === 'request' && (
        <button className="btn btn-primary" onClick={requestOtp}>
          Send OTP
        </button>
      )}

      {step === 'verify' && (
        <>
          <div>
            <div className="label">OTP</div>
            <input
              className="input-field"
              placeholder="Enter OTP"
              value={otp}
              onChange={e => setOtp(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" onClick={verifyOtp}>
            Verify & Login
          </button>
          <p className="text-muted">
            Demo OTP: <span className="chip">{serverOtp}</span>
          </p>
        </>
      )}
    </div>
  );
}
