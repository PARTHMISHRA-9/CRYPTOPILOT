import mongoose, { Schema, Document } from 'mongoose';

export interface IOHLCVCache extends Document {
  coinId: string;
  timeframe: string;
  candles: Array<{ timestamp: number; open: number; high: number; low: number; close: number; volume: number }>;
  lastUpdated: Date;
  source: string;
}

const ohlcvCacheSchema = new Schema<IOHLCVCache>({
  coinId: { type: String, required: true },
  timeframe: { type: String, enum: ['1m', '5m', '15m', '1h', '4h', '1d', '1w'], required: true },
  candles: [{
    timestamp: { type: Number, required: true },
    open: { type: Number, required: true },
    high: { type: Number, required: true },
    low: { type: Number, required: true },
    close: { type: Number, required: true },
    volume: { type: Number, default: 0 },
  }],
  lastUpdated: { type: Date, default: Date.now },
  source: { type: String, enum: ['coingecko', 'binance'], default: 'coingecko' },
});

ohlcvCacheSchema.index({ coinId: 1, timeframe: 1 }, { unique: true });

export default mongoose.model<IOHLCVCache>('OHLCVCache', ohlcvCacheSchema);
