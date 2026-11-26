import axios from 'axios';

// Real technical indicators computed from daily closing prices (CryptoCompare histoday).

interface HistoryCache {
  closes: number[];
  timestamp: number;
}
const HISTORY_TTL = 30 * 60 * 1000; // daily candles: refresh every 30 min
const historyCache: Record<string, HistoryCache> = {};

export const fetchDailyCloses = async (symbol: string, days = 220): Promise<number[]> => {
  const key = symbol.toUpperCase();
  const hit = historyCache[key];
  if (hit && Date.now() - hit.timestamp < HISTORY_TTL) return hit.closes;

  try {
    const res = await axios.get('https://min-api.cryptocompare.com/data/v2/histoday', {
      params: { fsym: key, tsym: 'USD', limit: days },
      timeout: 10000,
    });
    const rows: any[] = res.data?.Data?.Data || [];
    const closes = rows.map((r) => Number(r.close)).filter((n) => n > 0);
    if (closes.length < 60) throw new Error('not enough history');
    historyCache[key] = { closes, timestamp: Date.now() };
    return closes;
  } catch (err) {
    if (hit) return hit.closes; // serve stale rather than nothing
    throw err;
  }
};

export const sma = (values: number[], period: number): number | null => {
  if (values.length < period) return null;
  const slice = values.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
};

const emaSeries = (values: number[], period: number): number[] => {
  const k = 2 / (period + 1);
  const out: number[] = [];
  values.forEach((v, i) => out.push(i === 0 ? v : v * k + out[i - 1] * (1 - k)));
  return out;
};

// Wilder's RSI
export const rsi = (closes: number[], period = 14): number | null => {
  if (closes.length <= period) return null;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) gain += d;
    else loss -= d;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(d, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-d, 0)) / period;
  }
  if (avgLoss === 0) return 100;
  return 100 - 100 / (1 + avgGain / avgLoss);
};

export const macd = (closes: number[]) => {
  const e12 = emaSeries(closes, 12);
  const e26 = emaSeries(closes, 26);
  const line = closes.map((_, i) => e12[i] - e26[i]);
  const signal = emaSeries(line, 9);
  const n = closes.length - 1;
  return {
    macd: line[n],
    signal: signal[n],
    histogram: line[n] - signal[n],
    prevHistogram: line[n - 1] - signal[n - 1],
  };
};

// Least-squares trend over the last `window` closes, projected `ahead` days
export const trendForecast = (closes: number[], window = 30, ahead = 7) => {
  const y = closes.slice(-window);
  const n = y.length;
  const xMean = (n - 1) / 2;
  const yMean = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let sst = 0;
  y.forEach((v, i) => {
    sxy += (i - xMean) * (v - yMean);
    sxx += (i - xMean) ** 2;
    sst += (v - yMean) ** 2;
  });
  const slope = sxx === 0 ? 0 : sxy / sxx;
  const intercept = yMean - slope * xMean;
  let sse = 0;
  y.forEach((v, i) => (sse += (v - (intercept + slope * i)) ** 2));
  const r2 = sst === 0 ? 0 : Math.max(0, 1 - sse / sst);
  const projected = intercept + slope * (n - 1 + ahead);
  return { projected, r2 };
};

export interface Analysis {
  rsi: number;
  macdSignal: string;
  ma50: number;
  ma200: number;
  predictedTarget7d: number;
  confidencePercent: number;
  rating: string;
}

export const analyse = (closes: number[], livePrice: number): Analysis => {
  const series = [...closes.slice(0, -1), livePrice]; // swap today's candle for live price
  const r = rsi(series) ?? 50;
  const m = macd(series);
  const ma50 = sma(series, 50) ?? livePrice;
  const ma200 = sma(series, 200) ?? sma(series, Math.min(series.length, 100)) ?? livePrice;
  const trend = trendForecast(series);

  // Damp the projection so a noisy 30-day slope can't forecast absurd moves (cap at +/-15%)
  const raw = (trend.projected - livePrice) / livePrice;
  const capped = Math.max(-0.15, Math.min(0.15, raw));
  const target = livePrice * (1 + capped);

  let macdSignal = m.histogram >= 0 ? 'Bullish Momentum' : 'Bearish Momentum';
  if (m.histogram > 0 && m.prevHistogram <= 0) macdSignal = 'Bullish Crossover';
  else if (m.histogram < 0 && m.prevHistogram >= 0) macdSignal = 'Bearish Crossover';

  let score = 0;
  if (r < 30) score += 1;
  else if (r > 70) score -= 1;
  score += livePrice > ma50 ? 1 : -1;
  score += ma50 > ma200 ? 1 : -1;
  score += m.histogram > 0 ? 1 : -1;
  if (capped > 0.02) score += 1;
  else if (capped < -0.02) score -= 1;

  const rating =
    score >= 4 ? 'STRONG BUY' : score >= 2 ? 'BUY' : score >= -1 ? 'HOLD' : score >= -3 ? 'SELL' : 'STRONG SELL';

  // Confidence = how many signals agree, nudged by how well the trend line fits (R^2)
  const agreement = Math.abs(score) / 5;
  const confidence = Math.round(45 + agreement * 35 + trend.r2 * 15);

  return {
    rsi: Number(r.toFixed(1)),
    macdSignal,
    ma50: Number(ma50.toFixed(2)),
    ma200: Number(ma200.toFixed(2)),
    predictedTarget7d: Number(target.toFixed(2)),
    confidencePercent: Math.min(92, confidence),
    rating,
  };
};
