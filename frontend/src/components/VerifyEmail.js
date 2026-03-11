import React, { useState } from 'react';
import axios from 'axios';

function VerifyEmail({ email, onVerified, onBack }) {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (otp.length !== 6) {
      setError('Please enter a 6-digit code');
      return;
    }

    setLoading(true);

    try {

      const response = await axios.post('/api/auth/verify-email', {
        email: email,
        code: otp   // ✅ FIXED (was otp before)
      });

      setSuccess(response.data.message);

      setTimeout(() => {
        onVerified();
      }, 1500);

    } catch (err) {
      setError(err.response?.data?.error || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setError('');
    setSuccess('');

    try {

      const response = await axios.post('/api/auth/resend-code', {
        email: email
      });

      setSuccess(response.data.message);

    } catch (err) {
      setError(err.response?.data?.error || 'Failed to resend code');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="container">
      <div className="header">
        <h1>📧 Verify Your Email</h1>
        <p>We've sent a verification code to</p>
        <p style={{ color: '#667eea', fontWeight: 'bold' }}>{email}</p>
      </div>

      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <form onSubmit={handleVerify}>
        <div className="form-group">
          <label>Enter 6-Digit Code</label>

          <input
            type="text"
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
            }
            placeholder="000000"
            required
            maxLength="6"
            style={{
              textAlign: 'center',
              fontSize: '24px',
              letterSpacing: '8px',
              fontFamily: 'monospace'
            }}
          />

          <small style={{ color: '#666', marginTop: '5px', display: 'block' }}>
            Code expires in 10 minutes
          </small>
        </div>

        <button type="submit" className="btn" disabled={loading}>
          {loading ? 'Verifying...' : 'Verify Email'}
        </button>

      </form>

      <div style={{ marginTop: '20px', textAlign: 'center' }}>
        <p style={{ color: '#666', fontSize: '14px' }}>
          Didn't receive the code?
        </p>

        <button
          onClick={handleResend}
          className="btn btn-secondary"
          disabled={resending}
          style={{ marginTop: '10px' }}
        >
          {resending ? 'Sending...' : 'Resend Code'}
        </button>

      </div>

      <div className="link">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            onBack();
          }}
        >
          ← Back to Registration
        </a>
      </div>

      <div
        style={{
          marginTop: '30px',
          padding: '15px',
          background: '#e3f2fd',
          borderRadius: '8px',
          fontSize: '13px'
        }}
      >
        <strong>💡 Tip:</strong> Check your spam/junk folder if you don't see the email.
      </div>

    </div>
  );
}

export default VerifyEmail;