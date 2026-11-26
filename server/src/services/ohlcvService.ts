import axios from 'axios';
import OHLCVCache from '../models/OHLCVCache';

// ============================================================
// CryptoPilot OHLCV Data Service
// Fetches and caches historical candlestick data
// ============================================================

export interface Candle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const DAYS_MAP: Record<string, number> = { '1h': 1, '4h': 7, '1d': 90, '1w': 365 };

/**
 * Fetch OHLCV data for a coin, using cache when available
 */
export async function getOHLCV(coinId: string, timeframe: string = '1d', days?: number): Promise<Candle[]> {
  const fetchDays = days || DAYS_MAP[timeframe] || 90;

  // Check cache first
  try {
    const cached = await OHLCVCache.findOne({ coinId, timeframe });
    const cacheTTL = ['1m', '5m', '15m', '1h'].includes(timeframe) ? 60 * 60 * 1000 : 6 * 60 * 60 * 1000;
    // A short cached series cannot satisfy a longer backtest request. Previously a
    // 30-day request could poison the 365-day cache and make BTC/ETH backtests fail.
    if (cached && cached.candles.length >= fetchDays && cached.lastUpdated && (Date.now() - cached.lastUpdated.getTime()) < cacheTTL) {
      return cached.candles;
    }
  } catch (err) {
    console.error('OHLCV cache read error:', err);
  }

  // Fetch from CoinGecko
  try {
    const apiKey = process.env.COINGECKO_API_KEY;
    const headers: Record<string, string> = apiKey ? { 'x-cg-demo-api-key': apiKey } : {};

    // market_chart provides one daily point consistently for every supported range.
    // CoinGecko's OHLC endpoint changes its candle granularity by requested days,
    // which left 30-day backtests without the 30-candle strategy warm-up.
    const chartResponse = await axios.get(
      `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart`,
      { params: { vs_currency: 'usd', days: fetchDays, interval: 'daily' }, headers, timeout: 15000 }
    );
    const prices: number[][] = chartResponse.data.prices || [];
    const volumes: number[][] = chartResponse.data.total_volumes || [];
    const candles: Candle[] = prices.map((point, index) => {
      const open = index ? prices[index - 1][1] : point[1];
      const close = point[1];
      return { timestamp: point[0], open, high: Math.max(open, close), low: Math.min(open, close), close, volume: volumes[index]?.[1] || 0 };
    });

    // Save to cache
    try {
      await OHLCVCache.findOneAndUpdate(
        { coinId, timeframe },
        { candles, lastUpdated: new Date(), source: 'coingecko' },
        { upsert: true, new: true }
      );
    } catch (cacheErr) {
      console.error('OHLCV cache write error:', cacheErr);
    }

    return candles;
  } catch (error: any) {
    console.error(`Failed to fetch OHLCV for ${coinId}:`, error?.message);
    // Try returning stale cache
    const stale = await OHLCVCache.findOne({ coinId, timeframe });
    if (stale) return stale.candles;
    return [];
  }
}

/**
 * Get just closing prices for indicator calculation
 */
export async function getClosePrices(coinId: string, days: number = 200): Promise<number[]> {
  const apiKey = process.env.COINGECKO_API_KEY;
  const headers: Record<string, string> = apiKey ? { 'x-cg-demo-api-key': apiKey } : {};

  try {
    const response = await axios.get(
      `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart`,
      { params: { vs_currency: 'usd', days, interval: 'daily' }, headers, timeout: 15000 }
    );
    return (response.data.prices || []).map((p: number[]) => p[1]);
  } catch (error: any) {
    console.error(`Failed to fetch close prices for ${coinId}:`, error?.message);
    // Fallback to cached OHLCV
    const cached = await OHLCVCache.findOne({ coinId, timeframe: '1d' });
    if (cached) return cached.candles.map(c => c.close);
    return [];
  }
}

/**
 * Get the latest price for a coin
 */
export async function getLatestPrice(coinId: string): Promise<number> {
  try {
    const apiKey = process.env.COINGECKO_API_KEY;
    const headers: Record<string, string> = apiKey ? { 'x-cg-demo-api-key': apiKey } : {};
    const response = await axios.get(
      `https://api.coingecko.com/api/v3/simple/price`,
      { params: { ids: coinId, vs_currencies: 'usd' }, headers, timeout: 10000 }
    );
    return response.data[coinId]?.usd || 0;
  } catch {
    return 0;
  }
}
