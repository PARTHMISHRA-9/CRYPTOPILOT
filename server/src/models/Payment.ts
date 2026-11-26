import mongoose, { Schema, Document } from 'mongoose';

export interface IPayment extends Document {
  userId: mongoose.Types.ObjectId;
  amount: number;
  currency: string;
  method: 'stripe' | 'crypto' | 'upi' | 'razorpay';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  description: string;
  stripePaymentIntentId?: string;
  stripeInvoiceId?: string;
  cryptoTxHash?: string;
  cryptoAddress?: string;
  cryptoNetwork?: 'ethereum' | 'bitcoin' | 'bsc';
  cryptoAmount?: number;
  cryptoCurrency?: string;
  metadata?: Map<string, string>;
  createdAt: Date;
}

const paymentSchema = new Schema<IPayment>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'usd' },
  method: { type: String, enum: ['stripe', 'crypto', 'upi', 'razorpay'], required: true },
  status: { type: String, enum: ['pending', 'completed', 'failed', 'refunded'], default: 'pending' },
  description: { type: String, default: '' },
  stripePaymentIntentId: { type: String, sparse: true, unique: true },
  stripeInvoiceId: String,
  cryptoTxHash: String,
  cryptoAddress: String,
  cryptoNetwork: { type: String, enum: ['ethereum', 'bitcoin', 'bsc'] },
  cryptoAmount: Number,
  cryptoCurrency: String,
  metadata: { type: Map, of: String },
  createdAt: { type: Date, default: Date.now },
});

paymentSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model<IPayment>('Payment', paymentSchema);
