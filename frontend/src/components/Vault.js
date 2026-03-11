import React, { useState, useEffect } from 'react';
import { vaultAPI } from '../api/api';
import {
  encryptVault,
  decryptVault,
} from '../crypto/crypto';
import PasswordItem from './PasswordItem';
import AddPasswordModal from './AddPasswordModal';

function Vault({ masterKey, userEmail, onLogout }) {
  const [vault, setVault] = useState({ passwords: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

useEffect(() => {

  const token = localStorage.getItem("token");

  if (!token) {
    setError("Authentication required");
    setLoading(false);
    return;
  }

  if (masterKey) {
    loadVault();
  }

}, [masterKey]);

  const loadVault = async () => {
    try {
      setLoading(true);
      const response = await vaultAPI.get();

      if (
        response.encryptedData &&
        response.encryptedData.trim() !== ''
      ) {
        const decrypted = await decryptVault(
          response.encryptedData,
          masterKey
        );
        setVault(decrypted);
      } else {
        setVault({ passwords: [] });
      }
    } catch (err) {
      console.error('Failed to load vault:', err);
      setError(
        'Failed to load your passwords. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const saveVault = async (updatedVault) => {
    try {
      setSaving(true);
      const encrypted = await encryptVault(
        updatedVault,
        masterKey
      );
      await vaultAPI.save(encrypted);
      setVault(updatedVault);
      setError('');
    } catch (err) {
      console.error('Failed to save vault:', err);
      setError(
        'Failed to save changes. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddPassword = async (newEntry) => {
    const updatedVault = {
      ...vault,
      passwords: [
        ...vault.passwords,
        {
          ...newEntry,
          id: Date.now().toString(),
          createdAt: new Date().toISOString(),
        },
      ],
    };

    await saveVault(updatedVault);
    setShowAddModal(false);
  };

  const handleDeletePassword = async (id) => {
    if (
      !window.confirm(
        'Are you sure you want to delete this password?'
      )
    ) {
      return;
    }

    const updatedVault = {
      ...vault,
      passwords: vault.passwords.filter(
        (p) => p.id !== id
      ),
    };

    await saveVault(updatedVault);
  };

  const handleUpdatePassword = async (id, updates) => {
    const updatedVault = {
      ...vault,
      passwords: vault.passwords.map((p) =>
        p.id === id
          ? {
              ...p,
              ...updates,
              updatedAt: new Date().toISOString(),
            }
          : p
      ),
    };

    await saveVault(updatedVault);
  };

  const filteredPasswords = vault.passwords.filter(
    (p) =>
      p.website
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      p.username
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      (p.notes &&
        p.notes
          .toLowerCase()
          .includes(searchQuery.toLowerCase()))
  );

  if (loading) {
    return (
      <div className="container vault-container">
        <div className="loading">
          Loading your vault...
        </div>
      </div>
    );
  }

  return (
    <div className="container vault-container">
      <div className="vault-header">
        <div>
          <h2>🔐 Your Vault</h2>
          <p
            style={{
              color: '#666',
              fontSize: '14px',
              marginTop: '5px',
            }}
          >
            Logged in as: {userEmail}
          </p>
        </div>

        <button
          className="logout-btn"
          onClick={onLogout}
        >
          Logout
        </button>
      </div>

      {error && <div className="error">{error}</div>}
      {saving && (
        <div className="success">Saving changes...</div>
      )}

      <div style={{ marginBottom: '20px' }}>
        <input
          type="text"
          placeholder="Search passwords..."
          value={searchQuery}
          onChange={(e) =>
            setSearchQuery(e.target.value)
          }
          style={{
            width: '100%',
            padding: '12px',
            border: '2px solid #e0e0e0',
            borderRadius: '8px',
            fontSize: '14px',
            marginBottom: '15px',
          }}
        />

        <button
          className="btn"
          onClick={() => setShowAddModal(true)}
          style={{ marginBottom: '20px' }}
        >
          + Add New Password
        </button>
      </div>

      {filteredPasswords.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '40px',
            color: '#666',
          }}
        >
          {searchQuery ? (
            <p>
              No passwords found matching "
              {searchQuery}"
            </p>
          ) : (
            <>
              <p
                style={{
                  fontSize: '48px',
                  marginBottom: '20px',
                }}
              >
                🔒
              </p>
              <p>Your vault is empty</p>
              <p>
                Click "Add New Password" to get started
              </p>
            </>
          )}
        </div>
      ) : (
        <div>
          <p
            style={{
              color: '#666',
              marginBottom: '15px',
            }}
          >
            {filteredPasswords.length} password
            {filteredPasswords.length !== 1
              ? 's'
              : ''}{' '}
            stored
          </p>

          {filteredPasswords.map((password) => (
            <PasswordItem
              key={password.id}
              password={password}
              onDelete={handleDeletePassword}
              onUpdate={handleUpdatePassword}
            />
          ))}
        </div>
      )}

      {showAddModal && (
        <AddPasswordModal
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddPassword}
        />
      )}
    </div>
  );
}

export default Vault;
