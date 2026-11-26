import { Schema, model } from 'mongoose';

// Stores the last successful market fetch so the API still has real data
// after a restart (Render free tier sleeps) or when providers rate-limit us.
const marketSnapshotSchema = new Schema({
  key: { type: String, unique: true, default: 'latest' },
  source: { type: String, required: true },
  data: { type: Schema.Types.Mixed, required: true },
  updatedAt: { type: Date, default: Date.now },
});

export const MarketSnapshot = model('MarketSnapshot', marketSnapshotSchema);
