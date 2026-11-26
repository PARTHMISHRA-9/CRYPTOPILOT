// ============================================================
// CryptoPilot RAG Knowledge Base Service
// Curated crypto trading knowledge for context injection
// ============================================================

export interface KnowledgeEntry {
  category: string;
  title: string;
  content: string;
  keywords: string[];
}

const KNOWLEDGE_BASE: KnowledgeEntry[] = [
  // Technical Analysis
  { category: 'technical_analysis', title: 'RSI (Relative Strength Index)', content: 'RSI measures momentum on a 0-100 scale. RSI < 30 indicates oversold conditions (potential buy), RSI > 70 indicates overbought (potential sell). RSI divergence with price is a powerful reversal signal. Use 14-period RSI for swing trading, 7-period for short-term. Wilder smoothing prevents whipsaws.', keywords: ['rsi', 'oversold', 'overbought', 'momentum', 'relative strength'] },
  { category: 'technical_analysis', title: 'MACD (Moving Average Convergence Divergence)', content: 'MACD = EMA(12) - EMA(26). Signal line = EMA(9) of MACD. Buy when MACD crosses above signal (bullish crossover), sell when below (bearish). Histogram shows momentum strength. Zero-line crossovers confirm trend direction. MACD divergence with price signals potential reversals.', keywords: ['macd', 'crossover', 'signal', 'ema', 'histogram', 'convergence'] },
  { category: 'technical_analysis', title: 'Bollinger Bands', content: 'Middle band = SMA(20), Upper = SMA + 2σ, Lower = SMA - 2σ. Price touching lower band in uptrend = buy signal. Band squeeze (narrowing) precedes breakouts. %B indicates position within bands. Band width measures volatility. Mean reversion strategy: buy at lower band, sell at upper.', keywords: ['bollinger', 'bands', 'squeeze', 'volatility', 'standard deviation'] },
  { category: 'technical_analysis', title: 'Ichimoku Cloud', content: 'Tenkan-sen (9): fast line. Kijun-sen (26): base line. Senkou Span A/B form the cloud. Price above cloud = bullish, below = bearish. TK cross above cloud = strong buy. Cloud acts as support/resistance. Chikou Span confirms trend when above/below price. Ideal for trend identification.', keywords: ['ichimoku', 'cloud', 'tenkan', 'kijun', 'senkou', 'chikou'] },
  { category: 'technical_analysis', title: 'Fibonacci Retracement', content: 'Key levels: 23.6%, 38.2%, 50%, 61.8%, 78.6%. Draw from swing low to swing high. 61.8% is the "golden ratio" — strongest support/resistance. Price often retraces to 38.2-61.8% before continuing trend. Use with volume confirmation. Extensions (161.8%, 261.8%) for profit targets.', keywords: ['fibonacci', 'retracement', 'golden ratio', 'support', 'resistance', 'levels'] },
  { category: 'technical_analysis', title: 'Moving Averages Strategy', content: 'SMA(50) and SMA(200) crossing = Golden Cross (bullish) or Death Cross (bearish). EMA reacts faster than SMA. Use EMA for short-term (12, 26), SMA for long-term (50, 200). Price above MA = support, below = resistance. 200 SMA is the institutional trend indicator.', keywords: ['moving average', 'sma', 'ema', 'golden cross', 'death cross', 'trend'] },
  { category: 'technical_analysis', title: 'Volume Analysis', content: 'Volume confirms price moves. Rising price + rising volume = strong trend. Rising price + falling volume = weak trend, potential reversal. OBV tracks cumulative volume flow. Volume spikes at support/resistance = significant levels. VWAP is institutional benchmark.', keywords: ['volume', 'obv', 'vwap', 'confirmation', 'flow'] },
  { category: 'technical_analysis', title: 'Candlestick Patterns', content: 'Doji: indecision. Hammer/Inverted Hammer: reversal at support. Engulfing: strong reversal. Morning/Evening Star: three-candle reversal. Three White Soldiers: bullish continuation. Hanging Man: bearish reversal at top. Always confirm patterns with volume and next candle.', keywords: ['candlestick', 'doji', 'hammer', 'engulfing', 'reversal', 'pattern'] },
  { category: 'technical_analysis', title: 'ADX (Average Directional Index)', content: 'ADX measures trend strength 0-100. ADX > 25 = trending market. ADX < 20 = ranging market. +DI above -DI = bullish trend. -DI above +DI = bearish trend. Use ADX to filter — only trade momentum strategies when ADX > 25. ADX rising = strengthening trend regardless of direction.', keywords: ['adx', 'trend strength', 'directional', 'ranging', 'trending'] },
  // Risk Management
  { category: 'risk_management', title: 'Position Sizing - 2% Rule', content: 'Never risk more than 2% of total portfolio on a single trade. Calculate: Risk Amount = Portfolio × 0.02. Position Size = Risk Amount / (Entry Price - Stop Loss). This ensures survival through losing streaks. Adjust to 1% for volatile assets. Scale position based on conviction and volatility.', keywords: ['position sizing', '2%', 'risk', 'stop loss', 'portfolio'] },
  { category: 'risk_management', title: 'Kelly Criterion', content: 'Optimal bet size: f* = (bp - q) / b where b = win/loss ratio, p = win probability, q = 1-p. Full Kelly is aggressive — use Half Kelly (f*/2) in practice. Requires knowing your win rate and average win/loss. Over-betting (exceeding Kelly) guarantees eventual ruin. Track your stats to calibrate.', keywords: ['kelly', 'criterion', 'optimal', 'bet size', 'position'] },
  { category: 'risk_management', title: 'Stop-Loss Strategies', content: 'Fixed stop: set at specific price level below support. Percentage stop: 5-15% below entry. ATR stop: 2× ATR below entry (volatility-adjusted). Trailing stop: follows price up, locks in profits. Mental stops are unreliable — always use hard stops. Never move stop-loss further away from entry.', keywords: ['stop loss', 'trailing', 'atr', 'risk', 'exit'] },
  { category: 'risk_management', title: 'Drawdown Management', content: 'Maximum acceptable drawdown: 20-30% for aggressive, 10-15% for conservative. After 15% drawdown, reduce position sizes by 50%. After 25% drawdown, pause trading and review strategy. Recovery from 50% loss requires 100% gain. Protect capital above all else. Track peak-to-trough equity.', keywords: ['drawdown', 'maximum', 'recovery', 'capital preservation', 'equity'] },
  { category: 'risk_management', title: 'Correlation Risk', content: 'Most crypto assets are highly correlated (BTC correlation > 0.7). True diversification requires uncorrelated assets. Use correlation matrix to identify pairs. During black swan events, correlations approach 1.0. Include stablecoins and consider cross-asset diversification (stocks, commodities) for true risk reduction.', keywords: ['correlation', 'diversification', 'uncorrelated', 'risk', 'matrix'] },
  // Trading Strategies
  { category: 'trading_strategies', title: 'Dollar Cost Averaging (DCA)', content: 'Invest fixed amount at regular intervals regardless of price. Reduces impact of volatility. Enhanced DCA: increase buy amount when RSI < 30, decrease when RSI > 70. Value averaging: adjust purchases to hit target portfolio growth rate. Best for long-term accumulation of conviction assets.', keywords: ['dca', 'dollar cost averaging', 'regular', 'accumulation', 'invest'] },
  { category: 'trading_strategies', title: 'Grid Trading', content: 'Place buy orders below current price and sell orders above at fixed intervals. Profits from price oscillations within range. Set grid range using Bollinger Bands or ATR. Geometric grids outperform arithmetic in trending markets. Risk: price moves outside grid range. Best in ranging markets with clear support/resistance.', keywords: ['grid', 'range', 'oscillation', 'buy sell', 'automation'] },
  { category: 'trading_strategies', title: 'Momentum Trading', content: 'Buy assets with strong upward momentum, sell declining ones. Use EMA crossovers (12/26), ADX > 25, RSI between 50-70 for entries. Exit when momentum fades (MACD bearish crossover). Higher timeframes (4H, Daily) reduce false signals. Combine with volume confirmation. Trend is your friend — dont fight it.', keywords: ['momentum', 'trend following', 'ema crossover', 'adx', 'breakout'] },
  { category: 'trading_strategies', title: 'Mean Reversion', content: 'Prices tend to revert to their mean over time. Buy when price deviates significantly below mean (Z-score < -2), sell above. Use Bollinger Bands, RSI extremes, or standard deviation. Works best in ranging markets. Dangerous in trending markets — add trend filter. Combine with support/resistance levels.', keywords: ['mean reversion', 'bollinger', 'z-score', 'deviation', 'range'] },
  { category: 'trading_strategies', title: 'Scalping Strategy', content: 'Very short-term trades (seconds to minutes) capturing small price movements. Use 1m-5m charts. VWAP deviation entries: buy below VWAP, sell above. Order book imbalance analysis. Requires low latency and tight spreads. Risk: transaction fees eat profits. Use 0.5% stop-loss. High win rate but small per-trade profit.', keywords: ['scalping', 'short-term', 'vwap', 'quick', 'small profit'] },
  { category: 'trading_strategies', title: 'Arbitrage Trading', content: 'Exploit price differences across exchanges or trading pairs. Spatial arbitrage: buy on exchange A, sell on exchange B. Triangular: exploit price inefficiency across three pairs (BTC/ETH, ETH/USDT, BTC/USDT). Requires speed and low fees. Profits are small but low-risk. Automation is essential.', keywords: ['arbitrage', 'exchange', 'price difference', 'triangular', 'exploit'] },
  // Portfolio Management
  { category: 'portfolio_management', title: 'Modern Portfolio Theory', content: 'MPT optimizes portfolio for maximum return at given risk level. Efficient Frontier: set of optimal portfolios. Diversification reduces unsystematic risk. Calculate expected returns, variances, and covariances. Sharpe Ratio = (Return - Risk-free) / Std Dev — higher is better. Min-variance portfolio has lowest risk.', keywords: ['mpt', 'modern portfolio', 'efficient frontier', 'sharpe', 'optimization'] },
  { category: 'portfolio_management', title: 'Rebalancing Frequency', content: 'Threshold-based: rebalance when allocation deviates >5% from target. Calendar-based: monthly or quarterly. Hybrid: check monthly, rebalance if deviation >3%. Over-rebalancing increases costs. Under-rebalancing increases risk. Tax-loss harvesting during rebalancing can offset gains.', keywords: ['rebalancing', 'frequency', 'threshold', 'allocation', 'target'] },
  { category: 'portfolio_management', title: 'Risk-Adjusted Returns', content: 'Sharpe Ratio: (Return - Risk-free Rate) / Std Dev. Sortino: uses only downside deviation (better for crypto). Calmar: Return / Max Drawdown. Information Ratio: excess return vs benchmark. Always evaluate strategies on risk-adjusted basis, not absolute returns. A 50% return with 40% drawdown is worse than 30% return with 10% drawdown.', keywords: ['sharpe', 'sortino', 'calmar', 'risk-adjusted', 'return', 'ratio'] },
  // Market Fundamentals
  { category: 'market_fundamentals', title: 'Market Cycles', content: 'Crypto follows 4-year cycles aligned with Bitcoin halving. Accumulation → Markup → Distribution → Markdown. Use 200-week MA as cycle bottom indicator. Fear & Greed extremes signal cycle tops/bottoms. Institutional adoption is smoothing cycles but not eliminating them. On-chain metrics (MVRV, SOPR) help identify cycle phase.', keywords: ['cycle', 'halving', 'accumulation', 'distribution', 'market phase'] },
  { category: 'market_fundamentals', title: 'On-Chain Metrics', content: 'MVRV (Market Value to Realized Value): >3.5 signals top, <1 signals bottom. SOPR (Spent Output Profit Ratio): >1 sellers in profit, <1 capitulation. Exchange inflows: rising = selling pressure. Long-term holder supply: accumulation indicator. Hash rate: network security and miner confidence.', keywords: ['on-chain', 'mvrv', 'sopr', 'exchange flow', 'hash rate', 'whale'] },
  { category: 'market_fundamentals', title: 'Fear & Greed Index', content: 'Measures market sentiment 0-100. Extreme Fear (0-25): potential buying opportunity. Fear (25-45): caution. Neutral (45-55): balanced. Greed (55-75): caution. Extreme Greed (75-100): potential selling signal. Components: volatility, momentum, social media, surveys, dominance, trends. Contrarian indicator.', keywords: ['fear', 'greed', 'sentiment', 'index', 'contrarian'] },
  // Crypto Basics
  { category: 'crypto_basics', title: 'Bitcoin Fundamentals', content: 'Fixed supply: 21 million BTC. Halving every ~4 years reduces new supply by 50%. Digital gold narrative: store of value. Lightning Network for fast payments. ETF approval drives institutional adoption. Dominance typically rises in bear markets, falls in alt season. Hash rate indicates network security.', keywords: ['bitcoin', 'btc', 'halving', 'supply', 'etf', 'digital gold'] },
  { category: 'crypto_basics', title: 'Ethereum Ecosystem', content: 'Smart contract platform. Proof of Stake (post-Merge). EIP-1559 burns fees: potentially deflationary. DeFi TVL indicates ecosystem health. Layer 2 solutions (Arbitrum, Optimism) reduce costs. The Merge reduced energy consumption 99.95%. ETH/BTC ratio tracks alt market sentiment.', keywords: ['ethereum', 'eth', 'defi', 'smart contract', 'layer 2', 'staking'] },
  { category: 'crypto_basics', title: 'DeFi Fundamentals', content: 'TVL (Total Value Locked) measures DeFi ecosystem size. Yield farming: earn returns by providing liquidity. Impermanent loss: risk of LP positions in volatile pairs. Flash loan attacks: security risk. AMMs (Uniswap, Curve) replace traditional order books. Smart contract audits are essential for security.', keywords: ['defi', 'tvl', 'yield farming', 'liquidity', 'amm', 'smart contract'] },
];

