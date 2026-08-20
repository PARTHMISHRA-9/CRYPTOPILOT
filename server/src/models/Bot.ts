import { Schema, model, Document, Types } from 'mongoose';

export interface IBot extends Document {
  userId: Types.ObjectId;
  name: string;
  type: 'dca' | 'grid';
  coinId: string;
  symbol: string;
  status: 'active' | 'paused' | 'stopped';
  allocatedCapital: number;
  totalProfit: number;
  config: {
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
    enum: ['dca', 'grid'],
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
