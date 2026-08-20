import { Schema, model, Types } from 'mongoose';
import { IPortfolio } from '../types';

const portfolioSchema = new Schema<IPortfolio>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
  },
  coinId: {
    type: String,
    required: [true, 'Coin ID is required'],
  },
  symbol: {
    type: String,
    required: [true, 'Symbol is required'],
    uppercase: true,
    trim: true,
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [0, 'Quantity cannot be negative'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Compound unique index so each user has only one record per coinId
portfolioSchema.index({ userId: 1, coinId: 1 }, { unique: true });

export const Portfolio = model<IPortfolio>('Portfolio', portfolioSchema);
