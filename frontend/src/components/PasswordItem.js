import React, { useState } from 'react';
import { calculatePasswordStrength } from '../crypto/crypto';

function PasswordItem({ password, onDelete, onUpdate }) {
  const [showPassword, setShowPassword] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({ ...password });

  const passwordStrength = calculatePasswordStrength(password.password);

  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text);
    alert(`${label} copied to clipboard!`);
  };

  const handleSave = () => {
    onUpdate(password.id, editData);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditData({ ...password });
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="password-item">
        <h3>Edit Password</h3>

        <div style={{ marginTop: '15px' }}>
          <div className="form-group" style={{ marginBottom: '15px' }}>
            <label>Website</label>
            <input
              type="text"
              value={editData.website}
              onChange={(e) =>
                setEditData({ ...editData, website: e.target.value })
              }
            />
          </div>

          <div className="form-group" style={{ marginBottom: '15px' }}>
            <label>Username</label>
            <input
              type="text"
              value={editData.username}
              onChange={(e) =>
                setEditData({ ...editData, username: e.target.value })
              }
            />
          </div>

          <div className="form-group" style={{ marginBottom: '15px' }}>
            <label>Password</label>
            <input
              type="text"
              value={editData.password}
              onChange={(e) =>
                setEditData({ ...editData, password: e.target.value })
              }
            />
          </div>

          <div className="form-group" style={{ marginBottom: '15px' }}>
            <label>Notes</label>
            <textarea
              value={editData.notes}
              onChange={(e) =>
                setEditData({ ...editData, notes: e.target.value })
              }
              rows="3"
              style={{
                width: '100%',
                padding: '12px',
                border: '2px solid #e0e0e0',
                borderRadius: '8px',
                fontSize: '14px',
                fontFamily: 'inherit',
                resize: 'vertical',
              }}
            />
          </div>

          <div className="password-actions">
            <button className="btn btn-small" onClick={handleSave}>
              Save Changes
            </button>
            <button
              className="btn btn-secondary btn-small"
              onClick={handleCancel}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="password-item">
      <h3>{password.website}</h3>

      <p>
        <strong>Username:</strong> {password.username}
      </p>

      <div className="password-display">
        <p style={{ margin: 0 }}>
          <strong>Password:</strong>{' '}
          {showPassword ? password.password : '••••••••••••'}
        </p>

        <button
          onClick={() => setShowPassword(!showPassword)}
          style={{
            padding: '5px 10px',
            background: '#f0f0f0',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '12px',
          }}
        >
          {showPassword ? 'Hide' : 'Show'}
        </button>
      </div>

      <p style={{ fontSize: '12px', color: '#666' }}>
        Strength:{' '}
        <span
          style={{
            color:
              passwordStrength.score >= 3
                ? '#2ecc71'
                : passwordStrength.score >= 2
                ? '#f39c12'
                : '#e74c3c',
            fontWeight: 'bold',
          }}
        >
          {passwordStrength.label}
        </span>
      </p>

      {password.notes && (
        <p
          style={{
            marginTop: '10px',
            padding: '10px',
            background: '#f8f9fa',
            borderRadius: '4px',
            fontSize: '13px',
          }}
        >
          <strong>Notes:</strong> {password.notes}
        </p>
      )}

      {password.createdAt && (
        <p style={{ fontSize: '11px', color: '#999', marginTop: '10px' }}>
          Created:{' '}
          {new Date(password.createdAt).toLocaleDateString()}
        </p>
      )}

      <div className="password-actions">
        <button
          className="btn btn-small"
          onClick={() => handleCopy(password.username, 'Username')}
        >
          Copy Username
        </button>

        <button
          className="btn btn-small"
          onClick={() => handleCopy(password.password, 'Password')}
        >
          Copy Password
        </button>

        <button
          className="btn btn-secondary btn-small"
          onClick={() => setIsEditing(true)}
        >
          Edit
        </button>

        <button
          className="btn btn-secondary btn-small"
          onClick={() => onDelete(password.id)}
          style={{
            background: '#e74c3c',
            color: 'white',
            border: 'none',
          }}
        >
          Delete
        </button>
      </div>
    </div>
  );
}

export default PasswordItem;
