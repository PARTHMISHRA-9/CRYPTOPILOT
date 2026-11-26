import WebSocket from 'ws';
import * as redisService from './redisService';
import { broadcastMarketUpdate } from './websocketServer';

// ============================================================
// CryptoPilot Binance WebSocket Market Feed
// Real-time sub-second price updates from Binance
// ============================================================

const BINANCE_WS_URL = 'wss://stream.binance.com:9443/ws';

// Top coins to stream
const SYMBOLS = ['btcusdt', 'ethusdt', 'solusdt', 'bnbusdt', 'xrpusdt', 'adausdt', 'dogeusdt', 'avaxusdt', 'dotusdt', 'maticusdt', 'linkusdt', 'uniusdt', 'ltcusdt', 'atomusdt', 'nearusdt'];

// Binance symbol to CoinGecko ID mapping
const SYMBOL_MAP: Record<string, { coinId: string; symbol: string }> = {
  btcusdt: { coinId: 'bitcoin', symbol: 'BTC' },
  ethusdt: { coinId: 'ethereum', symbol: 'ETH' },
  solusdt: { coinId: 'solana', symbol: 'SOL' },
  bnbusdt: { coinId: 'binancecoin', symbol: 'BNB' },
  xrpusdt: { coinId: 'ripple', symbol: 'XRP' },
  adausdt: { coinId: 'cardano', symbol: 'ADA' },
  dogeusdt: { coinId: 'dogecoin', symbol: 'DOGE' },
  avaxusdt: { coinId: 'avalanche-2', symbol: 'AVAX' },
  dotusdt: { coinId: 'polkadot', symbol: 'DOT' },
  maticusdt: { coinId: 'matic-network', symbol: 'MATIC' },
  linkusdt: { coinId: 'chainlink', symbol: 'LINK' },
  uniusdt: { coinId: 'uniswap', symbol: 'UNI' },
  ltcusdt: { coinId: 'litecoin', symbol: 'LTC' },
  atomusdt: { coinId: 'cosmos', symbol: 'ATOM' },
  nearusdt: { coinId: 'near', symbol: 'NEAR' },
};

let ws: WebSocket | null = null;
let reconnectAttempts = 0;
let lastMessageTime = Date.now();
let isRunning = false;
let healthCheckInterval: NodeJS.Timeout | null = null;

// In-memory latest prices
const latestPrices: Map<string, { price: number; volume24h: number; change24h: number; timestamp: number }> = new Map();

/**
 * Start Binance WebSocket stream
 */
export function startBinanceStream(): void {
  if (isRunning) return;
  isRunning = true;
  console.log('🔌 Starting Binance WebSocket stream...');
  connect();

  // Health monitor: reconnect if no data for 30s
  healthCheckInterval = setInterval(() => {
    if (Date.now() - lastMessageTime > 30000 && isRunning) {
      console.warn('⚠️ Binance stream stale, reconnecting...');
      reconnect();
    }
  }, 15000);
}

function connect(): void {
  try {
    const streams = SYMBOLS.map(s => `${s}@miniTicker`).join('/');
    const url = `wss://stream.binance.com:9443/stream?streams=${streams}`;

    ws = new WebSocket(url);

    ws.on('open', () => {
      console.log('✅ Binance WebSocket connected');
      reconnectAttempts = 0;
    });

    ws.on('message', (data: WebSocket.Data) => {
      lastMessageTime = Date.now();
      try {
        const parsed = JSON.parse(data.toString());
        const ticker = parsed.data;
        if (!ticker || !ticker.s) return;

        const symbol = ticker.s.toLowerCase();
        const mapping = SYMBOL_MAP[symbol];
        if (!mapping) return;

        const price = parseFloat(ticker.c); // Current price
        const volume = parseFloat(ticker.v); // 24h volume
        const change = parseFloat(ticker.P); // 24h change %

        const priceData = { price, volume24h: volume, change24h: change, timestamp: Date.now() };

        // Store in memory
        latestPrices.set(mapping.coinId, priceData);

        // Cache in Redis (5s TTL)
        redisService.set(`price:${mapping.coinId}`, priceData, 5).catch(() => {});

        // Broadcast via WebSocket to clients (throttled - every 2 seconds)
        if (Date.now() % 2000 < 200) {
          broadcastMarketUpdate({
            coinId: mapping.coinId,
            symbol: mapping.symbol,
            ...priceData,
          });
        }
      } catch (err) {
        // Skip malformed messages
      }
    });

    ws.on('error', (error) => {
      console.error('Binance WS error:', error.message);
    });

    ws.on('close', () => {
      console.warn('Binance WebSocket closed');
      if (isRunning) reconnect();
    });
  } catch (err) {
    console.error('Failed to connect to Binance:', err);
    if (isRunning) reconnect();
  }
}

function reconnect(): void {
  if (ws) {
    try { ws.close(); } catch { /* ignore */ }
    ws = null;
  }

  reconnectAttempts++;
  const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
  console.log(`🔄 Reconnecting to Binance in ${delay / 1000}s (attempt ${reconnectAttempts})...`);
  setTimeout(connect, delay);
}

/**
 * Stop the Binance stream
 */
export function stopBinanceStream(): void {
  isRunning = false;
  if (healthCheckInterval) { clearInterval(healthCheckInterval); healthCheckInterval = null; }
  if (ws) { try { ws.close(); } catch { /* ignore */ } ws = null; }
  console.log('⏹️ Binance stream stopped');
}

/**
 * Get latest price from memory (sub-millisecond)
 */
export function getLatestPrice(coinId: string): number {
  return latestPrices.get(coinId)?.price || 0;
}

/**
 * Get all latest prices
 */
export function getAllLatestPrices(): Map<string, { price: number; volume24h: number; change24h: number; timestamp: number }> {
  return latestPrices;
}

/**
 * Check if stream is healthy (receiving data within last 30s)
 */
export function isStreamHealthy(): boolean {
  return isRunning && (Date.now() - lastMessageTime < 30000);
}
