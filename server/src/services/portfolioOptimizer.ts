// ============================================================
// CryptoPilot Portfolio Optimizer — Modern Portfolio Theory
// Mean-Variance Optimization & Risk Engine
// ============================================================

export interface AssetAllocation {
  coinId: string;
  symbol: string;
  name: string;
  currentWeight: number;
  optimalWeight: number;
  expectedReturn: number;
  volatility: number;
  sharpeContribution: number;
}

export interface OptimizationResult {
  portfolio: AssetAllocation[];
  metrics: {
    expectedReturn: number;
    portfolioVolatility: number;
    sharpeRatio: number;
    diversificationRatio: number;
  };
  riskProfile: 'conservative' | 'moderate' | 'aggressive';
}

export interface RiskMetrics {
  valueAtRisk95: number;
  valueAtRisk99: number;
  conditionalVaR: number;
  maxDrawdown: number;
  currentDrawdown: number;
  beta: number;
  correlationWithBTC: number;
  volatility30d: number;
  volatility90d: number;
  riskScore: number; // 1-100
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'EXTREME';
}

/** Compute expected returns from historical price data */
function computeReturns(prices: number[]): number[] {
  const returns: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
  }
  return returns;
}

/** Mean of array */
function mean(arr: number[]): number {
  return arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}

/** Standard deviation of array */
function stdDev(arr: number[]): number {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.map(v => (v - m) ** 2).reduce((a, b) => a + b, 0) / (arr.length - 1));
}

/** Covariance between two arrays */
function covariance(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 2) return 0;
  const meanA = mean(a.slice(0, n));
  const meanB = mean(b.slice(0, n));
  let cov = 0;
  for (let i = 0; i < n; i++) {
    cov += (a[i] - meanA) * (b[i] - meanB);
  }
  return cov / (n - 1);
}

/** Correlation coefficient */
function correlation(a: number[], b: number[]): number {
  const stdA = stdDev(a);
  const stdB = stdDev(b);
  if (stdA === 0 || stdB === 0) return 0;
  return covariance(a, b) / (stdA * stdB);
}

/**
 * Compute correlation matrix for a set of assets
 */
export function computeCorrelationMatrix(priceArrays: number[][]): number[][] {
  const n = priceArrays.length;
  const returnArrays = priceArrays.map(computeReturns);
  const matrix: number[][] = [];
  for (let i = 0; i < n; i++) {
    matrix[i] = [];
    for (let j = 0; j < n; j++) {
      matrix[i][j] = i === j ? 1 : correlation(returnArrays[i], returnArrays[j]);
    }
  }
  return matrix;
}

/**
 * Mean-Variance Optimization — find optimal portfolio weights
 * Uses simplified analytical approach (equal risk contribution for practical use)
 */
export function optimizePortfolio(
  assets: Array<{ coinId: string; symbol: string; name: string; prices: number[]; currentWeight: number }>,
  riskProfile: 'conservative' | 'moderate' | 'aggressive' = 'moderate'
): OptimizationResult {
  const riskTolerance = { conservative: 0.3, moderate: 0.6, aggressive: 0.9 }[riskProfile];
  const minCashWeight = { conservative: 0.30, moderate: 0.15, aggressive: 0.05 }[riskProfile];

  // Calculate returns and volatilities for each asset
  const assetData = assets.map(asset => {
    const returns = computeReturns(asset.prices);
    const avgReturn = mean(returns) * 252; // Annualized
    const vol = stdDev(returns) * Math.sqrt(252); // Annualized
    const sharpe = vol > 0 ? avgReturn / vol : 0;
    return { ...asset, returns, avgReturn, vol, sharpe };
  });

  // Risk-adjusted weight allocation: higher Sharpe = more allocation
  const totalSharpe = assetData.reduce((s, a) => s + Math.max(0, a.sharpe), 0);
  const investableWeight = 1 - minCashWeight;

  const portfolio: AssetAllocation[] = assetData.map(asset => {
    // Base weight from Sharpe ratio
    const sharpeWeight = totalSharpe > 0
      ? (Math.max(0, asset.sharpe) / totalSharpe) * investableWeight
      : investableWeight / assets.length;

    // Apply risk tolerance scaling
    const maxWeight = riskTolerance * 0.5; // Max 45% per asset for aggressive
    const optimalWeight = Math.min(sharpeWeight, maxWeight);

    return {
      coinId: asset.coinId,
      symbol: asset.symbol,
      name: asset.name,
      currentWeight: asset.currentWeight,
      optimalWeight: Math.round(optimalWeight * 10000) / 10000,
      expectedReturn: Math.round(asset.avgReturn * 10000) / 10000,
      volatility: Math.round(asset.vol * 10000) / 10000,
      sharpeContribution: Math.round(asset.sharpe * 100) / 100,
    };
  });

  // Normalize weights to sum to investableWeight
  const totalWeight = portfolio.reduce((s, a) => s + a.optimalWeight, 0);
  if (totalWeight > 0) {
    portfolio.forEach(a => { a.optimalWeight = Math.round((a.optimalWeight / totalWeight) * investableWeight * 10000) / 10000; });
  }

  // Portfolio-level metrics
  const portfolioReturn = portfolio.reduce((s, a) => s + a.optimalWeight * a.expectedReturn, 0);
  const portfolioVol = Math.sqrt(
    portfolio.reduce((s, a) => s + (a.optimalWeight * a.volatility) ** 2, 0)
  );
  const portfolioSharpe = portfolioVol > 0 ? portfolioReturn / portfolioVol : 0;

  // Diversification ratio: weighted avg vol / portfolio vol
  const weightedAvgVol = portfolio.reduce((s, a) => s + a.optimalWeight * a.volatility, 0);
  const diversificationRatio = portfolioVol > 0 ? weightedAvgVol / portfolioVol : 1;

  return {
    portfolio,
    metrics: {
      expectedReturn: Math.round(portfolioReturn * 10000) / 10000,
      portfolioVolatility: Math.round(portfolioVol * 10000) / 10000,
      sharpeRatio: Math.round(portfolioSharpe * 100) / 100,
      diversificationRatio: Math.round(diversificationRatio * 100) / 100,
    },
    riskProfile,
  };
}

