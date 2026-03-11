require('dotenv').config();
const { Pool } = require('pg');

// =============================
// PostgreSQL Connection Config
// =============================
const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'password_manager',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});


// =============================
// Schema (Safe Initialization)
// =============================
const schema = `

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  salt TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP,
  failed_attempts INTEGER DEFAULT 0,
  locked_until TIMESTAMP,

  -- Optional 2FA
  totp_secret VARCHAR(255),
  totp_enabled BOOLEAN DEFAULT FALSE,

  -- Email OTP verification
  is_verified BOOLEAN DEFAULT FALSE,
  verification_otp VARCHAR(6),
  otp_expires_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vaults (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  encrypted_data TEXT NOT NULL,
  last_modified TIMESTAMP DEFAULT NOW(),
  version INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS audit_log (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(50) NOT NULL,
  ip_address INET,
  user_agent TEXT,
  success BOOLEAN DEFAULT TRUE,
  timestamp TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_vaults_user_id ON vaults(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_user_id ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_log(timestamp);

`;


// =============================
// Database Initialization
// =============================
async function initializeDatabase() {
    try {
        console.log("Initializing database...");
        await pool.query(schema);
        console.log("✓ Database schema ready");
    } catch (err) {
        console.error("Database initialization failed:", err);
        process.exit(1);
    }
}


// =============================
// Connection Events
// =============================
pool.on('connect', () => {
    console.log('✓ Database connected successfully');
});

pool.on('error', (err) => {
    console.error('Unexpected database error:', err);
    process.exit(1);
});


// =============================
// Exports
// =============================
module.exports = {
    query: (text, params) => pool.query(text, params),
    pool,
    initializeDatabase
};