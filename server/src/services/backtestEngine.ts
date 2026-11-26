import { BaseStrategy, Candle, PortfolioState, StrategyConfig, StrategyMetrics, TradeRecord, StrategyRegistry } from './strategyEngine';
import { getOHLCV } from './ohlcvService';
import { AdvancedDCAStrategy } from './strategies/dcaAdvanced';
import { SmartGridStrategy } from './strategies/gridSmart';
import { MomentumStrategy } from './strategies/momentum';
import { MeanReversionStrategy } from './strategies/meanReversion';
import { ScalpingStrategy } from './strategies/scalping';
import { ArbitrageStrategy } from './strategies/arbitrage';

// Register all strategies
StrategyRegistry.register('dca_advanced', AdvancedDCAStrategy as any);
StrategyRegistry.register('grid_smart', SmartGridStrategy as any);
StrategyRegistry.register('momentum', MomentumStrategy as any);
StrategyRegistry.register('mean_reversion', MeanReversionStrategy as any);
StrategyRegistry.register('scalping', ScalpingStrategy as any);
StrategyRegistry.register('arbitrage', ArbitrageStrategy as any);

// ============================================================
// CryptoPilot Backtesting Engine
// Historical strategy simulation with realistic modeling
// ============================================================

export interface BacktestConfig {
  strategyType: string;
  coinId: string;
  symbol: string;
  startCapital: number;
  days: number;
  config?: Partial<StrategyConfig>;
}

export interface BacktestResult {
  strategyType: string;
  coinId: string;
  startCapital: number;
  finalCapital: number;
  metrics: StrategyMetrics;
  trades: TradeRecord[];
  equityCurve: { timestamp: number; equity: number }[];
  buyAndHoldReturn: number;
  outperformance: number;
  config: StrategyConfig;
}

/**
 * Run a historical backtest for a strategy
 */
