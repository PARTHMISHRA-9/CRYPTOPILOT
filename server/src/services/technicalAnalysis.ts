import { getOHLCV, getClosePrices, Candle } from './ohlcvService';

// ============================================================
// CryptoPilot Technical Analysis Engine — 25+ Real Indicators
// All indicators computed from REAL OHLCV data
// ============================================================

export interface IndicatorResult {
  name: string;
  value: number | Record<string, number>;
  signal: 'STRONG_BUY' | 'BUY' | 'NEUTRAL' | 'SELL' | 'STRONG_SELL';
  strength: number;
  description: string;
}

// ==================== HELPER FUNCTIONS ====================

function sum(arr: number[]): number { return arr.reduce((a, b) => a + b, 0); }
function mean(arr: number[]): number { return arr.length ? sum(arr) / arr.length : 0; }
function stdDev(arr: number[]): number {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((s, v) => s + (v - m) ** 2, 0) / (arr.length - 1));
}

// ==================== TREND INDICATORS ====================

/** 1. Simple Moving Average */
export function SMA(prices: number[], period: number): number {
  if (prices.length < period) return prices.length ? prices[prices.length - 1] : 0;
  return mean(prices.slice(-period));
}

/** 2. Exponential Moving Average */
export function EMA(prices: number[], period: number): number {
  if (prices.length === 0) return 0;
  if (prices.length < period) return mean(prices);
  const multiplier = 2 / (period + 1);
  let ema = mean(prices.slice(0, period));
  for (let i = period; i < prices.length; i++) {
    ema = (prices[i] - ema) * multiplier + ema;
  }
  return ema;
}

/** Compute full EMA series */
function emaArray(prices: number[], period: number): number[] {
  if (prices.length < period) return [];
  const multiplier = 2 / (period + 1);
  const result: number[] = [];
  let ema = mean(prices.slice(0, period));
  result.push(ema);
  for (let i = period; i < prices.length; i++) {
    ema = (prices[i] - ema) * multiplier + ema;
    result.push(ema);
  }
  return result;
}

/** 3. VWAP */
export function VWAP(candles: Candle[]): number {
  if (!candles.length) return 0;
  let cumPV = 0, cumVol = 0;
  for (const c of candles) {
    const tp = (c.high + c.low + c.close) / 3;
    cumPV += tp * (c.volume || 1);
    cumVol += c.volume || 1;
  }
  return cumVol > 0 ? cumPV / cumVol : 0;
}

/** 4. Supertrend */
export function supertrend(candles: Candle[], period: number = 10, multiplier: number = 3): { value: number; direction: 'UP' | 'DOWN' } {
  if (candles.length < period + 1) return { value: candles.length ? candles[candles.length - 1].close : 0, direction: 'UP' };
  const atrVal = ATR(candles, period);
  const last = candles[candles.length - 1];
  const hl2 = (last.high + last.low) / 2;
  const upperBand = hl2 + multiplier * atrVal;
  const lowerBand = hl2 - multiplier * atrVal;
  return last.close > upperBand ? { value: lowerBand, direction: 'UP' } : { value: upperBand, direction: 'DOWN' };
}

/** 5. Ichimoku Cloud */
export function ichimokuCloud(candles: Candle[]): { tenkan: number; kijun: number; senkouA: number; senkouB: number; chikou: number } {
  const highLow = (arr: Candle[]) => ({ high: Math.max(...arr.map(c => c.high)), low: Math.min(...arr.map(c => c.low)) });
  const midpoint = (period: number, offset: number = 0) => {
    const slice = candles.slice(Math.max(0, candles.length - period - offset), candles.length - offset);
    if (!slice.length) return 0;
    const hl = highLow(slice);
    return (hl.high + hl.low) / 2;
  };
  const tenkan = midpoint(9);
  const kijun = midpoint(26);
  const senkouA = (tenkan + kijun) / 2;
  const senkouB = midpoint(52);
  const chikou = candles.length > 26 ? candles[candles.length - 26].close : (candles.length ? candles[0].close : 0);
  return { tenkan, kijun, senkouA, senkouB, chikou };
}

// ==================== MOMENTUM INDICATORS ====================

