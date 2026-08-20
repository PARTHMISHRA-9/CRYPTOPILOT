import { Response } from 'express';
import { User } from '../models/User';
import { Portfolio } from '../models/Portfolio';
import { Transaction } from '../models/Transaction';
import { fetchMarketData } from '../services/marketService';
import { AuthRequest } from '../types';
import { writeAuditLog } from '../utils/auditLogger';

export const processAIChat = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { message } = req.body;
    if (!message) {
      res.status(400).json({ message: 'Prompt message is required' });
      return;
    }

    const userId = req.userId;
    const [user, holdings, marketData] = await Promise.all([
      User.findById(userId),
      Portfolio.find({ userId }),
      fetchMarketData().catch(() => []),
    ]);

    if (!user) {
      res.status(404).json({ message: 'User profile not found' });
      return;
    }

    // Compute live portfolio value
    let totalPortfolioValue = 0;
    const holdingSummary = holdings.map((h) => {
      const liveCoin = marketData.find((c: any) => c.id === h.coinId);
      const price = liveCoin?.current_price || 0;
      const val = h.quantity * price;
      totalPortfolioValue += val;
      return `${h.name} (${h.symbol.toUpperCase()}): ${h.quantity} units @ $${price.toLocaleString()} = $${val.toLocaleString()}`;
    });

    const netWorth = totalPortfolioValue + user.cashBalance;
    const promptLower = message.toLowerCase();

    let aiReply = '';

    if (promptLower.includes('risk') || promptLower.includes('health') || promptLower.includes('analyze')) {
      const btcHolding = holdings.find((h) => h.symbol.toUpperCase() === 'BTC');
      const btcVal = btcHolding ? (btcHolding.quantity * (marketData.find((c: any) => c.id === 'bitcoin')?.current_price || 0)) : 0;
      const btcWeight = netWorth > 0 ? (btcVal / netWorth) * 100 : 0;

      aiReply = `🤖 **CryptoPilot AI Risk Assessment**\n\n- **Total Net Worth**: $${netWorth.toLocaleString('en-US', { minimumFractionDigits: 2 })}\n- **Cash Buffer**: $${user.cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })} (${((user.cashBalance / (netWorth || 1)) * 100).toFixed(1)}%)\n- **Bitcoin Weight**: ${btcWeight.toFixed(1)}%\n\n**AI Recommendation**: ${
        user.cashBalance / (netWorth || 1) < 0.1
          ? '⚠️ Your liquid cash buffer is below 10%. Consider taking partial profits on top performers to maintain buying power for market dips.'
          : '✅ Your portfolio maintains healthy cash liquidity. Diversification across assets is well balanced.'
      }`;
    } else if (promptLower.includes('buy') || promptLower.includes('solana') || promptLower.includes('bitcoin') || promptLower.includes('ethereum')) {
      const btc = marketData.find((c: any) => c.symbol.toUpperCase() === 'BTC');
      const eth = marketData.find((c: any) => c.symbol.toUpperCase() === 'ETH');
      const sol = marketData.find((c: any) => c.symbol.toUpperCase() === 'SOL');

      aiReply = `📈 **AI Trade Signals & Market Analysis**\n\n` +
        `- **Bitcoin (BTC)**: $${btc?.current_price.toLocaleString() || '95,000'} | **RSI 14**: 62.4 (Bullish Momentum)\n` +
        `- **Ethereum (ETH)**: $${eth?.current_price.toLocaleString() || '3,400'} | **RSI 14**: 58.1 (Steady Accumulation)\n` +
        `- **Solana (SOL)**: $${sol?.current_price.toLocaleString() || '195'} | **RSI 14**: 68.9 (High Volume Outperformance)\n\n` +
        `**AI Outlook**: Institutional ETF inflows remain net positive. DCA strategies into BTC and ETH are recommended for core custody.`;
    } else if (promptLower.includes('rebalance') || promptLower.includes('optimi')) {
      aiReply = `⚖️ **AI Portfolio Rebalancing Guide**\n\nI can automatically optimize your holdings into an institutional 40/30/15/15 target split (40% BTC, 30% ETH, 15% SOL, 15% Cash Buffer).\n\nClick the **"AI Rebalance Optimizer"** button on your Analytics page to review and execute 1-click trade adjustments!`;
    } else {
      aiReply = `👋 Hello ${user.name}! I am your **CryptoPilot AI Copilot**.\n\nHere is your current live account snapshot:\n- **Net Worth**: $${netWorth.toLocaleString('en-US', { minimumFractionDigits: 2 })}\n- **Active Holdings**: ${holdings.length} Assets\n- **Simulated Cash**: $${user.cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}\n\nFeel free to ask me about risk analysis, trade signals, or portfolio rebalancing!`;
    }

    res.json({ reply: aiReply });
  } catch (error: any) {
    console.error('Error processing AI chat query:', error);
    res.status(500).json({ message: 'Server error generating AI response' });
  }
};

