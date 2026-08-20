import { Schema, model } from 'mongoose';
import { IAlert } from '../types';

const alertSchema = new Schema<IAlert>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
  },
  coinId: {
    type: String,
    required: [true, 'Coin ID is required'],
    trim: true,
  },
  symbol: {
    type: String,
    required: [true, 'Symbol is required'],
    uppercase: true,
    trim: true,
  },
  targetPrice: {
    type: Number,
    required: [true, 'Target price is required'],
    min: [0, 'Target price cannot be negative'],
  },
  condition: {
    type: String,
    enum: {
      values: ['above', 'below'],
      message: '{VALUE} is not a valid condition (must be above or below)',
    },
    required: [true, 'Condition (above or below) is required'],
  },
  isTriggered: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const Alert = model<IAlert>('Alert', alertSchema);
