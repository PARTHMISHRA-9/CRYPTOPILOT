import { analyzeAll, IndicatorResult } from './technicalAnalysis';

// ============================================================
// CryptoPilot Multi-Factor Signal Aggregation Engine
// Combines 25+ indicators into a unified trading signal
// ============================================================

export interface AggregatedSignal {
  coinId: string;
  signal: 'STRONG_BUY' | 'BUY' | 'NEUTRAL' | 'SELL' | 'STRONG_SELL';
  confidence: number;
  scores: { trend: number; momentum: number; volume: number; volatility: number; supportResistance: number };
  confluence: boolean;
  indicators: IndicatorResult[];
  summary: { buyCount: number; sellCount: number; neutralCount: number; overallScore: number };
  timestamp: Date;
}

// Indicator category weights
const WEIGHTS = { trend: 0.30, momentum: 0.25, volume: 0.20, volatility: 0.15, supportResistance: 0.10 };

// Categorize indicators
const CATEGORIES: Record<string, string[]> = {
  trend: ['SMA (20)', 'SMA (50)', 'SMA (200)', 'EMA (12/26)', 'Supertrend', 'Ichimoku Cloud', 'Parabolic SAR', 'VWAP'],
  momentum: ['RSI (14)', 'Stochastic RSI', 'MACD (12,26,9)', 'Williams %R', 'CCI (20)', 'ROC (12)', 'MFI (14)', 'ADX (14)'],
  volume: ['OBV', 'Chaikin Money Flow'],
  volatility: ['Bollinger Bands', 'ATR (14)', 'Historical Volatility'],
  supportResistance: [],
};

function categorizeIndicator(name: string): string {
  for (const [cat, names] of Object.entries(CATEGORIES)) {
    if (names.some(n => name.includes(n) || n.includes(name))) return cat;
  }
  return 'momentum'; // default category
}

function scoreCategory(indicators: IndicatorResult[]): number {
  if (indicators.length === 0) return 50;
  let score = 0;
  for (const ind of indicators) {
    const dir = (ind.signal === 'BUY' || ind.signal === 'STRONG_BUY') ? 1 : (ind.signal === 'SELL' || ind.signal === 'STRONG_SELL') ? -1 : 0;
    score += dir * (ind.strength / 100);
  }
  return 50 + (score / indicators.length) * 50;
}

/**
 * Generate an aggregated multi-factor signal for a coin
 */
export async function getAggregatedSignal(coinId: string, timeframe: string = '1d'): Promise<AggregatedSignal> {
  const analysis = await analyzeAll(coinId, timeframe);

  // Categorize indicators
  const categorized: Record<string, IndicatorResult[]> = { trend: [], momentum: [], volume: [], volatility: [], supportResistance: [] };
  for (const ind of analysis.indicators) {
    const cat = categorizeIndicator(ind.name);
    if (categorized[cat]) categorized[cat].push(ind);
  }

  // Score each category
  const scores = {
    trend: scoreCategory(categorized.trend),
    momentum: scoreCategory(categorized.momentum),
    volume: scoreCategory(categorized.volume),
    volatility: scoreCategory(categorized.volatility),
    supportResistance: scoreCategory(categorized.supportResistance),
  };

  // Weighted overall score
  const overallScore = scores.trend * WEIGHTS.trend + scores.momentum * WEIGHTS.momentum + scores.volume * WEIGHTS.volume + scores.volatility * WEIGHTS.volatility + scores.supportResistance * WEIGHTS.supportResistance;

  // Confluence detection: 80%+ indicators agree
  const totalDirectional = analysis.summary.buyCount + analysis.summary.sellCount;
  const maxDirectional = Math.max(analysis.summary.buyCount, analysis.summary.sellCount);
  const confluence = totalDirectional > 0 && (maxDirectional / (totalDirectional + analysis.summary.neutralCount)) >= 0.7;

  // Confidence: higher when more indicators agree
  const agreementRatio = totalDirectional > 0 ? maxDirectional / (totalDirectional + analysis.summary.neutralCount) : 0;
  const confidence = Math.round(agreementRatio * 100);

  // Final signal
  let signal: AggregatedSignal['signal'] = 'NEUTRAL';
  if (overallScore >= 68) signal = 'STRONG_BUY';
  else if (overallScore >= 57) signal = 'BUY';
  else if (overallScore <= 32) signal = 'STRONG_SELL';
  else if (overallScore <= 43) signal = 'SELL';

  return {
    coinId,
    signal,
    confidence,
    scores,
    confluence,
    indicators: analysis.indicators,
    summary: { ...analysis.summary, overallScore: Math.round(overallScore) },
    timestamp: new Date(),
  };
}

/**
 * Get signals for multiple coins
 */
export async function getMultiCoinSignals(coinIds: string[]): Promise<AggregatedSignal[]> {
  const results = await Promise.allSettled(coinIds.map(id => getAggregatedSignal(id)));
  return results
    .filter((r): r is PromiseFulfilledResult<AggregatedSignal> => r.status === 'fulfilled')
    .map(r => r.value);
}
