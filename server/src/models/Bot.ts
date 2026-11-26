import { Schema, model, Document, Types } from 'mongoose';

export interface IBot extends Document {
  userId: Types.ObjectId;
  name: string;
  type: string;
  coinId: string;
  symbol: string;
  status: 'active' | 'paused' | 'stopped';
  allocatedCapital: number;
  totalProfit: number;
  config: {
    strategyType?: string;
    lastSignal?: string;
    lastExecutedAt?: Date;
    virtualCash?: number;
    virtualQuantity?: number;
    averageEntryPrice?: number;
    intervalDays?: number;
    buyAmount?: number;
    lowerPrice?: number;
    upperPrice?: number;
    gridsCount?: number;
  };
  createdAt: Date;
}

const botSchema = new Schema<IBot>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  type: {
    type: String,
    enum: ['dca', 'grid', 'dca_advanced', 'grid_smart', 'momentum', 'mean_reversion', 'scalping', 'arbitrage'],
    required: true,
  },
  coinId: {
    type: String,
    required: true,
    trim: true,
  },
  symbol: {
    type: String,
    required: true,
    uppercase: true,
    trim: true,
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'stopped'],
    default: 'active',
  },
  allocatedCapital: {
    type: Number,
    required: true,
    min: [10, 'Allocated capital must be at least $10'],
  },
  totalProfit: {
    type: Number,
    default: 0,
  },
  config: {
    strategyType: { type: String },
    lastSignal: { type: String },
    lastExecutedAt: { type: Date },
    virtualCash: { type: Number },
    virtualQuantity: { type: Number },
    averageEntryPrice: { type: Number },
    intervalDays: { type: Number, default: 1 },
    buyAmount: { type: Number, default: 50 },
    lowerPrice: { type: Number },
    upperPrice: { type: Number },
    gridsCount: { type: Number, default: 5 },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const Bot = model<IBot>('Bot', botSchema);
