import { BaseStrategy, Candle, PortfolioState, StrategyConfig, TradeSignal } from '../strategyEngine';
import { RSI, SMA, EMA, ATR } from '../technicalAnalysis';

/**
 * Advanced DCA Strategy — RSI-Filtered Dollar Cost Averaging
 * Buys more aggressively when RSI indicates oversold conditions,
 * reduces buy amounts when overbought, and uses trend filters.
 */
export class AdvancedDCAStrategy extends BaseStrategy {
  getName() { return 'Advanced DCA'; }
  getDescription() { return 'RSI-filtered DCA that buys more when oversold (RSI<30), reduces when overbought (RSI>70), with 200-SMA trend filter.'; }
  getDefaultConfig() { return { intervalDays: 7, buyAmountBase: 100, rsiPeriod: 14, trendFilterPeriod: 200, stopLossPct: 15, takeProfitPct: 50, feeRate: 0.001 }; }

  evaluate(candles: Candle[], portfolio: PortfolioState): TradeSignal[] {
    if (candles.length < 30) return [];
    const signals: TradeSignal[] = [];
    const closes = candles.map(c => c.close);
    const currentPrice = closes[closes.length - 1];
    const rsi = RSI(closes, (this.config.rsiPeriod as number) || 14);
    const sma200 = closes.length >= 200 ? SMA(closes, 200) : SMA(closes, closes.length);
    const atr = ATR(candles, 14);

    // Trend filter: only buy in uptrend (above 200 SMA)
    const inUptrend = currentPrice > sma200;
    if (!inUptrend && rsi > 40) return [{ action: 'HOLD', coinId: this.config.coinId, symbol: this.config.symbol, price: currentPrice, quantity: 0, confidence: 60, reason: 'Downtrend detected (below SMA200) and RSI not oversold — waiting', timestamp: new Date() }];

    // RSI-based buy amount scaling
    const baseAmount = (this.config.buyAmountBase as number) || 100;
    let buyMultiplier = 1.0;
    let reason = '';

    if (rsi <= 20) { buyMultiplier = 3.0; reason = `Extreme oversold (RSI ${rsi.toFixed(1)}) — 3x DCA buy`; }
    else if (rsi <= 30) { buyMultiplier = 2.0; reason = `Oversold (RSI ${rsi.toFixed(1)}) — 2x DCA buy`; }
    else if (rsi <= 40) { buyMultiplier = 1.5; reason = `Approaching oversold (RSI ${rsi.toFixed(1)}) — 1.5x DCA buy`; }
    else if (rsi >= 70) { buyMultiplier = 0.25; reason = `Overbought (RSI ${rsi.toFixed(1)}) — reduced 0.25x DCA buy`; }
    else if (rsi >= 60) { buyMultiplier = 0.5; reason = `Elevated RSI (${rsi.toFixed(1)}) — 0.5x DCA buy`; }
    else { buyMultiplier = 1.0; reason = `Normal conditions (RSI ${rsi.toFixed(1)}) — standard DCA buy`; }

    const buyAmount = baseAmount * buyMultiplier;
    if (buyAmount > portfolio.cashBalance) return [{ action: 'HOLD', coinId: this.config.coinId, symbol: this.config.symbol, price: currentPrice, quantity: 0, confidence: 50, reason: 'Insufficient cash for DCA buy', timestamp: new Date() }];

    const quantity = buyAmount / currentPrice;
    const stopLoss = currentPrice * (1 - (this.config.stopLossPct as number || 15) / 100);
    const takeProfit = currentPrice * (1 + (this.config.takeProfitPct as number || 50) / 100);

    signals.push({
      action: 'BUY', coinId: this.config.coinId, symbol: this.config.symbol,
      price: currentPrice, quantity, confidence: Math.round(50 + buyMultiplier * 15),
      reason, stopLoss, takeProfit, timestamp: new Date(),
    });

    return signals;
  }
}
