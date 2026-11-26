import { Response } from 'express';
import { Bot } from '../models/Bot';
import { User } from '../models/User';
import { AuthRequest } from '../types';
import { writeAuditLog } from '../utils/auditLogger';
import { PortfolioState, Position, StrategyConfig, StrategyRegistry, TradeSignal } from '../services/strategyEngine';
import { getOHLCV } from '../services/ohlcvService';
import { sendBotUpdate } from '../services/websocketServer';

// Import strategy registrations (registers strategies on load)
import '../services/backtestEngine';

const AVAILABLE_STRATEGIES = [
  { type: 'dca_advanced', name: 'Advanced DCA', desc: 'RSI-filtered dollar cost averaging — buys more when oversold' },
  { type: 'grid_smart', name: 'Smart Grid', desc: 'Volatility-adaptive grid with ATR-based spacing' },
  { type: 'momentum', name: 'Momentum', desc: 'EMA crossover + ADX trend following with volume confirmation' },
  { type: 'mean_reversion', name: 'Mean Reversion', desc: 'Bollinger Band bounce + Z-score entries' },
  { type: 'scalping', name: 'Scalping', desc: 'VWAP deviation micro-trades on short timeframes' },
  { type: 'arbitrage', name: 'Arbitrage', desc: 'Cross-exchange price difference capture' },
];

const normalizeStrategyType = (type: string) => type === 'dca' ? 'dca_advanced' : type === 'grid' ? 'grid_smart' : type;

/** Run one paper-trading cycle using the persisted bot state. Funds remain isolated
 * from the user's wallet until the bot is stopped. */
async function runBotCycle(bot: any): Promise<{ signal: TradeSignal | null; equity: number }> {
  const strategyType = normalizeStrategyType(bot.config?.strategyType || bot.type);
  if (!StrategyRegistry.has(strategyType)) throw new Error(`Strategy ${strategyType} is unavailable`);

  const candles = await getOHLCV(bot.coinId, '1d', 90);
  if (candles.length < 30) throw new Error('Not enough market history to evaluate this strategy');
  const price = candles[candles.length - 1].close;
  const virtualCash = Number(bot.config?.virtualCash ?? bot.allocatedCapital);
  const quantity = Number(bot.config?.virtualQuantity ?? 0);
  const averageEntryPrice = Number(bot.config?.averageEntryPrice ?? 0);
  const position: Position[] = quantity > 0 ? [{
    coinId: bot.coinId, symbol: bot.symbol, entryPrice: averageEntryPrice, currentPrice: price,
    quantity, side: 'LONG', unrealizedPnL: (price - averageEntryPrice) * quantity,
    unrealizedPnLPct: averageEntryPrice ? ((price - averageEntryPrice) / averageEntryPrice) * 100 : 0,
    entryTime: bot.createdAt,
  }] : [];
  const strategy = StrategyRegistry.create(strategyType, {
    strategyType, coinId: bot.coinId, symbol: bot.symbol, allocatedCapital: bot.allocatedCapital,
    maxPositionSizePct: 20, maxDrawdownPct: 30, stopLossPct: 10, takeProfitPct: 30, feeRate: 0.001,
    ...bot.config,
  } as StrategyConfig);
  const portfolio: PortfolioState = { cashBalance: virtualCash, positions: position, totalValue: virtualCash + quantity * price };
  const signal = strategy.evaluate(candles, portfolio).find(s => s.action !== 'HOLD') || null;

  let nextCash = virtualCash, nextQuantity = quantity, nextEntry = averageEntryPrice;
  if (signal?.action === 'BUY') {
    const cost = Math.min(nextCash, signal.quantity * signal.price * 1.001);
    const bought = cost > 0 ? cost / (signal.price * 1.001) : 0;
    if (bought > 0) { nextEntry = (nextEntry * nextQuantity + signal.price * bought) / (nextQuantity + bought); nextQuantity += bought; nextCash -= cost; }
  } else if (signal?.action === 'SELL' && nextQuantity > 0) {
    const sold = Math.min(nextQuantity, signal.quantity);
    nextQuantity -= sold;
    nextCash += sold * signal.price * 0.999;
    if (nextQuantity === 0) nextEntry = 0;
  }
  const equity = nextCash + nextQuantity * price;
  bot.totalProfit = Number((equity - bot.allocatedCapital).toFixed(2));
  bot.config = { ...bot.config, strategyType, virtualCash: nextCash, virtualQuantity: nextQuantity, averageEntryPrice: nextEntry, lastSignal: signal?.reason || 'No trade: strategy conditions not met', lastExecutedAt: new Date() };
  await bot.save();
  return { signal, equity };
}

