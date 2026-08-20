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
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const Transaction = model<ITransaction>('Transaction', transactionSchema);
