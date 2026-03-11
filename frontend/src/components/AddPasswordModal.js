import React, { useState } from 'react';
import { generatePassword, calculatePasswordStrength } from '../crypto/crypto';

function AddPasswordModal({ onClose, onAdd }) {
    const [formData, setFormData] = useState({
        website: '',
        username: '',
        password: '',
        notes: ''
    });

    const [showPassword, setShowPassword] = useState(false);

    const passwordStrength = calculatePasswordStrength(formData.password);

    const handleGenerate = () => {
        const generated = generatePassword({
            length: 20,
            useUppercase: true,
            useLowercase: true,
            useNumbers: true,
            useSymbols: true
        });

        setFormData({ ...formData, password: generated });
        setShowPassword(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!formData.website || !formData.username || !formData.password) {
            alert('Please fill in all required fields');
            return;
        }

        onAdd(formData);
    };

    const getStrengthClass = () => {
        const classes = ['weak', 'weak', 'fair', 'good', 'strong'];
        return classes[passwordStrength.score] || 'weak';
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <h3>Add New Password</h3>

                <form onSubmit={handleSubmit}>

                    {/* Website */}
                    <div className="form-group">
                        <label>Website *</label>
                        <input
                            type="text"
                            placeholder="e.g., facebook.com"
                            value={formData.website}
                            onChange={(e) =>
                                setFormData({ ...formData, website: e.target.value })
                            }
                            required
                        />
                    </div>

                    {/* Username */}
                    <div className="form-group">
                        <label>Username / Email *</label>
                        <input
                            type="text"
                            placeholder="e.g., user@email.com"
                            value={formData.username}
                            onChange={(e) =>
                                setFormData({ ...formData, username: e.target.value })
                            }
                            required
                        />
                    </div>

                    {/* Password */}
                    <div className="form-group">
                        <label>Password *</label>

                        <div style={{ display: 'flex', gap: '10px' }}>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Enter or generate password"
                                value={formData.password}
                                onChange={(e) =>
                                    setFormData({ ...formData, password: e.target.value })
                                }
                                required
                                style={{ flex: 1 }}
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="btn btn-secondary btn-small"
                            >
                                {showPassword ? 'Hide' : 'Show'}
                            </button>
                        </div>

                        {formData.password && (
                            <>
                                <div className="strength-meter">
                                    <div
                                        className={`strength-bar ${getStrengthClass()}`}
                                    />
                                </div>

                                <small style={{ color: '#666', marginTop: '5px' }}>
                                    Strength: {passwordStrength.label}
                                </small>
                            </>
                        )}

                        <button
                            type="button"
                            onClick={handleGenerate}
                            className="btn btn-secondary"
                            style={{ marginTop: '10px' }}
                        >
                            🎲 Generate Strong Password
                        </button>
                    </div>

                    {/* Notes */}
                    <div className="form-group">
                        <label>Notes (Optional)</label>
                        <textarea
                            placeholder="Additional information..."
                            value={formData.notes}
                            onChange={(e) =>
                                setFormData({ ...formData, notes: e.target.value })
                            }
                            rows="3"
                        />
                    </div>

                    {/* Buttons */}
                    <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                        <button type="submit" className="btn" style={{ flex: 1 }}>
                            Add Password
                        </button>

                        <button
                            type="button"
                            onClick={onClose}
                            className="btn btn-secondary"
                            style={{ flex: 1 }}
                        >
                            Cancel
                        </button>
                    </div>

                </form>
            </div>
        </div>
    );
}

export default AddPasswordModal;
