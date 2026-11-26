import { BaseStrategy, Candle, PortfolioState, StrategyConfig, TradeSignal } from '../strategyEngine';
import { ATR, bollingerBands } from '../technicalAnalysis';

/**
 * Smart Grid Trading Strategy — Volatility-Adaptive Grid
 * Dynamic grid spacing based on ATR, auto-expanding on breakouts.
 */
export class SmartGridStrategy extends BaseStrategy {
  getName() { return 'Smart Grid'; }
  getDescription() { return 'Dynamic grid trading with ATR-based spacing, geometric levels, and auto-expanding boundaries.'; }
  getDefaultConfig() { return { gridCount: 10, capitalPerGrid: 100, atrMultiplier: 1.5, geometric: true, stopLossPct: 20, feeRate: 0.001 }; }

  evaluate(candles: Candle[], portfolio: PortfolioState): TradeSignal[] {
    if (candles.length < 20) return [];
    const signals: TradeSignal[] = [];
    const closes = candles.map(c => c.close);
    const currentPrice = closes[closes.length - 1];
    const atr = ATR(candles, 14);
    const bb = bollingerBands(closes, 20, 2);
    const gridCount = (this.config.gridCount as number) || 10;
    const capitalPerGrid = (this.config.capitalPerGrid as number) || 100;
    const atrMult = (this.config.atrMultiplier as number) || 1.5;

    // Dynamic grid boundaries based on Bollinger Bands
    const gridUpper = bb.upper + atr * atrMult;
    const gridLower = bb.lower - atr * atrMult;
    const gridSpacing = (gridUpper - gridLower) / gridCount;

    // Find which grid level we're at
    const gridLevel = Math.floor((currentPrice - gridLower) / gridSpacing);

    // Generate buy signals at lower grid levels, sell at upper
    if (gridLevel <= gridCount * 0.3) {
      const quantity = capitalPerGrid / currentPrice;
      if (capitalPerGrid <= portfolio.cashBalance) {
        signals.push({
          action: 'BUY', coinId: this.config.coinId, symbol: this.config.symbol,
          price: currentPrice, quantity, confidence: Math.round(70 + (gridCount * 0.3 - gridLevel) * 5),
          reason: `Grid level ${gridLevel}/${gridCount} — Lower zone buy (ATR spacing: $${gridSpacing.toFixed(2)})`,
          stopLoss: gridLower - atr, takeProfit: currentPrice + gridSpacing * 2, timestamp: new Date(),
        });
      }
    } else if (gridLevel >= gridCount * 0.7) {
      // Check if we have position to sell
      const position = portfolio.positions.find(p => p.coinId === this.config.coinId);
      if (position && position.quantity > 0) {
        const sellQty = Math.min(position.quantity, capitalPerGrid / currentPrice);
        signals.push({
          action: 'SELL', coinId: this.config.coinId, symbol: this.config.symbol,
          price: currentPrice, quantity: sellQty, confidence: Math.round(70 + (gridLevel - gridCount * 0.7) * 5),
          reason: `Grid level ${gridLevel}/${gridCount} — Upper zone sell (profit zone)`,
          timestamp: new Date(),
        });
      }
    } else {
      signals.push({
        action: 'HOLD', coinId: this.config.coinId, symbol: this.config.symbol,
        price: currentPrice, quantity: 0, confidence: 50,
        reason: `Grid level ${gridLevel}/${gridCount} — Mid-zone, waiting for grid trigger`,
        timestamp: new Date(),
      });
    }

    return signals;
  }
}
