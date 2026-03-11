import React, { useState, useEffect } from "react";
import Login from "./components/Login";
import Register from "./components/Register";
import VerifyEmail from "./components/VerifyEmail";
import Vault from "./components/Vault";
import { authAPI } from "./api/api";
import api from "./api/api"; // ⭐ important

function App() {

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [masterKey, setMasterKey] = useState(null);
  const [userEmail, setUserEmail] = useState("");
  const [view, setView] = useState("login");
  const [pendingEmail, setPendingEmail] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {

    const checkAuth = async () => {

      const token = localStorage.getItem("token");
      const savedKey = sessionStorage.getItem("masterKey");
      const savedEmail = localStorage.getItem("userEmail");

      // ⭐ Attach token to axios globally
      if (token) {
        api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      }

      if (token && savedKey && savedEmail) {

        try {

          await authAPI.verify();

          setIsAuthenticated(true);
          setMasterKey(JSON.parse(savedKey));
          setUserEmail(savedEmail);

        } catch (error) {

          localStorage.removeItem("token");
          sessionStorage.removeItem("masterKey");
          localStorage.removeItem("userEmail");

        }

      }

      setLoading(false);

    };

    checkAuth();

  }, []);

  const handleLoginSuccess = (token, key, email) => {

    localStorage.setItem("token", token);
    sessionStorage.setItem("masterKey", JSON.stringify(Array.from(key)));
    localStorage.setItem("userEmail", email);

    setIsAuthenticated(true);
    setMasterKey(key);
    setUserEmail(email);

  };

  const handleRegisterNeedsVerification = (email) => {
    setPendingEmail(email);
    setView("verify");
  };

  const handleVerified = () => {
    setView("login");
    setPendingEmail("");
  };

  const handleLogout = () => {

    localStorage.removeItem("token");
    sessionStorage.removeItem("masterKey");
    localStorage.removeItem("userEmail");

    setIsAuthenticated(false);
    setMasterKey(null);
    setUserEmail("");

  };

  if (loading) {

    return (
      <div className="app">
        <div className="loading">Loading...</div>
      </div>
    );

  }

  if (isAuthenticated && masterKey) {

    return (
      <div className="app">
        <Vault
          masterKey={new Uint8Array(masterKey)}
          userEmail={userEmail}
          onLogout={handleLogout}
        />
      </div>
    );

  }

  return (

    <div className="app">

      {view === "login" && (
        <Login
          onLoginSuccess={handleLoginSuccess}
          onSwitchToRegister={() => setView("register")}
        />
      )}

      {view === "register" && (
        <Register
          onRegisterSuccess={handleRegisterNeedsVerification}
          onSwitchToLogin={() => setView("login")}
        />
      )}

      {view === "verify" && (
        <VerifyEmail
          email={pendingEmail}
          onVerified={handleVerified}
          onBack={() => setView("register")}
        />
      )}

    </div>

  );
}

export default App; 