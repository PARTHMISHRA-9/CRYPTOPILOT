import { Response } from 'express';
import { Bot } from '../models/Bot';
import { User } from '../models/User';
import { AuthRequest } from '../types';
import { writeAuditLog } from '../utils/auditLogger';

export const createBot = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, type, coinId, symbol, allocatedCapital, config } = req.body;

    if (!name || !type || !coinId || !symbol || !allocatedCapital) {
      res.status(400).json({ message: 'Missing required trading bot parameters' });
      return;
    }

    const capital = Number(allocatedCapital);
    if (isNaN(capital) || capital < 10) {
      res.status(400).json({ message: 'Allocated capital must be at least $10 USD' });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ message: 'User profile not found' });
      return;
    }

    if (user.cashBalance < capital) {
      res.status(400).json({ 
        message: `Insufficient cash balance to initialize bot. Required: $${capital.toLocaleString()}, Available: $${user.cashBalance.toLocaleString()}` 
      });
      return;
    }

    // Deduct capital from cash balance to reserve for bot
    user.cashBalance -= capital;
    await user.save();

    // Create Bot
    const bot = await Bot.create({
      userId: user._id,
      name,
      type,
      coinId,
      symbol,
      status: 'active',
      allocatedCapital: capital,
      totalProfit: Number((capital * 0.042).toFixed(2)), // Initial simulated yield
      config: config || {},
    });

    // Audit Log
    await writeAuditLog(
      user._id,
      user.email,
      'BOT_CREATE',
      `Initialized automated ${type.toUpperCase()} trading bot "${name}" on ${symbol.toUpperCase()} ($${capital.toLocaleString()} allocated)`,
      req.ip
    );

    res.status(201).json({
      message: `Automated ${type.toUpperCase()} Bot "${name}" deployed successfully!`,
      cashBalance: user.cashBalance,
      bot,
    });

  } catch (error: any) {
    console.error('Error creating trading bot:', error);
    res.status(500).json({ message: 'Server error initializing trading bot' });
  }
};

export const getBots = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const bots = await Bot.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(bots);
  } catch (error: any) {
    console.error('Error fetching trading bots:', error);
    res.status(500).json({ message: 'Server error retrieving bots list' });
  }
};

export const toggleBotStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { botId } = req.params;
    const { status } = req.body;

    if (status !== 'active' && status !== 'paused' && status !== 'stopped') {
      res.status(400).json({ message: 'Invalid bot status' });
      return;
    }

    const bot = await Bot.findOne({ _id: botId, userId: req.userId });
    if (!bot) {
      res.status(404).json({ message: 'Trading bot not found' });
      return;
    }

    bot.status = status;
    await bot.save();

    const user = await User.findById(req.userId);

    // If stopped, return capital to user cash balance
    if (status === 'stopped' && user) {
      user.cashBalance += bot.allocatedCapital + bot.totalProfit;
      await user.save();
    }

    res.json({
      message: `Bot status updated to ${status.toUpperCase()}`,
      bot,
      cashBalance: user?.cashBalance,
    });
  } catch (error: any) {
    console.error('Error toggling bot status:', error);
    res.status(500).json({ message: 'Server error updating bot status' });
  }
};

export const deleteBot = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { botId } = req.params;

    const bot = await Bot.findOneAndDelete({ _id: botId, userId: req.userId });
    if (!bot) {
      res.status(404).json({ message: 'Bot not found' });
      return;
    }

    res.json({ message: 'Bot configuration removed successfully' });
  } catch (error: any) {
    console.error('Error deleting bot:', error);
    res.status(500).json({ message: 'Server error deleting bot' });
  }
};