/** 6. RSI (Wilder's smoothing) */
export function RSI(prices: number[], period: number = 14): number {
  if (prices.length < period + 1) return 50;
  const changes = prices.slice(1).map((p, i) => p - prices[i]);
  let avgGain = 0, avgLoss = 0;
  for (let i = 0; i < period; i++) {
    if (changes[i] > 0) avgGain += changes[i];
    else avgLoss += Math.abs(changes[i]);
  }
  avgGain /= period;
  avgLoss /= period;
  for (let i = period; i < changes.length; i++) {
    avgGain = (avgGain * (period - 1) + (changes[i] > 0 ? changes[i] : 0)) / period;
    avgLoss = (avgLoss * (period - 1) + (changes[i] < 0 ? Math.abs(changes[i]) : 0)) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

/** 7. Stochastic RSI */
export function stochasticRSI(prices: number[], period: number = 14, kPeriod: number = 3, dPeriod: number = 3): { k: number; d: number } {
  if (prices.length < period + kPeriod + 1) return { k: 50, d: 50 };
  // Compute RSI series
  const rsiValues: number[] = [];
  for (let i = period + 1; i <= prices.length; i++) {
    rsiValues.push(RSI(prices.slice(0, i), period));
  }
  if (rsiValues.length < period) return { k: 50, d: 50 };
  const recentRSI = rsiValues.slice(-period);
  const minRSI = Math.min(...recentRSI);
  const maxRSI = Math.max(...recentRSI);
  const k = maxRSI === minRSI ? 50 : ((recentRSI[recentRSI.length - 1] - minRSI) / (maxRSI - minRSI)) * 100;
  const d = mean(rsiValues.slice(-dPeriod).map((r, _, arr) => {
    const min = Math.min(...rsiValues.slice(-period));
    const max = Math.max(...rsiValues.slice(-period));
    return max === min ? 50 : ((r - min) / (max - min)) * 100;
  }));
  return { k, d };
}

/** 8. MACD */
export function MACD(prices: number[], fast: number = 12, slow: number = 26, signal: number = 9): { macd: number; signal: number; histogram: number } {
  if (prices.length < slow + signal) return { macd: 0, signal: 0, histogram: 0 };
  const emaFast = emaArray(prices, fast);
  const emaSlow = emaArray(prices, slow);
  const offset = slow - fast;
  const macdLine: number[] = [];
  for (let i = 0; i < emaSlow.length; i++) {
    macdLine.push((emaFast[i + offset] || 0) - emaSlow[i]);
  }
  if (macdLine.length < signal) return { macd: macdLine[macdLine.length - 1] || 0, signal: 0, histogram: 0 };
  const signalLine = emaArray(macdLine, signal);
  const lastMACD = macdLine[macdLine.length - 1];
  const lastSignal = signalLine[signalLine.length - 1];
  return { macd: lastMACD, signal: lastSignal, histogram: lastMACD - lastSignal };
}

/** 9. Williams %R */
export function williamsR(candles: Candle[], period: number = 14): number {
  if (candles.length < period) return -50;
  const recent = candles.slice(-period);
  const highestHigh = Math.max(...recent.map(c => c.high));
  const lowestLow = Math.min(...recent.map(c => c.low));
  if (highestHigh === lowestLow) return -50;
  return ((highestHigh - candles[candles.length - 1].close) / (highestHigh - lowestLow)) * -100;
}

/** 10. CCI */
export function CCI(candles: Candle[], period: number = 20): number {
  if (candles.length < period) return 0;
  const recent = candles.slice(-period);
  const typicalPrices = recent.map(c => (c.high + c.low + c.close) / 3);
  const tp = typicalPrices[typicalPrices.length - 1];
  const smaTP = mean(typicalPrices);
  const meanDev = mean(typicalPrices.map(t => Math.abs(t - smaTP)));
  return meanDev === 0 ? 0 : (tp - smaTP) / (0.015 * meanDev);
}

/** 11. Rate of Change */
export function ROC(prices: number[], period: number = 12): number {
  if (prices.length <= period) return 0;
  const prev = prices[prices.length - 1 - period];
  return prev === 0 ? 0 : ((prices[prices.length - 1] - prev) / prev) * 100;
}

/** 12. Money Flow Index */
export function MFI(candles: Candle[], period: number = 14): number {
  if (candles.length < period + 1) return 50;
  let posFlow = 0, negFlow = 0;
  const recent = candles.slice(-(period + 1));
  for (let i = 1; i < recent.length; i++) {
    const tp = (recent[i].high + recent[i].low + recent[i].close) / 3;
    const prevTp = (recent[i - 1].high + recent[i - 1].low + recent[i - 1].close) / 3;
    const mf = tp * (recent[i].volume || 1);
    if (tp > prevTp) posFlow += mf;
    else negFlow += mf;
  }
  if (negFlow === 0) return 100;
  const mfr = posFlow / negFlow;
  return 100 - 100 / (1 + mfr);
}

// ==================== VOLATILITY INDICATORS ====================

/** 13. Bollinger Bands */
export function bollingerBands(prices: number[], period: number = 20, numStdDev: number = 2): { upper: number; middle: number; lower: number; bandwidth: number; percentB: number } {
  if (prices.length < period) { const p = prices[prices.length - 1] || 0; return { upper: p, middle: p, lower: p, bandwidth: 0, percentB: 50 }; }
  const slice = prices.slice(-period);
  const middle = mean(slice);
  const sd = stdDev(slice);
  const upper = middle + numStdDev * sd;
  const lower = middle - numStdDev * sd;
  const bandwidth = middle > 0 ? ((upper - lower) / middle) * 100 : 0;
  const currentPrice = prices[prices.length - 1];
  const percentB = upper === lower ? 50 : ((currentPrice - lower) / (upper - lower)) * 100;
  return { upper, middle, lower, bandwidth, percentB };
}

/** 14. ATR (Average True Range) */
export function ATR(candles: Candle[], period: number = 14): number {
  if (candles.length < 2) return 0;
  const trueRanges: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const tr = Math.max(
      candles[i].high - candles[i].low,
      Math.abs(candles[i].high - candles[i - 1].close),
      Math.abs(candles[i].low - candles[i - 1].close)
    );
    trueRanges.push(tr);
  }
  if (trueRanges.length < period) return mean(trueRanges);
  // Wilder's smoothing
  let atr = mean(trueRanges.slice(0, period));
  for (let i = period; i < trueRanges.length; i++) {
    atr = (atr * (period - 1) + trueRanges[i]) / period;
  }
  return atr;
}

/** 15. Keltner Channels */
export function keltnerChannels(candles: Candle[], period: number = 20, atrMultiplier: number = 2): { upper: number; middle: number; lower: number } {
  const closes = candles.map(c => c.close);
  const middle = EMA(closes, period);
  const atr = ATR(candles, period);
  return { upper: middle + atrMultiplier * atr, middle, lower: middle - atrMultiplier * atr };
}

/** 16. Donchian Channels */
export function donchianChannels(candles: Candle[], period: number = 20): { upper: number; lower: number; middle: number } {
  const recent = candles.slice(-period);
  const upper = Math.max(...recent.map(c => c.high));
  const lower = Math.min(...recent.map(c => c.low));
  return { upper, lower, middle: (upper + lower) / 2 };
}

/** 17. Historical Volatility */
export function historicalVolatility(prices: number[], period: number = 20): number {
  if (prices.length < period + 1) return 0;
  const logReturns = prices.slice(-period - 1).slice(1).map((p, i) => Math.log(p / prices[prices.length - period - 1 + i]));
  return stdDev(logReturns) * Math.sqrt(252) * 100;
}

// ==================== VOLUME INDICATORS ====================

/** 18. On-Balance Volume */
export function OBV(candles: Candle[]): number {
  if (candles.length < 2) return 0;
  let obv = 0;
  for (let i = 1; i < candles.length; i++) {
    if (candles[i].close > candles[i - 1].close) obv += candles[i].volume || 0;
    else if (candles[i].close < candles[i - 1].close) obv -= candles[i].volume || 0;
  }
  return obv;
}

/** 19. Accumulation/Distribution Line */
export function accumulationDistribution(candles: Candle[]): number {
  let ad = 0;
  for (const c of candles) {
    const range = c.high - c.low;
    if (range > 0) {
      const clv = ((c.close - c.low) - (c.high - c.close)) / range;
      ad += clv * (c.volume || 0);
    }
  }
  return ad;
}

/** 20. Chaikin Money Flow */
export function chaikinMoneyFlow(candles: Candle[], period: number = 20): number {
  const recent = candles.slice(-period);
  let sumAD = 0, sumVol = 0;
  for (const c of recent) {
    const range = c.high - c.low;
    if (range > 0) {
      const clv = ((c.close - c.low) - (c.high - c.close)) / range;
      sumAD += clv * (c.volume || 0);
    }
    sumVol += c.volume || 0;
  }
  return sumVol === 0 ? 0 : sumAD / sumVol;
}

// ==================== SUPPORT/RESISTANCE ====================

/** 21. Fibonacci Retracement */
export function fibonacciRetracement(high: number, low: number): Record<string, number> {
  const diff = high - low;
  return {
    '0%': high,
    '23.6%': high - diff * 0.236,
    '38.2%': high - diff * 0.382,
    '50%': high - diff * 0.5,
    '61.8%': high - diff * 0.618,
    '78.6%': high - diff * 0.786,
    '100%': low,
  };
}

/** 22. Pivot Points (Standard) */
export function pivotPoints(candle: Candle): Record<string, number> {
  const P = (candle.high + candle.low + candle.close) / 3;
  return {
    R3: candle.high + 2 * (P - candle.low),
    R2: P + (candle.high - candle.low),
    R1: 2 * P - candle.low,
    P,
    S1: 2 * P - candle.high,
    S2: P - (candle.high - candle.low),
    S3: candle.low - 2 * (candle.high - P),
  };
}

/** 23. Camarilla Pivot Points */
export function camarillaPivots(candle: Candle): Record<string, number> {
  const diff = candle.high - candle.low;
  return {
    R4: candle.close + diff * 1.1 / 2,
    R3: candle.close + diff * 1.1 / 4,
    R2: candle.close + diff * 1.1 / 6,
    R1: candle.close + diff * 1.1 / 12,
    S1: candle.close - diff * 1.1 / 12,
    S2: candle.close - diff * 1.1 / 6,
    S3: candle.close - diff * 1.1 / 4,
    S4: candle.close - diff * 1.1 / 2,
  };
}

// ==================== COMPOSITE INDICATORS ====================

/** 24. ADX (Average Directional Index) */
export function ADX(candles: Candle[], period: number = 14): { adx: number; plusDI: number; minusDI: number } {
  if (candles.length < period * 2) return { adx: 25, plusDI: 50, minusDI: 50 };
  const plusDM: number[] = [], minusDM: number[] = [], tr: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const upMove = candles[i].high - candles[i - 1].high;
    const downMove = candles[i - 1].low - candles[i].low;
    plusDM.push(upMove > downMove && upMove > 0 ? upMove : 0);
    minusDM.push(downMove > upMove && downMove > 0 ? downMove : 0);
    tr.push(Math.max(candles[i].high - candles[i].low, Math.abs(candles[i].high - candles[i - 1].close), Math.abs(candles[i].low - candles[i - 1].close)));
  }
  // Wilder's smoothing
  const smooth = (arr: number[], p: number): number[] => {
    const result = [mean(arr.slice(0, p)) * p];
    for (let i = p; i < arr.length; i++) {
      result.push(result[result.length - 1] - result[result.length - 1] / p + arr[i]);
    }
    return result;
  };
  const smoothTR = smooth(tr, period);
  const smoothPlusDM = smooth(plusDM, period);
  const smoothMinusDM = smooth(minusDM, period);
  const plusDI: number[] = [], minusDIArr: number[] = [], dx: number[] = [];
  for (let i = 0; i < smoothTR.length; i++) {
    const pdi = smoothTR[i] > 0 ? (smoothPlusDM[i] / smoothTR[i]) * 100 : 0;
    const mdi = smoothTR[i] > 0 ? (smoothMinusDM[i] / smoothTR[i]) * 100 : 0;
    plusDI.push(pdi);
    minusDIArr.push(mdi);
    const diSum = pdi + mdi;
    dx.push(diSum > 0 ? (Math.abs(pdi - mdi) / diSum) * 100 : 0);
  }
  const adxValues = smooth(dx, period);
  const lastADX = adxValues.length > 0 ? adxValues[adxValues.length - 1] / period : 25;
  return { adx: lastADX, plusDI: plusDI[plusDI.length - 1] || 50, minusDI: minusDIArr[minusDIArr.length - 1] || 50 };
}

