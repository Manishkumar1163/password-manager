import React, { useState } from "react";
import { authAPI } from "../api/api";
import api from "../api/api";
import { deriveMasterKey, hashMasterPassword } from "../crypto/crypto";

function Login({ onLoginSuccess, onSwitchToRegister }) {

  const [email, setEmail] = useState("");
  const [masterPassword, setMasterPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {

    e.preventDefault();

    setError("");
    setLoading(true);

    try {

      const passwordHash = await hashMasterPassword(masterPassword);

      const response = await authAPI.login(email, passwordHash);

      const masterKey = await deriveMasterKey(
        masterPassword,
        response.salt
      );

      // Save token
      localStorage.setItem("token", response.token);

      // ⭐ Set axios auth header
      api.defaults.headers.common["Authorization"] =
        `Bearer ${response.token}`;

      onLoginSuccess(response.token, masterKey, email);

    } catch (err) {

      console.error("Login error:", err);

      setError(
        err.response?.data?.error ||
        "Login failed. Please try again."
      );

    } finally {

      setLoading(false);

    }
  };

  return (
    <div className="container">

      <div className="header">
        <h1>🔐 Password Manager</h1>
        <p>Zero-Knowledge Encryption</p>
      </div>

      {error && <div className="error">{error}</div>}

      <form onSubmit={handleSubmit}>

        <div className="form-group">
          <label>Email Address</label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label>Master Password</label>

          <input
            type="password"
            value={masterPassword}
            onChange={(e) => setMasterPassword(e.target.value)}
            required
          />
        </div>

        <button className="btn" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>

      </form>

      <div className="link">
        Don’t have an account?{" "}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            onSwitchToRegister();
          }}
        >
          Register here
        </a>
      </div>

    </div>
  );
}

export default Login;