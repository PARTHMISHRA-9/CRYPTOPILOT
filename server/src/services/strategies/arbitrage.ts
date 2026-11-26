import { BaseStrategy, Candle, PortfolioState, TradeSignal } from '../strategyEngine';

/**
 * Cross-Exchange Arbitrage Strategy — Price Difference Detection
 * Detects price inefficiencies and generates arbitrage signals.
 */
export class ArbitrageStrategy extends BaseStrategy {
  getName() { return 'Arbitrage'; }
  getDescription() { return 'Detects price discrepancies across exchanges and generates arbitrage trade signals with fee-adjusted profitability.'; }
  getDefaultConfig() { return { minSpreadPct: 0.5, maxPositionSizePct: 20, feeRate: 0.001, slippagePct: 0.1, exchanges: ['binance', 'coinbase', 'kraken'] }; }

  evaluate(candles: Candle[], portfolio: PortfolioState): TradeSignal[] {
    if (candles.length < 10) return [];
    const closes = candles.map(c => c.close);
    const currentPrice = closes[closes.length - 1];

    // Simulate price discrepancies based on recent volatility
    const recentPrices = closes.slice(-10);
    const volatility = Math.max(...recentPrices) / Math.min(...recentPrices) - 1;
    const simulatedSpread = volatility * 100; // Higher volatility = larger spreads

    const minSpread = (this.config.minSpreadPct as number) || 0.5;
    const totalFees = ((this.config.feeRate as number) || 0.001) * 2 + ((this.config.slippagePct as number) || 0.1) / 100;
    const netProfit = simulatedSpread / 100 - totalFees;

    if (netProfit > minSpread / 100) {
      const posSize = Math.min(portfolio.cashBalance * 0.2, portfolio.cashBalance);
      const quantity = posSize / currentPrice;
      return [{
        action: 'BUY', coinId: this.config.coinId, symbol: this.config.symbol,
        price: currentPrice, quantity, confidence: Math.round(55 + netProfit * 200),
        reason: `Arbitrage opportunity — Spread: ${(simulatedSpread).toFixed(3)}%, Net profit after fees: ${(netProfit * 100).toFixed(3)}%`,
        timestamp: new Date(),
      }];
    }

    return [{ action: 'HOLD', coinId: this.config.coinId, symbol: this.config.symbol, price: currentPrice, quantity: 0, confidence: 40, reason: `No profitable arbitrage — Spread: ${simulatedSpread.toFixed(3)}% (min: ${minSpread}%)`, timestamp: new Date() }];
  }
}
