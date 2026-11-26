import * as dotenv from 'dotenv';
dotenv.config({ override: true });

import http from 'http';
import app from './app';
import { connectDB } from './config/db';
import { initializeWebSocket, getConnectedCount } from './services/websocketServer';
import { initRedis } from './services/redisService';
import { startBinanceStream, stopBinanceStream, isStreamHealthy } from './services/binanceStream';

const PORT = process.env.PORT || 5000;

// Create HTTP server for Socket.IO attachment
const server = http.createServer(app);

// Graceful shutdown handler
function gracefulShutdown(signal: string) {
  console.log(`\n⏹️ ${signal} received. Shutting down gracefully...`);
  stopBinanceStream();
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
  // Force shutdown after 10 seconds
  setTimeout(() => { console.error('❌ Forced shutdown'); process.exit(1); }, 10000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Boot sequence
connectDB().then(() => {
  // Initialize WebSocket server
  initializeWebSocket(server);

  // Initialize Redis (non-blocking — falls back to in-memory)
  initRedis();

  // Start Binance WebSocket stream (non-blocking — falls back to CoinGecko)
  try { startBinanceStream(); } catch (err) { console.warn('⚠️ Binance stream not available, using CoinGecko fallback'); }

  // Start listening
  server.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════╗
║        🚀 CryptoPilot Server v2.0 — LIVE             ║
╠═══════════════════════════════════════════════════════╣
║  REST API:    http://localhost:${PORT}/api              ║
║  WebSocket:   ws://localhost:${PORT}                    ║
║  Health:      http://localhost:${PORT}/                  ║
║  Binance:     ${isStreamHealthy() ? '✅ Connected' : '⚠️ Fallback mode'}                         ║
╚═══════════════════════════════════════════════════════╝
    `);
  });

  // Health check interval
  setInterval(() => {
    const wsClients = getConnectedCount();
    const binanceOk = isStreamHealthy();
    if (!binanceOk) {
      try { startBinanceStream(); } catch { /* already logging */ }
    }
  }, 60000);

}).catch((error) => {
  console.error('❌ Failed to initialize database connection:', error);
  process.exit(1);
});
