import { Schema, model, Document, Types } from 'mongoose';

export interface ITransaction extends Document {
  userId: Types.ObjectId;
  coinId: string;
  symbol: string;
  name: string;
  type: 'buy' | 'sell' | 'deposit' | 'withdraw';
  quantity: number;
  price: number;
  total: number;
  bankCode?: string;
  bankName?: string;
  method?: 'upi' | 'netbanking' | 'imps' | 'neft' | 'rtgs' | 'stripe';
  status?: 'pending' | 'completed' | 'failed';
  referenceId?: string;
  accountLast4?: string;
  ifsc?: string;
  upiId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  stripePaymentIntentId?: string;
  payoutId?: string;
  amountInr?: number;
  createdAt: Date;
}

const transactionSchema = new Schema<ITransaction>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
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
  name: {
    type: String,
    required: true,
    trim: true,
  },
  type: {
    type: String,
    enum: ['buy', 'sell', 'deposit', 'withdraw'],
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: [0.000001, 'Quantity must be positive'],
  },
  price: {
    type: Number,
    required: true,
    min: [0, 'Price cannot be negative'],
  },
  total: {
    type: Number,
    required: true,
    min: [0, 'Total cost cannot be negative'],
  },
  bankCode: { type: String, trim: true },
  bankName: { type: String, trim: true },
  method: {
    type: String,
    enum: ['upi', 'netbanking', 'imps', 'neft', 'rtgs', 'stripe'],
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed'],
    default: 'completed',
  },
  referenceId: { type: String, trim: true },
  accountLast4: { type: String, trim: true },
  ifsc: { type: String, uppercase: true, trim: true },
  upiId: { type: String, lowercase: true, trim: true },
  razorpayOrderId: { type: String, trim: true, index: true },
  razorpayPaymentId: { type: String, trim: true },
  stripePaymentIntentId: { type: String, trim: true, index: true },
  payoutId: { type: String, trim: true },
  amountInr: { type: Number, min: 0 },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const Transaction = model<ITransaction>('Transaction', transactionSchema);