/**
 * Find relevant knowledge entries for a user query
 */
export function findRelevantKnowledge(query: string, maxResults: number = 5): KnowledgeEntry[] {
  const queryLower = query.toLowerCase();
  const queryTerms = queryLower.split(/\s+/).filter(t => t.length > 2);

  const scored = KNOWLEDGE_BASE.map(entry => {
    let score = 0;
    // Keyword matching
    for (const keyword of entry.keywords) {
      if (queryLower.includes(keyword)) score += 10;
      for (const term of queryTerms) {
        if (keyword.includes(term) || term.includes(keyword)) score += 3;
      }
    }
    // Title matching
    if (queryLower.includes(entry.title.toLowerCase())) score += 15;
    for (const term of queryTerms) {
      if (entry.title.toLowerCase().includes(term)) score += 5;
    }
    // Category matching
    for (const term of queryTerms) {
      if (entry.category.includes(term)) score += 2;
    }
    return { entry, score };
  });

  return scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults)
    .map(s => s.entry);
}

/**
 * Build a context prompt for the LLM with relevant knowledge and portfolio data
 */
export function buildContextPrompt(
  query: string,
  portfolioContext?: string,
  marketContext?: string
): string {
  const relevantKnowledge = findRelevantKnowledge(query, 3);

  let context = '';

  if (portfolioContext) {
    context += `\n## User's Current Portfolio:\n${portfolioContext}\n`;
  }

  if (marketContext) {
    context += `\n## Current Market Data:\n${marketContext}\n`;
  }

  if (relevantKnowledge.length > 0) {
    context += '\n## Relevant Knowledge:\n';
    for (const entry of relevantKnowledge) {
      context += `### ${entry.title}\n${entry.content}\n\n`;
    }
  }

  return context;
}
