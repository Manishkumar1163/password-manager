const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { sendVerificationEmail, generateOTP } = require('../config/email');

const JWT_SECRET = process.env.JWT_SECRET;
const SALT_ROUNDS = 12;

/**
 * POST /api/auth/register
 * Register a new user and send verification email
 */
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('masterPasswordHash').isLength({ min: 8 }),
  body('salt').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, masterPasswordHash, salt } = req.body;

    // Check if user already exists
    const existingUser = await db.query(
      'SELECT id, is_verified FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      if (existingUser.rows[0].is_verified) {
        return res.status(409).json({ error: 'User already exists' });
      } else {
        // User exists but not verified - resend OTP
        const otp = generateOTP();
        const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        await db.query(
          'UPDATE users SET verification_otp = $1, otp_expires_at = $2 WHERE email = $3',
          [otp, otpExpiry, email]
        );

        await sendVerificationEmail(email, otp);

        return res.status(200).json({
          message: 'Verification email resent',
          userId: existingUser.rows[0].id,
          requiresVerification: true
        });
      }
    }

    // Generate OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Hash password
    const passwordHash = await bcrypt.hash(masterPasswordHash, SALT_ROUNDS);

    // Insert user (unverified)
    const result = await db.query(
      `INSERT INTO users (email, password_hash, salt, is_verified, verification_otp, otp_expires_at, created_at) 
       VALUES ($1, $2, $3, FALSE, $4, $5, NOW()) 
       RETURNING id, email, is_verified`,
      [email, passwordHash, salt, otp, otpExpiry]
    );

    const user = result.rows[0];

    // Create empty vault
    await db.query(
      'INSERT INTO vaults (user_id, encrypted_data, last_modified) VALUES ($1, $2, NOW())',
      [user.id, '']
    );

    // Send verification email
    const emailSent = await sendVerificationEmail(email, otp);

    if (!emailSent) {
      return res.status(500).json({ 
        error: 'Failed to send verification email. Please try again.' 
      });
    }

    // Log registration
    await db.query(
      'INSERT INTO audit_log (user_id, action, ip_address, user_agent, success) VALUES ($1, $2, $3, $4, $5)',
      [user.id, 'register', req.ip, req.get('user-agent'), true]
    );

    res.status(201).json({
      message: 'Registration successful. Please check your email for verification code.',
      userId: user.id,
      requiresVerification: true
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

/**
 * POST /api/auth/verify-email
 * Verify email with OTP
 */
router.post('/verify-email', [
  body('email').isEmail().normalizeEmail(),
  body('otp').isLength({ min: 6, max: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, otp } = req.body;

    // Get user
    const result = await db.query(
      'SELECT id, verification_otp, otp_expires_at, is_verified FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    // Check if already verified
    if (user.is_verified) {
      return res.status(400).json({ error: 'Email already verified' });
    }

    // Check OTP expiry
    if (new Date() > new Date(user.otp_expires_at)) {
      return res.status(400).json({ 
        error: 'Verification code expired. Please request a new one.' 
      });
    }

    // Verify OTP
    if (user.verification_otp !== otp) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    // Mark as verified
    await db.query(
      'UPDATE users SET is_verified = TRUE, verification_otp = NULL, otp_expires_at = NULL WHERE id = $1',
      [user.id]
    );

    // Log verification
    await db.query(
      'INSERT INTO audit_log (user_id, action, ip_address, success) VALUES ($1, $2, $3, $4)',
      [user.id, 'email_verified', req.ip, true]
    );

    res.json({
      message: 'Email verified successfully! You can now login.',
      verified: true
    });

  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({ error: 'Verification failed' });
  }
});

/**
 * POST /api/auth/resend-otp
 * Resend verification OTP
 */
router.post('/resend-otp', [
  body('email').isEmail().normalizeEmail()
], async (req, res) => {
  try {
    const { email } = req.body;

    const result = await db.query(
      'SELECT id, is_verified FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    if (user.is_verified) {
      return res.status(400).json({ error: 'Email already verified' });
    }

    // Generate new OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    await db.query(
      'UPDATE users SET verification_otp = $1, otp_expires_at = $2 WHERE id = $3',
      [otp, otpExpiry, user.id]
    );

    await sendVerificationEmail(email, otp);

    res.json({ message: 'Verification code resent to your email' });

  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({ error: 'Failed to resend code' });
  }
});

/**
 * POST /api/auth/login
 * Authenticate user (only if email verified)
 */
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('masterPasswordHash').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, masterPasswordHash } = req.body;

    // Get user
    const result = await db.query(
      'SELECT id, email, password_hash, salt, is_verified, failed_attempts, locked_until FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // CHECK: Email verification
    if (!user.is_verified) {
      return res.status(403).json({ 
        error: 'Please verify your email before logging in',
        requiresVerification: true
      });
    }

    // Check if account is locked
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      return res.status(423).json({ 
        error: 'Account locked due to too many failed attempts',
        lockedUntil: user.locked_until
      });
    }

    // Verify password
    const validPassword = await bcrypt.compare(masterPasswordHash, user.password_hash);

    if (!validPassword) {
      const newFailedAttempts = user.failed_attempts + 1;
      let lockUntil = null;

      if (newFailedAttempts >= 5) {
        lockUntil = new Date(Date.now() + 60 * 60 * 1000);
      }

      await db.query(
        'UPDATE users SET failed_attempts = $1, locked_until = $2 WHERE id = $3',
        [newFailedAttempts, lockUntil, user.id]
      );

      await db.query(
        'INSERT INTO audit_log (user_id, action, ip_address, user_agent, success) VALUES ($1, $2, $3, $4, $5)',
        [user.id, 'login_failed', req.ip, req.get('user-agent'), false]
      );

      return res.status(401).json({ 
        error: 'Invalid credentials',
        attemptsRemaining: Math.max(0, 5 - newFailedAttempts)
      });
    }

    // Reset failed attempts
    await db.query(
      'UPDATE users SET failed_attempts = 0, locked_until = NULL, last_login = NOW() WHERE id = $1',
      [user.id]
    );

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    await db.query(
      'INSERT INTO audit_log (user_id, action, ip_address, user_agent, success) VALUES ($1, $2, $3, $4, $5)',
      [user.id, 'login_success', req.ip, req.get('user-agent'), true]
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email
      },
      salt: user.salt
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;