/** 25. Parabolic SAR */
export function parabolicSAR(candles: Candle[], step: number = 0.02, maxStep: number = 0.2): { value: number; trend: 'UP' | 'DOWN' } {
  if (candles.length < 3) return { value: candles.length ? candles[0].low : 0, trend: 'UP' };
  let isUpTrend = candles[1].close > candles[0].close;
  let sar = isUpTrend ? candles[0].low : candles[0].high;
  let ep = isUpTrend ? candles[1].high : candles[1].low;
  let af = step;
  for (let i = 2; i < candles.length; i++) {
    sar = sar + af * (ep - sar);
    if (isUpTrend) {
      if (candles[i].low < sar) { isUpTrend = false; sar = ep; ep = candles[i].low; af = step; }
      else { if (candles[i].high > ep) { ep = candles[i].high; af = Math.min(af + step, maxStep); } }
    } else {
      if (candles[i].high > sar) { isUpTrend = true; sar = ep; ep = candles[i].high; af = step; }
      else { if (candles[i].low < ep) { ep = candles[i].low; af = Math.min(af + step, maxStep); } }
    }
  }
  return { value: sar, trend: isUpTrend ? 'UP' : 'DOWN' };
}

// ==================== SIGNAL INTERPRETATION ====================

function rsiSignal(value: number): { signal: IndicatorResult['signal']; strength: number; description: string } {
  if (value <= 20) return { signal: 'STRONG_BUY', strength: 95, description: `RSI ${value.toFixed(1)} — Extremely oversold` };
  if (value <= 30) return { signal: 'BUY', strength: 75, description: `RSI ${value.toFixed(1)} — Oversold territory` };
  if (value >= 80) return { signal: 'STRONG_SELL', strength: 95, description: `RSI ${value.toFixed(1)} — Extremely overbought` };
  if (value >= 70) return { signal: 'SELL', strength: 75, description: `RSI ${value.toFixed(1)} — Overbought territory` };
  return { signal: 'NEUTRAL', strength: 50, description: `RSI ${value.toFixed(1)} — Neutral momentum` };
}

