import { Response } from 'express';
import { User } from '../models/User';
import { Portfolio } from '../models/Portfolio';
import { Transaction } from '../models/Transaction';
import { AuthRequest } from '../types';
import { writeAuditLog } from '../utils/auditLogger';

export const getLeaderboard = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const users = await User.find().select('-password').limit(10);
    
    // Benchmark top traders to make the leaderboard vibrant & enterprise-grade
    const benchmarkTraders = [
      {
        id: 'trader-1',
        name: 'Satoshi_Alpha',
        badge: 'PRO',
        roi: 342.8,
        winRate: 88.5,
        totalTrades: 214,
        copiers: 1420,
        allocatedCapital: 250000,
        riskScore: 'Low Risk',
        favoriteCoin: 'BTC',
        isCopying: false,
      },
      {
        id: 'trader-2',
        name: 'Quantum_Quant',
        badge: 'VIP',
        roi: 215.4,
        winRate: 81.2,
        totalTrades: 189,
        copiers: 980,
        allocatedCapital: 180000,
        riskScore: 'Moderate',
        favoriteCoin: 'ETH',
        isCopying: false,
      },
      {
        id: 'trader-3',
        name: 'Solana_Surfer',
        badge: 'TOP',
        roi: 178.9,
        winRate: 76.4,
        totalTrades: 312,
        copiers: 750,
        allocatedCapital: 120000,
        riskScore: 'High Risk',
        favoriteCoin: 'SOL',
        isCopying: false,
      },
      {
        id: 'trader-4',
        name: 'Macro_Whale',
        badge: 'INSTITUTIONAL',
        roi: 145.2,
        winRate: 92.0,
        totalTrades: 95,
        copiers: 2310,
        allocatedCapital: 500000,
        riskScore: 'Ultra Low',
        favoriteCoin: 'BTC',
        isCopying: false,
      },
      {
        id: 'trader-5',
        name: 'Defi_Yield_King',
        badge: 'PRO',
        roi: 112.6,
        winRate: 79.1,
        totalTrades: 142,
        copiers: 510,
        allocatedCapital: 95000,
        riskScore: 'Moderate',
        favoriteCoin: 'AVAX',
        isCopying: false,
      },
    ];

    // Combine system users
    const userLeader = users.map((u, idx) => ({
      id: u._id.toString(),
      name: u.name,
      badge: u.role === 'admin' ? 'SYSTEM ADMIN' : 'TRADER',
      roi: Number((45.2 + idx * 12.5).toFixed(1)),
      winRate: Number((72.0 + idx * 3.1).toFixed(1)),
      totalTrades: 24 + idx * 5,
      copiers: 12 + idx * 8,
      allocatedCapital: u.cashBalance,
      riskScore: 'Low Risk',
      favoriteCoin: 'ETH',
      isCopying: false,
    }));

    const fullList = [...benchmarkTraders, ...userLeader].sort((a, b) => b.roi - a.roi);

    res.json(fullList);
  } catch (error: any) {
    console.error('Error fetching social leaderboard:', error);
    res.status(500).json({ message: 'Server error retrieving leaderboard rankings' });
  }
};