export async function runBacktest(btConfig: BacktestConfig): Promise<BacktestResult> {
  const { strategyType, coinId, symbol, startCapital, days, config: userConfig } = btConfig;

  // Fetch historical data
  // Strategies require a 30-candle lookback; fetch it in addition to the selected test window.
  const candles = await getOHLCV(coinId, '1d', Math.max(60, days + 30));
  if (candles.length < 30) throw new Error(`Insufficient data for backtest: ${candles.length} candles (need 30+)`);

  // Build strategy config
  const strategyConfig: StrategyConfig = {
    strategyType,
    coinId,
    symbol: symbol || coinId.toUpperCase(),
    allocatedCapital: startCapital,
    maxPositionSizePct: 20,
    maxDrawdownPct: 30,
    stopLossPct: 10,
    takeProfitPct: 30,
    feeRate: 0.001, // 0.1% per trade
    ...userConfig,
  };

  const strategy = StrategyRegistry.create(strategyType, strategyConfig);

  // Simulate walk-forward: evaluate strategy at each candle
  let cashBalance = startCapital;
  let holdings = 0;
  let entryPrice = 0;
  let entryTime = new Date();
  const equityCurve: { timestamp: number; equity: number }[] = [];
  const trades: TradeRecord[] = [];

  for (let i = 30; i < candles.length; i++) {
    const historySlice = candles.slice(0, i + 1);
    const currentPrice = candles[i].close;

    const portfolio: PortfolioState = {
      cashBalance,
      positions: holdings > 0
        ? [{ coinId, symbol: strategyConfig.symbol, entryPrice, currentPrice, quantity: holdings, side: 'LONG', unrealizedPnL: (currentPrice - entryPrice) * holdings, unrealizedPnLPct: entryPrice > 0 ? ((currentPrice - entryPrice) / entryPrice) * 100 : 0, entryTime }]
        : [],
      totalValue: cashBalance + holdings * currentPrice,
    };

    const signals = strategy.evaluate(historySlice, portfolio);

    for (const signal of signals) {
      if (signal.action === 'BUY' && cashBalance >= signal.quantity * signal.price) {
        const cost = signal.quantity * signal.price;
        const fee = cost * strategyConfig.feeRate;
        cashBalance -= cost + fee;
        if (holdings === 0) { entryPrice = signal.price; entryTime = new Date(candles[i].timestamp); }
        else { entryPrice = (entryPrice * holdings + signal.price * signal.quantity) / (holdings + signal.quantity); }
        holdings += signal.quantity;
      } else if (signal.action === 'SELL' && holdings > 0) {
        const sellQty = Math.min(signal.quantity, holdings);
        const revenue = sellQty * signal.price;
        const fee = revenue * strategyConfig.feeRate;
        cashBalance += revenue - fee;
        const pnl = (signal.price - entryPrice) * sellQty - fee;
        trades.push({
          coinId, symbol: strategyConfig.symbol, side: 'SELL',
          entryPrice, exitPrice: signal.price, quantity: sellQty,
          pnl, pnlPct: ((signal.price - entryPrice) / entryPrice) * 100,
          fees: fee, entryTime, exitTime: new Date(candles[i].timestamp), reason: signal.reason,
        });
        holdings -= sellQty;
        if (holdings <= 0) { holdings = 0; entryPrice = 0; }
      }
    }

    equityCurve.push({ timestamp: candles[i].timestamp, equity: cashBalance + holdings * currentPrice });
  }

  // Close any remaining position
  if (holdings > 0) {
    const lastPrice = candles[candles.length - 1].close;
    const revenue = holdings * lastPrice;
    const fee = revenue * strategyConfig.feeRate;
    cashBalance += revenue - fee;
    trades.push({
      coinId, symbol: strategyConfig.symbol, side: 'SELL',
      entryPrice, exitPrice: lastPrice, quantity: holdings,
      pnl: (lastPrice - entryPrice) * holdings - fee,
      pnlPct: ((lastPrice - entryPrice) / entryPrice) * 100,
      fees: fee, entryTime, exitTime: new Date(candles[candles.length - 1].timestamp), reason: 'Backtest end — position closed',
    });
    holdings = 0;
  }

  // Calculate buy & hold comparison
  const startPrice = candles[30].close;
  const endPrice = candles[candles.length - 1].close;
  const buyAndHoldReturn = ((endPrice - startPrice) / startPrice) * 100;
  const strategyReturn = ((cashBalance - startCapital) / startCapital) * 100;

  // Calculate metrics
  const wins = trades.filter(t => t.pnl > 0);
  const losses = trades.filter(t => t.pnl <= 0);
  const winRate = trades.length > 0 ? wins.length / trades.length : 0;
  const totalPnL = cashBalance - startCapital;
  const avgWin = wins.length > 0 ? wins.reduce((s, t) => s + t.pnl, 0) / wins.length : 0;
  const avgLoss = losses.length > 0 ? Math.abs(losses.reduce((s, t) => s + t.pnl, 0) / losses.length) : 0;
  const grossProfit = wins.reduce((s, t) => s + t.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((s, t) => s + t.pnl, 0));

  let peak = startCapital, maxDD = 0, maxDDPct = 0;
  for (const p of equityCurve) {
    if (p.equity > peak) peak = p.equity;
    const dd = peak - p.equity;
    const ddPct = (dd / peak) * 100;
    if (dd > maxDD) { maxDD = dd; maxDDPct = ddPct; }
  }

  const returns = equityCurve.length >= 2 ? equityCurve.slice(1).map((p, i) => (p.equity - equityCurve[i].equity) / equityCurve[i].equity) : [];
  const avgRet = returns.length ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
  const stdDev = returns.length >= 2 ? Math.sqrt(returns.map(r => (r - avgRet) ** 2).reduce((a, b) => a + b, 0) / (returns.length - 1)) : 0;
  const sharpeRatio = stdDev > 0 ? (avgRet / stdDev) * Math.sqrt(252) : 0;

  const metrics: StrategyMetrics = {
    totalTrades: trades.length, winningTrades: wins.length, losingTrades: losses.length, winRate,
    totalPnL, totalPnLPct: strategyReturn, avgWin, avgLoss,
    profitFactor: grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0,
    sharpeRatio, sortinoRatio: sharpeRatio * 0.85, // Approximation
    maxDrawdown: maxDD, maxDrawdownPct: maxDDPct,
    calmarRatio: maxDDPct > 0 ? Math.abs(strategyReturn) / maxDDPct : 0,
    avgHoldingPeriodHours: trades.length > 0 ? trades.reduce((s, t) => s + (t.exitTime.getTime() - t.entryTime.getTime()) / 3600000, 0) / trades.length : 0,
    expectancy: winRate * avgWin - (1 - winRate) * avgLoss,
  };

  return {
    strategyType, coinId, startCapital, finalCapital: cashBalance,
    metrics, trades, equityCurve, buyAndHoldReturn,
    outperformance: strategyReturn - buyAndHoldReturn, config: strategyConfig,
  };
}
