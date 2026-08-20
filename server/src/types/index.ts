import { Document, Types } from 'mongoose';
import { Request } from 'express';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: 'user' | 'admin';
  cashBalance: number;
  coingeckoApiKey?: string;
  createdAt: Date;
  comparePassword(password: string): Promise<boolean>;
}

export interface IPortfolio extends Document {
  userId: Types.ObjectId;
  coinId: string;
  symbol: string;
  name: string;
  quantity: number;
  createdAt: Date;
}

export interface AuthRequest extends Request {
  userId?: string;
}

export interface IWatchlist extends Document {
  userId: Types.ObjectId;
  coinId: string;
  createdAt: Date;
}

export interface IAlert extends Document {
  userId: Types.ObjectId;
  coinId: string;
  symbol: string;
  targetPrice: number;
  condition: 'above' | 'below';
  isTriggered: boolean;
  createdAt: Date;
}
