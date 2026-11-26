import { Response } from 'express';
import { User } from '../models/User';
import { Portfolio } from '../models/Portfolio';
import { Transaction } from '../models/Transaction';
import { AuthRequest } from '../types';
import { writeAuditLog } from '../utils/auditLogger';

export const executeTrade = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { coinId, symbol, name, type, quantity, price } = req.body;

    if (!coinId || !symbol || !name || !type || !quantity || !price) {
      res.status(400).json({ message: 'Missing required trading parameters' });
      return;
    }

    const tradeQty = Number(quantity);
    const tradePrice = Number(price);

    if (isNaN(tradeQty) || tradeQty <= 0) {
      res.status(400).json({ message: 'Trade quantity must be a positive number' });
      return;
    }

    if (isNaN(tradePrice) || tradePrice <= 0) {
      res.status(400).json({ message: 'Trade price must be a positive number' });
      return;
    }

    if (type !== 'buy' && type !== 'sell') {
      res.status(400).json({ message: 'Invalid trade type. Must be buy or sell' });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ message: 'User profile not found' });
      return;
    }

    const totalCost = tradeQty * tradePrice;

    if (type === 'buy') {
      if (user.cashBalance < totalCost) {
        res.status(400).json({
          message: `Insufficient paper balance. Required: $${totalCost.toLocaleString()}, Available: $${user.cashBalance.toLocaleString()}`
        });
        return;
      }

      user.cashBalance -= totalCost;

      let holding = await Portfolio.findOne({ userId: user._id, coinId });

      if (holding) {
        holding.quantity += tradeQty;
        await holding.save();
      } else {
        await Portfolio.create({
          userId: user._id,
          coinId,
          symbol,
          name,
          quantity: tradeQty,
        });
      }

    } else {
      const holding = await Portfolio.findOne({ userId: user._id, coinId });

      if (!holding || holding.quantity < tradeQty) {
        res.status(400).json({
          message: `Insufficient asset holding. Attempted to sell ${tradeQty} ${symbol.toUpperCase()}, but you only hold ${holding ? holding.quantity : 0}`
        });
        return;
      }

      holding.quantity -= tradeQty;

      if (holding.quantity <= 0.000001) {
        await Portfolio.deleteOne({ _id: holding._id });
      } else {
        await holding.save();
      }

      user.cashBalance += totalCost;
    }

    await user.save();

    const transaction = await Transaction.create({
      userId: user._id,
      coinId,
      symbol,
      name,
      type,
      quantity: tradeQty,
      price: tradePrice,
      total: totalCost,
    });

    await writeAuditLog(
      user._id,
      user.email,
      'TRADE_EXECUTE',
      `Executed simulated trade order: ${type.toUpperCase()} ${tradeQty} ${symbol.toUpperCase()} at $${tradePrice.toLocaleString()} (Total: $${totalCost.toLocaleString()})`,
      req.ip
    );

    res.status(201).json({
      message: `Simulated ${type.toUpperCase()} order executed successfully!`,
      cashBalance: user.cashBalance,
      transaction,
    });

  } catch (error: any) {
    console.error('Error executing simulated trade:', error);
    res.status(500).json({ message: 'Server error processing transaction order' });
  }
};

export const fiatDeposit = async (_req: AuthRequest, res: Response): Promise<void> => {
  res.status(400).json({
    message: 'Instant sandbox deposits are disabled. Use POST /api/wallet/deposit/upi-collect with a verified UPI ID.',
  });
};

export const fiatWithdraw = async (_req: AuthRequest, res: Response): Promise<void> => {
  res.status(400).json({
    message: 'Use POST /api/wallet/withdraw with account number, UPI ID, and confirm: true.',
  });
};

export const getTransactionHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const transactions = await Transaction.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error: any) {
    console.error('Error fetching transaction logs:', error);
    res.status(500).json({ message: 'Server error fetching ledger transactions history' });
  }
};
