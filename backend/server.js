require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');

const app = express();

/* =======================
   Middleware
======================= */

app.use(helmet());

app.use(
  cors({
    origin: [
      'http://localhost:3000',
      'http://localhost:5173',
    ],
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

/* =======================
   Rate Limiters
======================= */

const generalLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  standardHeaders: true,
  legacyHeaders: false,
});

const loginLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 5,
  message: {
    error: "Too many login attempts. Try again after 1 hour.",
  },
  skipSuccessfulRequests: true,
});

app.use('/api', generalLimiter);

/* =======================
   Routes
======================= */

const authRoutes = require('./routes/auth');
const vaultRoutes = require('./routes/vault');

app.use('/api/auth', authRoutes);
app.use('/api/vault', vaultRoutes);

/* =======================
   Health & Root
======================= */

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

app.get('/', (req, res) => {
  res.json({
    message: 'Password Manager API',
    version: '1.0.0',
  });
});

/* =======================
   404 Handler
======================= */

app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    path: req.originalUrl,
  });
});

/* =======================
   Global Error Handler
======================= */

app.use((err, req, res, next) => {
  console.error('GLOBAL ERROR:', err);

  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

/* =======================
   Start Server
======================= */

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   Password Manager API Server         ║
║   Running on port ${PORT}                ║
║   Environment: ${process.env.NODE_ENV}           ║
╚════════════════════════════════════════╝
`);
});