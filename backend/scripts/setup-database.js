require('dotenv').config();
const { Pool } = require('pg');

/**
 * Validate required environment variables
 */
const requiredEnv = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    console.error(`✗ Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

/**
 * PostgreSQL connection pool
 */
const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: false, // set true only if using cloud DB
});

/**
 * Database schema
 */
const schema = `
-- Drop existing tables (development only!)
DROP TABLE IF EXISTS audit_log CASCADE;
DROP TABLE IF EXISTS vaults CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  salt TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP,
  failed_attempts INTEGER DEFAULT 0,
  locked_until TIMESTAMP,
  totp_secret VARCHAR(255),
  totp_enabled BOOLEAN DEFAULT FALSE
);

CREATE TABLE vaults (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  encrypted_data TEXT NOT NULL,
  last_modified TIMESTAMP DEFAULT NOW(),
  version INTEGER DEFAULT 1
);

CREATE TABLE audit_log (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(50) NOT NULL,
  ip_address INET,
  user_agent TEXT,
  success BOOLEAN DEFAULT TRUE,
  timestamp TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_vaults_user_id ON vaults(user_id);
CREATE INDEX idx_audit_user_id ON audit_log(user_id);
CREATE INDEX idx_audit_timestamp ON audit_log(timestamp);

-- Demo user (FOR DEVELOPMENT ONLY)
INSERT INTO users (email, password_hash, salt)
VALUES (
  'demo@example.com',
  '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYqNx5z5Q5u',
  'demo_salt_123'
);
`;

async function setupDatabase() {
  let client;

  try {
    console.log('\n🔌 Connecting to PostgreSQL...');
    client = await pool.connect();
    console.log('✓ PostgreSQL connection successful');

    console.log('\n📦 Creating database schema...');
    await client.query(schema);

    console.log('\n✅ Database setup completed successfully!');
    console.log('✓ Tables: users, vaults, audit_log');
    console.log('✓ Indexes created');
    console.log('✓ Demo user inserted (development only)\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Database setup failed');
    console.error('--------------------------------');
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);
    console.error('--------------------------------\n');
    process.exit(1);
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

setupDatabase();
