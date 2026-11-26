export interface IUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  cashBalance: number;
  coingeckoApiKey?: string;
}

export interface ICoin {
  id: string;
  name: string;
  symbol: string;
  image: string;
  current_price: number;
  price_change_percentage_24h: number;
  market_cap: number;
}

export interface IHolding {
  _id: string;
  userId: string;
  coinId: string;
  symbol: string;
  name: string;
  quantity: number;
}

export interface IWatchlistItem {
  _id: string;
  userId: string;
  coinId: string;
  createdAt: string;
}

export interface IAlert {
  _id: string;
  userId: string;
  coinId: string;
  symbol: string;
  targetPrice: number;
  condition: 'above' | 'below';
  isTriggered: boolean;
  createdAt: string;
}

export interface ITransaction {
  _id: string;
  userId: string;
  coinId: string;
  symbol: string;
  name: string;
  type: 'buy' | 'sell' | 'deposit' | 'withdraw';
  quantity: number;
  price: number;
  total: number;
  bankCode?: string;
  bankName?: string;
  method?: 'upi' | 'netbanking' | 'imps' | 'neft' | 'rtgs';
  status?: 'pending' | 'completed' | 'failed';
  referenceId?: string;
  accountLast4?: string;
  ifsc?: string;
  upiId?: string;
  amountInr?: number;
  createdAt: string;
}

export interface IAuditLog {
  _id: string;
  userId: string;
  userEmail: string;
  action: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

export interface ITraderLeader {
  id: string;
  name: string;
  badge: string;
  roi: number;
  winRate: number;
  totalTrades: number;
  copiers: number;
  allocatedCapital: number;
  riskScore: string;
  favoriteCoin: string;
  isCopying?: boolean;
}

export interface INewsArticle {
  id: string;
  title: string;
  source: string;
  timeAgo: string;
  category: string;
  sentiment: 'Bullish' | 'Bearish' | 'Neutral';
  sentimentScore: number;
  summary: string;
  coinId: string;
  symbol: string;
  url: string;
}

export interface IBot {
  _id: string;
  userId: string;
  name: string;
  type: string;
  coinId: string;
  symbol: string;
  status: 'active' | 'paused' | 'stopped';
  allocatedCapital: number;
  totalProfit: number;
  config: {
    strategyType?: string;
    lastSignal?: string;
    lastExecutedAt?: Date;
    intervalDays?: number;
    buyAmount?: number;
    lowerPrice?: number;
    upperPrice?: number;
    gridsCount?: number;
  };
  createdAt: Date;
}

export interface ISessionDevice {
  id: string;
  device: string;
  ipAddress: string;
  location: string;
  lastActive: string;
  isCurrent: boolean;
}

export interface IAuthContext {
  user: IUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}
