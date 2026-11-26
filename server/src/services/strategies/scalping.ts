import { BaseStrategy, Candle, PortfolioState, TradeSignal } from '../strategyEngine';
import { VWAP, RSI, EMA, bollingerBands } from '../technicalAnalysis';

/**
 * Scalping Strategy — VWAP Deviation + Micro-Momentum
 */
export class ScalpingStrategy extends BaseStrategy {
  getName() { return 'Scalping'; }
  getDescription() { return 'High-frequency micro-trades using VWAP deviations, EMA momentum on 1-5m timeframes with ultra-tight risk.'; }
  getDefaultConfig() { return { vwapDeviation: 0.3, positionSizePct: 5, maxPositionSizePct: 10, stopLossPct: 0.5, takeProfitPct: 1.0, feeRate: 0.001 }; }

  evaluate(candles: Candle[], portfolio: PortfolioState): TradeSignal[] {
    if (candles.length < 20) return [];
    const closes = candles.map(c => c.close);
    const currentPrice = closes[closes.length - 1];
    const vwap = VWAP(candles.slice(-20));
    const rsi = RSI(closes, 7); // Short period for scalping
    const ema5 = EMA(closes, 5);
    const ema13 = EMA(closes, 13);
    const bb = bollingerBands(closes, 10, 1.5);
    const vwapDev = vwap > 0 ? ((currentPrice - vwap) / vwap) * 100 : 0;

    // BUY: Price below VWAP by deviation threshold, short RSI oversold, EMA bullish micro-momentum
    if (vwapDev < -(this.config.vwapDeviation as number || 0.3) && rsi < 35 && ema5 > ema13 && bb.percentB < 20) {
      const posSize = portfolio.cashBalance * ((this.config.positionSizePct as number || 5) / 100);
      const quantity = posSize / currentPrice;
      const stopLoss = currentPrice * (1 - (this.config.stopLossPct as number || 0.5) / 100);
      const takeProfit = currentPrice * (1 + (this.config.takeProfitPct as number || 1.0) / 100);
      return [{ action: 'BUY', coinId: this.config.coinId, symbol: this.config.symbol, price: currentPrice, quantity, confidence: 70, reason: `Scalp buy — VWAP dev: ${vwapDev.toFixed(2)}%, RSI(7): ${rsi.toFixed(1)}, micro-EMA bullish`, stopLoss, takeProfit, timestamp: new Date() }];
    }

    // SELL: Price above VWAP or quick profit target
    if (vwapDev > (this.config.vwapDeviation as number || 0.3) || rsi > 70) {
      const position = portfolio.positions.find(p => p.coinId === this.config.coinId);
      if (position && position.quantity > 0) {
        return [{ action: 'SELL', coinId: this.config.coinId, symbol: this.config.symbol, price: currentPrice, quantity: position.quantity, confidence: 70, reason: `Scalp exit — VWAP dev: ${vwapDev.toFixed(2)}%, RSI(7): ${rsi.toFixed(1)}`, timestamp: new Date() }];
      }
    }

    return [{ action: 'HOLD', coinId: this.config.coinId, symbol: this.config.symbol, price: currentPrice, quantity: 0, confidence: 50, reason: `VWAP dev: ${vwapDev.toFixed(2)}% — waiting for entry`, timestamp: new Date() }];
  }
}