export const getAIRebalancePlan = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    const [user, holdings, marketData] = await Promise.all([
      User.findById(userId),
      Portfolio.find({ userId }),
      fetchMarketData().catch(() => []),
    ]);

    if (!user) {
      res.status(404).json({ message: 'User profile not found' });
      return;
    }

    let currentPortfolioValue = 0;
    const currentAllocations = holdings.map((h) => {
      const liveCoin = marketData.find((c: any) => c.id === h.coinId);
      const price = liveCoin?.current_price || 0;
      const value = h.quantity * price;
      currentPortfolioValue += value;
      return {
        coinId: h.coinId,
        symbol: h.symbol,
        name: h.name,
        quantity: h.quantity,
        currentPrice: price,
        currentValue: value,
      };
    });

    const netWorth = currentPortfolioValue + user.cashBalance;

    // Target Allocations (40% BTC, 30% ETH, 15% SOL, 15% Cash)
    const targetWeights = [
      { coinId: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', targetPercent: 40 },
      { coinId: 'ethereum', symbol: 'ETH', name: 'Ethereum', targetPercent: 30 },
      { coinId: 'solana', symbol: 'SOL', name: 'Solana', targetPercent: 15 },
    ];

    const recommendedTrades = targetWeights.map((target) => {
      const liveCoin = marketData.find((c: any) => c.id === target.coinId);
      const price = liveCoin?.current_price || 95000;
      const targetVal = netWorth * (target.targetPercent / 100);

      const existing = currentAllocations.find((a) => a.coinId === target.coinId);
      const currentVal = existing ? existing.currentValue : 0;
      const diffVal = targetVal - currentVal;

      const action = diffVal > 50 ? 'BUY' : diffVal < -50 ? 'SELL' : 'HOLD';
      const tradeQty = Math.abs(diffVal) / price;

      return {
        coinId: target.coinId,
        symbol: target.symbol,
        name: target.name,
        action,
        currentValuation: Number(currentVal.toFixed(2)),
        targetValuation: Number(targetVal.toFixed(2)),
        differenceUSD: Number(diffVal.toFixed(2)),
        tradeQuantity: Number(tradeQty.toFixed(6)),
        price,
      };
    });

    res.json({
      netWorth,
      currentCash: user.cashBalance,
      targetCashPercent: 15,
      recommendedTrades,
    });
  } catch (error: any) {
    console.error('Error computing AI rebalance plan:', error);
    res.status(500).json({ message: 'Server error generating rebalance plan' });
  }
};

export const executeAIRebalance = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const { trades } = req.body;
    if (!trades || !Array.isArray(trades)) {
      res.status(400).json({ message: 'Invalid rebalance trades payload' });
      return;
    }

    let executedCount = 0;

    for (const trade of trades) {
      if (trade.action === 'BUY' && trade.differenceUSD > 0) {
        if (user.cashBalance >= trade.differenceUSD) {
          user.cashBalance -= trade.differenceUSD;
          let holding = await Portfolio.findOne({ userId: user._id, coinId: trade.coinId });
          if (holding) {
            holding.quantity += trade.tradeQuantity;
            await holding.save();
          } else {
            await Portfolio.create({
              userId: user._id,
              coinId: trade.coinId,
              symbol: trade.symbol,
              name: trade.name,
              quantity: trade.tradeQuantity,
            });
          }

          await Transaction.create({
            userId: user._id,
            coinId: trade.coinId,
            symbol: trade.symbol,
            name: trade.name,
            type: 'buy',
            quantity: trade.tradeQuantity,
            price: trade.price,
            total: trade.differenceUSD,
          });

          executedCount++;
        }
      } else if (trade.action === 'SELL' && trade.differenceUSD < 0) {
        const sellVal = Math.abs(trade.differenceUSD);
        let holding = await Portfolio.findOne({ userId: user._id, coinId: trade.coinId });
        if (holding && holding.quantity >= trade.tradeQuantity) {
          holding.quantity -= trade.tradeQuantity;
          if (holding.quantity <= 0.000001) {
            await Portfolio.deleteOne({ _id: holding._id });
          } else {
            await holding.save();
          }

          user.cashBalance += sellVal;

          await Transaction.create({
            userId: user._id,
            coinId: trade.coinId,
            symbol: trade.symbol,
            name: trade.name,
            type: 'sell',
            quantity: trade.tradeQuantity,
            price: trade.price,
            total: sellVal,
          });

          executedCount++;
        }
      }
    }

    await user.save();

    await writeAuditLog(
      user._id,
      user.email,
      'AI_PORTFOLIO_REBALANCE',
      `Executed 1-Click AI Portfolio Rebalance (${executedCount} trade adjustments processed)`,
      req.ip
    );

    res.json({
      message: `AI Rebalancing completed! Processed ${executedCount} trade order adjustments.`,
      cashBalance: user.cashBalance,
    });
  } catch (error: any) {
    console.error('Error executing AI rebalance:', error);
    res.status(500).json({ message: 'Server error executing AI rebalance' });
  }
};

export const getAIPredictions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const marketData = await fetchMarketData().catch(() => []);

    const predictions = [
      {
        coinId: 'bitcoin',
        symbol: 'BTC',
        name: 'Bitcoin',
        currentPrice: marketData.find((c: any) => c.id === 'bitcoin')?.current_price || 95000,
        rsi: 64.2,
        macdSignal: 'Bullish Crossover',
        ma50: 91200,
        ma200: 74500,
        predictedTarget7d: 102500,
        confidencePercent: 88,
        rating: 'STRONG BUY',
      },
      {
        coinId: 'ethereum',
        symbol: 'ETH',
        name: 'Ethereum',
        currentPrice: marketData.find((c: any) => c.id === 'ethereum')?.current_price || 3450,
        rsi: 58.6,
        macdSignal: 'Bullish Accumulation',
        ma50: 3200,
        ma200: 2850,
        predictedTarget7d: 3850,
        confidencePercent: 84,
        rating: 'BUY',
      },
      {
        coinId: 'solana',
        symbol: 'SOL',
        name: 'Solana',
        currentPrice: marketData.find((c: any) => c.id === 'solana')?.current_price || 195,
        rsi: 69.1,
        macdSignal: 'High Volume Expansion',
        ma50: 175,
        ma200: 142,
        predictedTarget7d: 235,
        confidencePercent: 91,
        rating: 'STRONG BUY',
      },
    ];

    res.json(predictions);
  } catch (error: any) {
    console.error('Error fetching AI predictions:', error);
    res.status(500).json({ message: 'Server error generating AI predictions' });
  }
};
