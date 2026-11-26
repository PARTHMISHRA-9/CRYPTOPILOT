import { BaseStrategy, Candle, PortfolioState, TradeSignal } from '../strategyEngine';
import { RSI, bollingerBands, SMA, CCI } from '../technicalAnalysis';

/**
 * Mean Reversion Strategy — Bollinger Band Bounce + Z-Score
 */
export class MeanReversionStrategy extends BaseStrategy {
  getName() { return 'Mean Reversion'; }
  getDescription() { return 'Trades price reversion to mean using Bollinger Bands, Z-score entries, and CCI confirmation.'; }
  getDefaultConfig() { return { bbPeriod: 20, bbStdDev: 2, zScoreEntry: -2, zScoreExit: 0, stopLossPct: 10, feeRate: 0.001 }; }

  evaluate(candles: Candle[], portfolio: PortfolioState): TradeSignal[] {
    if (candles.length < 25) return [];
    const closes = candles.map(c => c.close);
    const currentPrice = closes[closes.length - 1];
    const bb = bollingerBands(closes, 20, 2);
    const rsi = RSI(closes, 14);
    const cci = CCI(candles, 20);

    // Z-score: (price - mean) / stdDev
    const slice = closes.slice(-20);
    const m = slice.reduce((a, b) => a + b, 0) / slice.length;
    const sd = Math.sqrt(slice.map(v => (v - m) ** 2).reduce((a, b) => a + b, 0) / (slice.length - 1));
    const zScore = sd > 0 ? (currentPrice - m) / sd : 0;

    // BUY: Price below lower Bollinger Band, oversold RSI, extreme negative Z-score
    if (zScore <= -1.5 && bb.percentB < 15 && rsi < 35 && cci < -100) {
      const riskAmount = portfolio.cashBalance * 0.03;
      const stopLoss = bb.lower * 0.97;
      const quantity = riskAmount / (currentPrice - stopLoss);
      if (quantity * currentPrice <= portfolio.cashBalance) {
        return [{ action: 'BUY', coinId: this.config.coinId, symbol: this.config.symbol, price: currentPrice, quantity, confidence: Math.round(65 + Math.min(20, Math.abs(zScore) * 8)), reason: `Mean reversion buy — Z-score: ${zScore.toFixed(2)}, %B: ${bb.percentB.toFixed(1)}, RSI: ${rsi.toFixed(1)}, CCI: ${cci.toFixed(0)}`, stopLoss, takeProfit: bb.middle, timestamp: new Date() }];
      }
    }

    // SELL: Price above upper band, overbought, positive Z-score
    if (zScore >= 1.5 && bb.percentB > 85 && rsi > 65) {
      const position = portfolio.positions.find(p => p.coinId === this.config.coinId);
      if (position && position.quantity > 0) {
        return [{ action: 'SELL', coinId: this.config.coinId, symbol: this.config.symbol, price: currentPrice, quantity: position.quantity, confidence: 75, reason: `Mean reversion sell — Z-score: ${zScore.toFixed(2)}, %B: ${bb.percentB.toFixed(1)}, RSI: ${rsi.toFixed(1)}`, timestamp: new Date() }];
      }
    }

    return [{ action: 'HOLD', coinId: this.config.coinId, symbol: this.config.symbol, price: currentPrice, quantity: 0, confidence: 50, reason: `Z-score: ${zScore.toFixed(2)}, %B: ${bb.percentB.toFixed(1)} — within normal range`, timestamp: new Date() }];
  }
}
