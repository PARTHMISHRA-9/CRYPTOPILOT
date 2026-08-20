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
      // Check cash balance
      if (user.cashBalance < totalCost) {
        res.status(400).json({ 
          message: `Insufficient paper balance. Required: $${totalCost.toLocaleString()}, Available: $${user.cashBalance.toLocaleString()}` 
        });
        return;
      }

      // Deduct cash balance
      user.cashBalance -= totalCost;

      // Update or create portfolio holding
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
      // Selling asset check
      const holding = await Portfolio.findOne({ userId: user._id, coinId });

      if (!holding || holding.quantity < tradeQty) {
        res.status(400).json({
          message: `Insufficient asset holding. Attempted to sell ${tradeQty} ${symbol.toUpperCase()}, but you only hold ${holding ? holding.quantity : 0}`
        });
        return;
      }

      // Deduct asset quantity
      holding.quantity -= tradeQty;

      if (holding.quantity <= 0.000001) {
        // If holding goes to zero, remove it from list
        await Portfolio.deleteOne({ _id: holding._id });
      } else {
        await holding.save();
      }

      // Add cash balance
      user.cashBalance += totalCost;
    }

    // Save user cash balance updates
    await user.save();

    // Log transaction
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

    // Write to compliance Audit Logs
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

export const fiatDeposit = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { amount } = req.body;
    const depositAmount = Number(amount);

    if (isNaN(depositAmount) || depositAmount <= 0) {
      res.status(400).json({ message: 'Deposit amount must be a positive number' });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    user.cashBalance += depositAmount;
    await user.save();

    // Log Transaction
    const transaction = await Transaction.create({
      userId: user._id,
      coinId: 'fiat-usd',
      symbol: 'USD',
      name: 'US Dollar (Fiat)',
      type: 'deposit',
      quantity: depositAmount,
      price: 1,
      total: depositAmount,
    });

    // Audit Log
    await writeAuditLog(
      user._id,
      user.email,
      'FIAT_DEPOSIT',
      `Deposited $${depositAmount.toLocaleString()} simulated USD fiat capital`,
      req.ip
    );

    res.status(200).json({
      message: `Successfully deposited $${depositAmount.toLocaleString()} USD!`,
      cashBalance: user.cashBalance,
      transaction,
    });
  } catch (error: any) {
    console.error('Error handling fiat deposit:', error);
    res.status(500).json({ message: 'Server error processing deposit' });
  }
};

export const fiatWithdraw = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { amount } = req.body;
    const withdrawAmount = Number(amount);

    if (isNaN(withdrawAmount) || withdrawAmount <= 0) {
      res.status(400).json({ message: 'Withdrawal amount must be a positive number' });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    if (user.cashBalance < withdrawAmount) {
      res.status(400).json({ 
        message: `Insufficient cash balance. Requested: $${withdrawAmount.toLocaleString()}, Available: $${user.cashBalance.toLocaleString()}` 
      });
      return;
    }

    user.cashBalance -= withdrawAmount;
    await user.save();

    // Log Transaction
    const transaction = await Transaction.create({
      userId: user._id,
      coinId: 'fiat-usd',
      symbol: 'USD',
      name: 'US Dollar (Fiat)',
      type: 'withdraw',
      quantity: withdrawAmount,
      price: 1,
      total: withdrawAmount,
    });

    // Audit Log
    await writeAuditLog(
      user._id,
      user.email,
      'FIAT_WITHDRAW',
      `Withdrew $${withdrawAmount.toLocaleString()} simulated USD fiat capital`,
      req.ip
    );

    res.status(200).json({
      message: `Successfully withdrew $${withdrawAmount.toLocaleString()} USD!`,
      cashBalance: user.cashBalance,
      transaction,
    });
  } catch (error: any) {
    console.error('Error handling fiat withdrawal:', error);
    res.status(500).json({ message: 'Server error processing withdrawal' });
  }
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
