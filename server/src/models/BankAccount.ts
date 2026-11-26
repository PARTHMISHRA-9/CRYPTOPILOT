import { Schema, model, Document, Types } from 'mongoose';

export interface IBankAccount extends Document {
  userId: Types.ObjectId;
  bankCode: string;
  bankName: string;
  accountHolderName: string;
  accountLast4: string;
  ifsc: string;
  upiId?: string;
  createdAt: Date;
}

const bankAccountSchema = new Schema<IBankAccount>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  bankCode: { type: String, required: true, uppercase: true, trim: true },
  bankName: { type: String, required: true, trim: true },
  accountHolderName: { type: String, required: true, trim: true },
  accountLast4: { type: String, required: true, trim: true },
  ifsc: { type: String, default: '', uppercase: true, trim: true },
  upiId: { type: String, lowercase: true, trim: true },
  createdAt: { type: Date, default: Date.now },
});

bankAccountSchema.index({ userId: 1, ifsc: 1, accountLast4: 1 }, { unique: true });

export const BankAccount = model<IBankAccount>('BankAccount', bankAccountSchema);