export const createBot = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, type, coinId, symbol, allocatedCapital, config } = req.body;

    if (!name || !type || !coinId || !symbol || !allocatedCapital) {
      res.status(400).json({ message: 'Missing required trading bot parameters' });
      return;
    }

    const capital = Number(allocatedCapital);
    if (isNaN(capital) || capital < 10) {
      res.status(400).json({ message: 'Allocated capital must be at least $10 USD' });
      return;
    }

    // Validate strategy type
    const validTypes = ['dca', 'grid', 'momentum', 'scalping', ...AVAILABLE_STRATEGIES.map(s => s.type)];
    if (!validTypes.includes(type)) {
      res.status(400).json({ message: `Invalid bot type. Available: ${AVAILABLE_STRATEGIES.map(s => s.type).join(', ')}` });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) { res.status(404).json({ message: 'User profile not found' }); return; }

    if (user.cashBalance < capital) {
      res.status(400).json({ message: `Insufficient cash. Required: $${capital.toLocaleString()}, Available: $${user.cashBalance.toLocaleString()}` });
      return;
    }

    user.cashBalance -= capital;
    await user.save();

    // Run initial strategy evaluation to get first signal
    let initialSignal = 'Analyzing market conditions...';
    let initialProfit = 0;
    try {
      const strategyType = normalizeStrategyType(type);
      if (StrategyRegistry.has(strategyType)) {
        const strategy = StrategyRegistry.create(strategyType, {
          strategyType, coinId, symbol, allocatedCapital: capital,
          maxPositionSizePct: 20, maxDrawdownPct: 30, stopLossPct: 10,
          takeProfitPct: 30, feeRate: 0.001, ...config,
        });
        const candles = await getOHLCV(coinId, '1d', 90);
        if (candles.length > 30) {
          const signals = strategy.evaluate(candles, { cashBalance: capital, positions: [], totalValue: capital });
          if (signals.length > 0) initialSignal = signals[0].reason;
        }
      }
    } catch (err) {
      // Non-critical: fallback to default signal
    }

    const bot = await Bot.create({
      userId: user._id,
      name,
      type,
      coinId,
      symbol,
      status: 'active',
      allocatedCapital: capital,
      totalProfit: initialProfit,
      config: { ...config, strategyType: normalizeStrategyType(type), lastSignal: initialSignal, virtualCash: capital, virtualQuantity: 0, averageEntryPrice: 0 },
    });

    // Evaluate immediately once so a newly deployed bot is connected to the same
    // execution path used by scheduled/manual cycles.
    try {
      const cycle = await runBotCycle(bot);
      initialSignal = bot.config.lastSignal || cycle.signal?.reason || initialSignal;
    } catch {
      // Deployment should not fail just because a market provider is temporarily unavailable.
    }

    await writeAuditLog(user._id, user.email, 'BOT_CREATE',
      `Deployed ${type.toUpperCase()} bot "${name}" on ${symbol.toUpperCase()} ($${capital.toLocaleString()})`, req.ip);

    // Notify via WebSocket
    sendBotUpdate(user._id.toString(), bot._id.toString(), { status: 'active', signal: initialSignal });

    res.status(201).json({ message: `${type.toUpperCase()} Bot "${name}" deployed!`, cashBalance: user.cashBalance, bot });
  } catch (error: any) {
    console.error('Error creating trading bot:', error);
    res.status(500).json({ message: 'Server error initializing trading bot' });
  }
};

/** POST /api/bots/:botId/execute — execute one strategy cycle (paper trading). */
export const executeBot = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const bot = await Bot.findOne({ _id: req.params.botId, userId: req.userId });
    if (!bot) { res.status(404).json({ message: 'Trading bot not found' }); return; }
    if (bot.status !== 'active') { res.status(400).json({ message: 'Only active bots can be executed' }); return; }
    const { signal, equity } = await runBotCycle(bot);
    sendBotUpdate(req.userId!, bot._id.toString(), { status: bot.status, signal: bot.config.lastSignal, totalProfit: bot.totalProfit, equity, action: signal?.action || 'HOLD' });
    res.json({ message: signal ? `Strategy executed: ${signal.action}` : 'Strategy evaluated: HOLD', bot, signal, equity });
  } catch (error: any) {
    console.error('Error executing trading bot:', error);
    res.status(500).json({ message: error.message || 'Server error executing trading bot' });
  }
};

export const getBots = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const bots = await Bot.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(bots);
  } catch (error: any) {
    res.status(500).json({ message: 'Server error retrieving bots' });
  }
};

export const toggleBotStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { botId } = req.params;
    const { status } = req.body;

    if (!['active', 'paused', 'stopped'].includes(status)) {
      res.status(400).json({ message: 'Invalid bot status' });
      return;
    }

    const bot = await Bot.findOne({ _id: botId, userId: req.userId });
    if (!bot) { res.status(404).json({ message: 'Trading bot not found' }); return; }

    bot.status = status;
    await bot.save();

    const user = await User.findById(req.userId);
    if (status === 'stopped' && user) {
      user.cashBalance += bot.allocatedCapital + bot.totalProfit;
      await user.save();
    }

    sendBotUpdate(req.userId!, botId, { status });

    res.json({ message: `Bot status updated to ${status.toUpperCase()}`, bot, cashBalance: user?.cashBalance });
  } catch (error: any) {
    res.status(500).json({ message: 'Server error updating bot status' });
  }
};

export const deleteBot = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { botId } = req.params;
    const bot = await Bot.findOneAndDelete({ _id: botId, userId: req.userId });
    if (!bot) { res.status(404).json({ message: 'Bot not found' }); return; }
    res.json({ message: 'Bot removed successfully' });
  } catch (error: any) {
    res.status(500).json({ message: 'Server error deleting bot' });
  }
};

/** GET /api/bots/strategies — List available strategies */
export const getAvailableStrategies = async (req: AuthRequest, res: Response): Promise<void> => {
  res.json(AVAILABLE_STRATEGIES);
};