/**
 * Calculate comprehensive risk metrics for a portfolio
 */
export function calculateRiskMetrics(
  portfolioValues: number[],
  btcPrices?: number[]
): RiskMetrics {
  if (portfolioValues.length < 10) {
    return { valueAtRisk95: 0, valueAtRisk99: 0, conditionalVaR: 0, maxDrawdown: 0, currentDrawdown: 0, beta: 1, correlationWithBTC: 0.7, volatility30d: 0, volatility90d: 0, riskScore: 50, riskLevel: 'MODERATE' };
  }

  const returns = computeReturns(portfolioValues);
  const currentValue = portfolioValues[portfolioValues.length - 1];

  // Value at Risk (Historical Simulation)
  const sortedReturns = [...returns].sort((a, b) => a - b);
  const idx95 = Math.floor(sortedReturns.length * 0.05);
  const idx99 = Math.floor(sortedReturns.length * 0.01);
  const valueAtRisk95 = Math.abs(sortedReturns[idx95] || 0) * currentValue;
  const valueAtRisk99 = Math.abs(sortedReturns[idx99] || 0) * currentValue;

  // Conditional VaR (Expected Shortfall) — average of worst 5% returns
  const worstReturns = sortedReturns.slice(0, Math.max(1, idx95));
  const conditionalVaR = Math.abs(mean(worstReturns)) * currentValue;

  // Max Drawdown
  let peak = portfolioValues[0];
  let maxDD = 0;
  let currentDD = 0;
  for (const val of portfolioValues) {
    if (val > peak) peak = val;
    const dd = (peak - val) / peak;
    maxDD = Math.max(maxDD, dd);
    currentDD = dd;
  }

  // Volatility
  const vol30d = stdDev(returns.slice(-30)) * Math.sqrt(252);
  const vol90d = stdDev(returns.slice(-90)) * Math.sqrt(252);

  // Beta and correlation with BTC
  let beta = 1;
  let corrWithBTC = 0.7;
  if (btcPrices && btcPrices.length > 10) {
    const btcReturns = computeReturns(btcPrices);
    const n = Math.min(returns.length, btcReturns.length);
    const portRet = returns.slice(-n);
    const btcRet = btcReturns.slice(-n);
    corrWithBTC = correlation(portRet, btcRet);
    const btcVar = stdDev(btcRet) ** 2;
    beta = btcVar > 0 ? covariance(portRet, btcRet) / btcVar : 1;
  }

  // Risk Score (composite)
  let riskScore = 50;
  riskScore += vol30d > 0.8 ? 20 : vol30d > 0.5 ? 10 : vol30d > 0.3 ? 5 : 0;
  riskScore += maxDD > 0.4 ? 20 : maxDD > 0.2 ? 10 : maxDD > 0.1 ? 5 : 0;
  riskScore += corrWithBTC > 0.9 ? 10 : corrWithBTC > 0.7 ? 5 : 0;
  riskScore = Math.min(100, Math.max(1, riskScore));

  const riskLevel = riskScore <= 30 ? 'LOW' : riskScore <= 55 ? 'MODERATE' : riskScore <= 80 ? 'HIGH' : 'EXTREME';

  return {
    valueAtRisk95: Math.round(valueAtRisk95 * 100) / 100,
    valueAtRisk99: Math.round(valueAtRisk99 * 100) / 100,
    conditionalVaR: Math.round(conditionalVaR * 100) / 100,
    maxDrawdown: Math.round(maxDD * 10000) / 10000,
    currentDrawdown: Math.round(currentDD * 10000) / 10000,
    beta: Math.round(beta * 100) / 100,
    correlationWithBTC: Math.round(corrWithBTC * 100) / 100,
    volatility30d: Math.round(vol30d * 10000) / 10000,
    volatility90d: Math.round(vol90d * 10000) / 10000,
    riskScore,
    riskLevel,
  };
}
