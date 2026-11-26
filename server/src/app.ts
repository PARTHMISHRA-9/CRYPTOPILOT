import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import apiRouter from './routes/api';
import { rateLimitByIP } from './middleware/rateLimiter';
import { handleRazorpayWebhook, handleStripeDepositWebhook } from './controllers/walletController';

const app = express();

// Security headers
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));

// Compression
app.use(compression());

// CORS
app.use(cors({ origin: '*', credentials: true }));

// Rate limiting (global)
app.use(rateLimitByIP(200, 60));

// Razorpay needs the raw body for HMAC verification
app.post('/api/payments/razorpay/webhook', express.raw({ type: 'application/json' }), handleRazorpayWebhook);
app.post('/api/wallet/stripe/webhook', express.raw({ type: 'application/json' }), handleStripeDepositWebhook);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api', apiRouter);

// Health check
app.get('/', (req, res) => {
  res.json({
    message: 'CryptoPilot API v2.0 — Live and Operational',
    version: '2.0.0',
    features: ['AI Copilot', 'Real-Time WebSocket', '25+ Indicators', '6 Trading Strategies', 'Backtesting', 'Stripe Payments'],
    timestamp: new Date().toISOString(),
  });
});

export default app;
