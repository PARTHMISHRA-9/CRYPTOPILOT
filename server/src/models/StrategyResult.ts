import mongoose, { Schema, Document } from 'mongoose';

export interface IStrategyResult extends Document {
  userId: mongoose.Types.ObjectId;
  botId: mongoose.Types.ObjectId;
  strategyType: string;
  coinId: string;
  symbol: string;
  status: 'running' | 'completed' | 'failed';
  config: Record<string, unknown>;
  trades: Array<{
    side: 'BUY' | 'SELL';
    entryPrice: number;
    exitPrice: number;
    quantity: number;
    pnl: number;
    pnlPct: number;
    fees: number;
    entryTime: Date;
    exitTime: Date;
    reason: string;
  }>;
  metrics: {
    totalTrades: number;
    winningTrades: number;
    losingTrades: number;
    winRate: number;
    totalPnL: number;
    totalPnLPct: number;
    profitFactor: number;
    sharpeRatio: number;
    sortinoRatio: number;
    maxDrawdown: number;
    maxDrawdownPct: number;
    avgHoldingPeriodHours: number;
    expectancy: number;
  };
  equityCurve: Array<{ timestamp: number; equity: number }>;
  startedAt: Date;
  lastExecutedAt: Date;
  createdAt: Date;
}

const strategyResultSchema = new Schema<IStrategyResult>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  botId: { type: Schema.Types.ObjectId, ref: 'Bot', index: true },
  strategyType: { type: String, required: true },
  coinId: { type: String, required: true },
  symbol: { type: String, required: true },
  status: { type: String, enum: ['running', 'completed', 'failed'], default: 'running' },
  config: { type: Schema.Types.Mixed, default: {} },
  trades: [{
    side: { type: String, enum: ['BUY', 'SELL'] },
    entryPrice: Number, exitPrice: Number, quantity: Number,
    pnl: Number, pnlPct: Number, fees: Number,
    entryTime: Date, exitTime: Date, reason: String,
  }],
  metrics: {
    totalTrades: { type: Number, default: 0 },
    winningTrades: { type: Number, default: 0 },
    losingTrades: { type: Number, default: 0 },
    winRate: { type: Number, default: 0 },
    totalPnL: { type: Number, default: 0 },
    totalPnLPct: { type: Number, default: 0 },
    profitFactor: { type: Number, default: 0 },
    sharpeRatio: { type: Number, default: 0 },
    sortinoRatio: { type: Number, default: 0 },
    maxDrawdown: { type: Number, default: 0 },
    maxDrawdownPct: { type: Number, default: 0 },
    avgHoldingPeriodHours: { type: Number, default: 0 },
    expectancy: { type: Number, default: 0 },
  },
  equityCurve: [{ timestamp: Number, equity: Number }],
  startedAt: { type: Date, default: Date.now },
  lastExecutedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
});

strategyResultSchema.index({ userId: 1, strategyType: 1 });

export default mongoose.model<IStrategyResult>('StrategyResult', strategyResultSchema);
