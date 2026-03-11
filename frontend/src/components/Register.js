import React, { useState } from 'react';
import { authAPI } from '../api/api';
import {
  generateSalt,
  hashMasterPassword,
  calculatePasswordStrength,
} from '../crypto/crypto';

function Register({ onRegisterSuccess, onSwitchToLogin }) {
  const [email, setEmail] = useState('');
  const [masterPassword, setMasterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordStrength = calculatePasswordStrength(masterPassword);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation
    if (masterPassword.length < 12) {
      setError('Master password must be at least 12 characters long');
      return;
    }

    if (masterPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (passwordStrength.score < 2) {
      setError('Password is too weak. Please use a stronger password.');
      return;
    }

    setLoading(true);

    try {
      // Generate random salt
      const salt = generateSalt();

      // Hash master password
      const passwordHash = await hashMasterPassword(masterPassword);

      // Call backend register API
      const response = await authAPI.register(email, passwordHash, salt);

      setSuccess(
        response.message ||
          'Account created. OTP sent to your email.'
      );

      // Redirect to OTP verification screen
      setTimeout(() => {
        onRegisterSuccess(email); // pass email for OTP verification
      }, 1500);

    } catch (err) {
      console.error('Registration error:', err);
      setError(
        err.response?.data?.error ||
          'Registration failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getStrengthClass = () => {
    const classes = ['weak', 'weak', 'fair', 'good', 'strong'];
    return classes[passwordStrength.score] || 'weak';
  };

  return (
    <div className="container">
      <div className="header">
        <h1>🔐 Create Account</h1>
        <p>Your passwords will be encrypted with zero-knowledge</p>
      </div>

      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            required
            autoComplete="email"
          />
        </div>

        <div className="form-group">
          <label>Master Password</label>
          <input
            type="password"
            value={masterPassword}
            onChange={(e) => setMasterPassword(e.target.value)}
            placeholder="Create a strong master password"
            required
            autoComplete="new-password"
            minLength={12}
          />

          {masterPassword && (
            <>
              <div className="strength-meter">
                <div
                  className={`strength-bar ${getStrengthClass()}`}
                />
              </div>
              <small
                style={{
                  color: '#666',
                  marginTop: '5px',
                  display: 'block',
                }}
              >
                Strength: {passwordStrength.label}
              </small>
            </>
          )}
        </div>

        <div className="form-group">
          <label>Confirm Master Password</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm your master password"
            required
            autoComplete="new-password"
          />
        </div>

        <div
          style={{
            background: '#fff3cd',
            padding: '12px',
            borderRadius: '8px',
            fontSize: '13px',
            marginBottom: '20px',
            border: '1px solid #ffd700',
          }}
        >
          ⚠️ <strong>Important:</strong> Your master password
          cannot be recovered. Make sure to remember it or
          store it securely.
        </div>

        <button
          type="submit"
          className="btn"
          disabled={loading}
        >
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>

      <div className="link">
        Already have an account?{' '}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            onSwitchToLogin();
          }}
        >
          Login here
        </a>
      </div>
    </div>
  );
}

export default Register;