import { BaseStrategy, Candle, PortfolioState, TradeSignal } from '../strategyEngine';
import { EMA, RSI, ADX, MACD, ATR } from '../technicalAnalysis';

/**
 * Momentum Strategy — Trend Following with EMA Crossovers + ADX Confirmation
 */
export class MomentumStrategy extends BaseStrategy {
  getName() { return 'Momentum'; }
  getDescription() { return 'Trend following using EMA(12/26) crossovers with ADX>25 trend strength confirmation and RSI momentum filter.'; }
  getDefaultConfig() { return { fastEMA: 12, slowEMA: 26, adxThreshold: 25, rsiLow: 40, rsiHigh: 70, stopLossPct: 8, takeProfitPct: 25, feeRate: 0.001 }; }

  evaluate(candles: Candle[], portfolio: PortfolioState): TradeSignal[] {
    if (candles.length < 30) return [];
    const closes = candles.map(c => c.close);
    const currentPrice = closes[closes.length - 1];
    const prevCloses = closes.slice(0, -1);
    const fastPeriod = (this.config.fastEMA as number) || 12;
    const slowPeriod = (this.config.slowEMA as number) || 26;

    const emaFast = EMA(closes, fastPeriod);
    const emaSlow = EMA(closes, slowPeriod);
    const prevEmaFast = EMA(prevCloses, fastPeriod);
    const prevEmaSlow = EMA(prevCloses, slowPeriod);
    const adx = ADX(candles, 14);
    const rsi = RSI(closes, 14);
    const macd = MACD(closes);
    const atr = ATR(candles, 14);

    const isCrossoverUp = prevEmaFast <= prevEmaSlow && emaFast > emaSlow;
    const isCrossoverDown = prevEmaFast >= prevEmaSlow && emaFast < emaSlow;
    const strongTrend = adx.adx > ((this.config.adxThreshold as number) || 25);

    // BUY: Bullish EMA crossover + strong trend + RSI not overbought
    if (isCrossoverUp && strongTrend && rsi < ((this.config.rsiHigh as number) || 70) && macd.histogram > 0) {
      const quantity = this.volatilityAdjustedSize(currentPrice, atr);
      if (quantity * currentPrice <= portfolio.cashBalance) {
        return [{ action: 'BUY', coinId: this.config.coinId, symbol: this.config.symbol, price: currentPrice, quantity, confidence: Math.round(60 + adx.adx), reason: `Bullish EMA crossover (ADX: ${adx.adx.toFixed(1)}, RSI: ${rsi.toFixed(1)}, MACD histogram positive)`, stopLoss: currentPrice - atr * 2, takeProfit: currentPrice + atr * 4, trailingStopPct: 5, timestamp: new Date() }];
      }
    }

    // SELL: Bearish crossover or RSI overbought with weakening momentum
    if (isCrossoverDown || (rsi > 75 && macd.histogram < 0)) {
      const position = portfolio.positions.find(p => p.coinId === this.config.coinId);
      if (position && position.quantity > 0) {
        const reason = isCrossoverDown ? `Bearish EMA crossover (ADX: ${adx.adx.toFixed(1)})` : `Overbought exit (RSI: ${rsi.toFixed(1)}, MACD bearish)`;
        return [{ action: 'SELL', coinId: this.config.coinId, symbol: this.config.symbol, price: currentPrice, quantity: position.quantity, confidence: 75, reason, timestamp: new Date() }];
      }
    }

    return [{ action: 'HOLD', coinId: this.config.coinId, symbol: this.config.symbol, price: currentPrice, quantity: 0, confidence: 50, reason: `Waiting for signal (EMA fast: $${emaFast.toFixed(2)}, slow: $${emaSlow.toFixed(2)}, ADX: ${adx.adx.toFixed(1)})`, timestamp: new Date() }];
  }
}