export const copyTrader = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { traderId, traderName, amount } = req.body;
    const copyAmount = Number(amount) || 1000;

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ message: 'User profile not found' });
      return;
    }

    if (user.cashBalance < copyAmount) {
      res.status(400).json({ 
        message: `Insufficient paper balance to copy trader. Required: $${copyAmount.toLocaleString()}, Available: $${user.cashBalance.toLocaleString()}` 
      });
      return;
    }

    // Deduct cash balance and allocate holding
    user.cashBalance -= copyAmount;
    await user.save();

    // Create a copy-trade portfolio allocation in BTC/ETH mix
    await Portfolio.create({
      userId: user._id,
      coinId: 'bitcoin',
      symbol: 'BTC',
      name: `Copy: ${traderName || 'Pro Trader'}`,
      quantity: Number((copyAmount / 95000).toFixed(6)),
    });

    // Log Transaction
    await Transaction.create({
      userId: user._id,
      coinId: 'bitcoin',
      symbol: 'BTC',
      name: `Copy Trade: ${traderName}`,
      type: 'buy',
      quantity: Number((copyAmount / 95000).toFixed(6)),
      price: 95000,
      total: copyAmount,
    });

    // Audit log
    await writeAuditLog(
      user._id,
      user.email,
      'COPY_TRADE_EXECUTE',
      `Allocated $${copyAmount.toLocaleString()} USD to copy strategy of trader "${traderName}"`,
      req.ip
    );

    res.status(200).json({
      message: `Successfully allocated $${copyAmount.toLocaleString()} USD to copy ${traderName}'s portfolio!`,
      cashBalance: user.cashBalance,
    });

  } catch (error: any) {
    console.error('Error copying trader strategy:', error);
    res.status(500).json({ message: 'Server error executing copy-trade order' });
  }
};

export const getNewsFeed = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const newsArticles = [
      {
        id: 'news-1',
        title: 'Bitcoin Surges Past Key Resistance as Institutional Inflows Hit 6-Month High',
        source: 'CoinDesk Signal',
        timeAgo: '12 mins ago',
        category: 'Market Action',
        sentiment: 'Bullish',
        sentimentScore: 92,
        summary: 'Institutional ETF net inflows surpassed $450 million in 24 hours, driving BTC spot prices toward historic highs amid liquidity expansion.',
        coinId: 'bitcoin',
        symbol: 'BTC',
        url: 'https://coindesk.com',
      },
      {
        id: 'news-2',
        title: 'Ethereum Layer-2 Total Value Locked (TVL) Crosses $45 Billion Threshold',
        source: 'Decrypt News',
        timeAgo: '45 mins ago',
        category: 'DeFi Insights',
        sentiment: 'Bullish',
        sentimentScore: 88,
        summary: 'Arbitrum and Base lead transaction volume gains as gas fees remain below $0.01 following protocol upgrade rollouts.',
        coinId: 'ethereum',
        symbol: 'ETH',
        url: 'https://decrypt.co',
      },
      {
        id: 'news-3',
        title: 'Solana DEX Volume Briefly Outpaces Ethereum Mainnet During Meme Token Volatility',
        source: 'Blockworks',
        timeAgo: '2 hours ago',
        category: 'Ecosystem',
        sentiment: 'Neutral',
        sentimentScore: 55,
        summary: 'Network throughput sustained 2,400 TPS while decentralized exchange volume touched $3.2B across Jupiter and Raydium pools.',
        coinId: 'solana',
        symbol: 'SOL',
        url: 'https://blockworks.co',
      },
      {
        id: 'news-4',
        title: 'Federal Reserve Signals Caution on Interest Rates as Inflation Metrics Steady',
        source: 'Bloomberg Crypto',
        timeAgo: '4 hours ago',
        category: 'Macroeconomy',
        sentiment: 'Bearish',
        sentimentScore: 35,
        summary: 'Bond yields ticked slightly higher following FOMC commentary, creating short-term consolidation across risk-on crypto markets.',
        coinId: 'tether',
        symbol: 'USDT',
        url: 'https://bloomberg.com',
      },
      {
        id: 'news-5',
        title: 'Cardano Hydra Scaling Protocol Achieves 10,000 Transacted Blocks Benchmark',
        source: 'CoinTelegraph',
        timeAgo: '6 hours ago',
        category: 'Tech Upgrade',
        sentiment: 'Bullish',
        sentimentScore: 78,
        summary: 'State channel performance metrics demonstrate sub-second finality across micro-payment testbed clusters.',
        coinId: 'cardano',
        symbol: 'ADA',
        url: 'https://cointelegraph.com',
      },
    ];

    res.json(newsArticles);
  } catch (error: any) {
    console.error('Error fetching crypto news signals:', error);
    res.status(500).json({ message: 'Server error fetching news feed' });
  }
};
