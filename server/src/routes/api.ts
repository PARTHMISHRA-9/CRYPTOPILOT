import { Router, Request, Response } from 'express';
import { register, login, getMe } from '../controllers/authController';
import { getHoldings, addHolding } from '../controllers/portfolioController';
import { getWatchlist, toggleWatchlist } from '../controllers/watchlistController';
import { getAlerts, createAlert, triggerAlert, deleteAlert } from '../controllers/alertController';
import { getAdminStats, getAdminUsers, getAdminAuditLogs } from '../controllers/adminController';
import { executeTrade, getTransactionHistory, fiatDeposit, fiatWithdraw } from '../controllers/tradeController';
import { updateProfile, changePassword, updateApiKey } from '../controllers/profileController';
import { getPerformanceStats, getDashboardSummary } from '../controllers/analyticsController';
import { getLeaderboard, copyTrader, getNewsFeed } from '../controllers/socialController';
import { createBot, getBots, toggleBotStatus, deleteBot } from '../controllers/botController';
import { get2FAStatus, verify2FA, getActiveSessions, revokeSession } from '../controllers/securityController';
import { processAIChat, getAIRebalancePlan, executeAIRebalance, getAIPredictions } from '../controllers/aiController';
import { fetchMarketData, getMarketStatus } from '../services/marketService';
import { protect } from '../middleware/authMiddleware';
import { adminOnly } from '../middleware/adminMiddleware';

const router = Router();

// Authentication Routes
router.post('/auth/register', register);
router.post('/auth/login', login);
router.get('/auth/me', protect, getMe);

// User Profile Settings Routes
router.put('/auth/profile', protect, updateProfile);
router.put('/auth/password', protect, changePassword);
router.put('/auth/api-key', protect, updateApiKey);

// Portfolio & Trading Routes
router.get('/portfolio', protect, getHoldings);
router.post('/portfolio', protect, addHolding);
router.post('/portfolio/trade', protect, executeTrade);
router.post('/portfolio/fiat-deposit', protect, fiatDeposit);
router.post('/portfolio/fiat-withdraw', protect, fiatWithdraw);
router.get('/portfolio/transactions', protect, getTransactionHistory);

// Analytics & Performance Routes
router.get('/analytics/performance', protect, getPerformanceStats);
router.get('/analytics/dashboard', protect, getDashboardSummary);

// AI Intelligence Suite Routes
router.post('/ai/chat', protect, processAIChat);
router.get('/ai/rebalance', protect, getAIRebalancePlan);
router.post('/ai/rebalance/execute', protect, executeAIRebalance);
router.get('/ai/predictions', protect, getAIPredictions);

// Social Trading & News Feed Routes
router.get('/social/leaderboard', protect, getLeaderboard);
router.post('/social/copy', protect, copyTrader);
router.get('/news', protect, getNewsFeed);

// Bot Automated Trading Routes
router.get('/bots', protect, getBots);
router.post('/bots', protect, createBot);
router.put('/bots/:botId/toggle', protect, toggleBotStatus);
router.delete('/bots/:botId', protect, deleteBot);

// Security & Session Management Routes
router.get('/security/2fa', protect, get2FAStatus);
router.post('/security/2fa/verify', protect, verify2FA);
router.get('/security/sessions', protect, getActiveSessions);
router.delete('/security/sessions/:sessionId', protect, revokeSession);

// Watchlist Routes
router.get('/watchlist', protect, getWatchlist);
router.post('/watchlist/toggle', protect, toggleWatchlist);

// Price Alerts Routes
router.get('/alerts', protect, getAlerts);
router.post('/alerts', protect, createAlert);
router.put('/alerts/:alertId/trigger', protect, triggerAlert);
router.delete('/alerts/:alertId', protect, deleteAlert);

// Admin Routes
router.get('/admin/stats', protect, adminOnly, getAdminStats);
router.get('/admin/users', protect, adminOnly, getAdminUsers);
router.get('/admin/audit-logs', protect, adminOnly, getAdminAuditLogs);

// Market Routes
router.get('/market/status', (req: Request, res: Response) => {
  res.json(getMarketStatus());
});

router.get('/market', async (req: Request, res: Response) => {
  try {
    const data = await fetchMarketData();
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Error fetching market data' });
  }
});

export default router;
