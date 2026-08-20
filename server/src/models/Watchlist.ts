import { Schema, model } from 'mongoose';
import { IWatchlist } from '../types';

const watchlistSchema = new Schema<IWatchlist>({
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
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Enforce unique combination of user and coin in the watchlist
watchlistSchema.index({ userId: 1, coinId: 1 }, { unique: true });

export const Watchlist = model<IWatchlist>('Watchlist', watchlistSchema);