function macdSignal(histogram: number, macd: number): { signal: IndicatorResult['signal']; strength: number; description: string } {
  if (histogram > 0 && macd > 0) return { signal: 'BUY', strength: 70, description: 'MACD bullish — histogram positive, above zero line' };
  if (histogram > 0 && macd < 0) return { signal: 'BUY', strength: 55, description: 'MACD recovering — bullish crossover below zero' };
  if (histogram < 0 && macd < 0) return { signal: 'SELL', strength: 70, description: 'MACD bearish — histogram negative, below zero line' };
  if (histogram < 0 && macd > 0) return { signal: 'SELL', strength: 55, description: 'MACD weakening — bearish crossover above zero' };
  return { signal: 'NEUTRAL', strength: 50, description: 'MACD neutral — at zero line' };
}

// ==================== MAIN ANALYSIS FUNCTION ====================

/**
 * Run all 25+ indicators on a coin and return comprehensive analysis
 */
export async function analyzeAll(coinId: string, timeframe: string = '1d'): Promise<{
  indicators: IndicatorResult[];
  summary: { signal: string; buyCount: number; sellCount: number; neutralCount: number; overallScore: number };
}> {
  const candles = await getOHLCV(coinId, timeframe);
  const closes = candles.map(c => c.close);

  if (closes.length < 30) {
    return { indicators: [], summary: { signal: 'NEUTRAL', buyCount: 0, sellCount: 0, neutralCount: 0, overallScore: 50 } };
  }

  const indicators: IndicatorResult[] = [];
  const currentPrice = closes[closes.length - 1];

  // 1. SMA 20
  const sma20 = SMA(closes, 20);
  indicators.push({ name: 'SMA (20)', value: sma20, signal: currentPrice > sma20 ? 'BUY' : 'SELL', strength: Math.min(100, Math.abs((currentPrice - sma20) / sma20) * 500), description: currentPrice > sma20 ? 'Price above SMA(20) — short-term bullish' : 'Price below SMA(20) — short-term bearish' });

  // 2. SMA 50
  const sma50 = SMA(closes, 50);
  indicators.push({ name: 'SMA (50)', value: sma50, signal: currentPrice > sma50 ? 'BUY' : 'SELL', strength: Math.min(100, Math.abs((currentPrice - sma50) / sma50) * 300), description: currentPrice > sma50 ? 'Price above SMA(50) — medium-term bullish' : 'Price below SMA(50) — medium-term bearish' });

  // 3. SMA 200
  const sma200 = closes.length >= 200 ? SMA(closes, 200) : SMA(closes, closes.length);
  indicators.push({ name: 'SMA (200)', value: sma200, signal: currentPrice > sma200 ? 'BUY' : 'SELL', strength: Math.min(100, Math.abs((currentPrice - sma200) / sma200) * 200), description: currentPrice > sma200 ? 'Price above SMA(200) — long-term bullish trend' : 'Price below SMA(200) — long-term bearish trend' });

  // 4. EMA 12/26
  const ema12 = EMA(closes, 12);
  const ema26 = EMA(closes, 26);
  indicators.push({ name: 'EMA (12/26)', value: { ema12, ema26 }, signal: ema12 > ema26 ? 'BUY' : 'SELL', strength: Math.min(100, Math.abs((ema12 - ema26) / ema26) * 1000), description: ema12 > ema26 ? 'EMA(12) above EMA(26) — bullish crossover' : 'EMA(12) below EMA(26) — bearish crossover' });

  // 5. RSI
  const rsiValue = RSI(closes, 14);
  const rsiSig = rsiSignal(rsiValue);
  indicators.push({ name: 'RSI (14)', value: rsiValue, ...rsiSig });

  // 6. Stochastic RSI
  const stochRSI = stochasticRSI(closes, 14);
  indicators.push({ name: 'Stochastic RSI', value: stochRSI, signal: stochRSI.k < 20 ? 'BUY' : stochRSI.k > 80 ? 'SELL' : 'NEUTRAL', strength: stochRSI.k < 20 || stochRSI.k > 80 ? 75 : 50, description: `K: ${stochRSI.k.toFixed(1)}, D: ${stochRSI.d.toFixed(1)}` });

  // 7. MACD
  const macdResult = MACD(closes);
  const macdSig = macdSignal(macdResult.histogram, macdResult.macd);
  indicators.push({ name: 'MACD (12,26,9)', value: macdResult, ...macdSig });

  // 8. Williams %R
  const wr = williamsR(candles, 14);
  indicators.push({ name: 'Williams %R', value: wr, signal: wr < -80 ? 'BUY' : wr > -20 ? 'SELL' : 'NEUTRAL', strength: wr < -80 || wr > -20 ? 70 : 50, description: `Williams %R: ${wr.toFixed(1)}` });

  // 9. CCI
  const cciValue = CCI(candles, 20);
  indicators.push({ name: 'CCI (20)', value: cciValue, signal: cciValue < -100 ? 'BUY' : cciValue > 100 ? 'SELL' : 'NEUTRAL', strength: Math.min(100, Math.abs(cciValue) / 2), description: `CCI: ${cciValue.toFixed(1)} — ${cciValue < -100 ? 'Oversold' : cciValue > 100 ? 'Overbought' : 'Neutral'}` });

  // 10. ROC
  const rocValue = ROC(closes, 12);
  indicators.push({ name: 'ROC (12)', value: rocValue, signal: rocValue > 5 ? 'BUY' : rocValue < -5 ? 'SELL' : 'NEUTRAL', strength: Math.min(100, Math.abs(rocValue) * 5), description: `Rate of Change: ${rocValue.toFixed(2)}%` });

  // 11. MFI
  const mfiValue = MFI(candles, 14);
  indicators.push({ name: 'MFI (14)', value: mfiValue, signal: mfiValue < 20 ? 'BUY' : mfiValue > 80 ? 'SELL' : 'NEUTRAL', strength: mfiValue < 20 || mfiValue > 80 ? 75 : 50, description: `Money Flow Index: ${mfiValue.toFixed(1)}` });

  // 12. Bollinger Bands
  const bb = bollingerBands(closes);
  indicators.push({ name: 'Bollinger Bands', value: bb, signal: bb.percentB < 10 ? 'BUY' : bb.percentB > 90 ? 'SELL' : 'NEUTRAL', strength: bb.percentB < 10 || bb.percentB > 90 ? 75 : 50, description: `%B: ${bb.percentB.toFixed(1)} | Bandwidth: ${bb.bandwidth.toFixed(2)}%` });

  // 13. ATR
  const atrValue = ATR(candles, 14);
  const atrPct = (atrValue / currentPrice) * 100;
  indicators.push({ name: 'ATR (14)', value: atrValue, signal: 'NEUTRAL', strength: 50, description: `Volatility: $${atrValue.toFixed(2)} (${atrPct.toFixed(2)}% of price)` });

  // 14. VWAP
  const vwapValue = VWAP(candles.slice(-20));
  indicators.push({ name: 'VWAP', value: vwapValue, signal: currentPrice > vwapValue ? 'BUY' : 'SELL', strength: Math.min(100, Math.abs((currentPrice - vwapValue) / vwapValue) * 500), description: currentPrice > vwapValue ? 'Price above VWAP — bullish institutional flow' : 'Price below VWAP — bearish institutional flow' });

  // 15. ADX
  const adxResult = ADX(candles, 14);
  indicators.push({ name: 'ADX (14)', value: adxResult, signal: adxResult.plusDI > adxResult.minusDI ? 'BUY' : 'SELL', strength: Math.min(100, adxResult.adx * 2), description: `ADX: ${adxResult.adx.toFixed(1)} — ${adxResult.adx > 25 ? 'Strong trend' : 'Weak/no trend'}` });

  // 16. Supertrend
  const st = supertrend(candles);
  indicators.push({ name: 'Supertrend', value: st.value, signal: st.direction === 'UP' ? 'BUY' : 'SELL', strength: 65, description: `Supertrend: ${st.direction} at $${st.value.toFixed(2)}` });

  // 17. Ichimoku
  const ichi = ichimokuCloud(candles);
  const aboveCloud = currentPrice > Math.max(ichi.senkouA, ichi.senkouB);
  const belowCloud = currentPrice < Math.min(ichi.senkouA, ichi.senkouB);
  indicators.push({ name: 'Ichimoku Cloud', value: ichi, signal: aboveCloud ? 'BUY' : belowCloud ? 'SELL' : 'NEUTRAL', strength: aboveCloud || belowCloud ? 70 : 40, description: aboveCloud ? 'Price above Kumo cloud — bullish' : belowCloud ? 'Price below Kumo cloud — bearish' : 'Price inside cloud — consolidation' });

  // 18. Parabolic SAR
  const psar = parabolicSAR(candles);
  indicators.push({ name: 'Parabolic SAR', value: psar.value, signal: psar.trend === 'UP' ? 'BUY' : 'SELL', strength: 60, description: `PSAR: ${psar.trend} trend at $${psar.value.toFixed(2)}` });

  // 19. OBV trend
  const obvValue = OBV(candles);
  const obvPrev = OBV(candles.slice(0, -5));
  indicators.push({ name: 'OBV', value: obvValue, signal: obvValue > obvPrev ? 'BUY' : 'SELL', strength: 55, description: obvValue > obvPrev ? 'Volume trend rising — accumulation' : 'Volume trend falling — distribution' });

  // 20. Chaikin Money Flow
  const cmfValue = chaikinMoneyFlow(candles, 20);
  indicators.push({ name: 'Chaikin Money Flow', value: cmfValue, signal: cmfValue > 0.05 ? 'BUY' : cmfValue < -0.05 ? 'SELL' : 'NEUTRAL', strength: Math.min(100, Math.abs(cmfValue) * 500), description: `CMF: ${cmfValue.toFixed(4)} — ${cmfValue > 0 ? 'Buying pressure' : 'Selling pressure'}` });

  // 21. Historical Volatility
  const hv = historicalVolatility(closes, 20);
  indicators.push({ name: 'Historical Volatility', value: hv, signal: 'NEUTRAL', strength: 50, description: `Annualized volatility: ${hv.toFixed(1)}%` });

  // Summary
  let buyCount = 0, sellCount = 0, neutralCount = 0;
  for (const ind of indicators) {
    if (ind.signal === 'BUY' || ind.signal === 'STRONG_BUY') buyCount++;
    else if (ind.signal === 'SELL' || ind.signal === 'STRONG_SELL') sellCount++;
    else neutralCount++;
  }

  const weightedScore = indicators.reduce((acc, ind) => {
    const dir = (ind.signal === 'BUY' || ind.signal === 'STRONG_BUY') ? 1 : (ind.signal === 'SELL' || ind.signal === 'STRONG_SELL') ? -1 : 0;
    return acc + dir * ind.strength;
  }, 0);
  const maxPossibleScore = indicators.length * 100;
  const overallScore = 50 + (weightedScore / maxPossibleScore) * 50;

  let signal = 'NEUTRAL';
  if (overallScore >= 70) signal = 'STRONG_BUY';
  else if (overallScore >= 58) signal = 'BUY';
  else if (overallScore <= 30) signal = 'STRONG_SELL';
  else if (overallScore <= 42) signal = 'SELL';

  return { indicators, summary: { signal, buyCount, sellCount, neutralCount, overallScore: Math.round(overallScore) } };
}
