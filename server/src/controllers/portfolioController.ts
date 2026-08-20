import { Response } from 'express';
import { Portfolio } from '../models/Portfolio';
import { AuthRequest } from '../types';

export const getHoldings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const holdings = await Portfolio.find({ userId: req.userId });
    res.json(holdings);
  } catch (error: any) {
    console.error('Error fetching holdings:', error);
    res.status(500).json({ message: 'Server error retrieving portfolio holdings' });
  }
};

export const addHolding = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { coinId, symbol, name, quantity } = req.body;

    if (!coinId || !symbol || !name || quantity === undefined) {
      res.status(400).json({ message: 'Please provide all required fields: coinId, symbol, name, quantity' });
      return;
    }

    const numericQuantity = Number(quantity);
    if (isNaN(numericQuantity) || numericQuantity <= 0) {
      res.status(400).json({ message: 'Quantity must be a positive number' });
      return;
    }

    // Try to find existing holding
    let holding = await Portfolio.findOne({ userId: req.userId, coinId });

    if (holding) {
      // Update quantity
      holding.quantity += numericQuantity;
      await holding.save();
    } else {
      // Create new holding
      holding = await Portfolio.create({
        userId: req.userId,
        coinId,
        symbol,
        name,
        quantity: numericQuantity,
      });
    }

    res.status(201).json(holding);
  } catch (error: any) {
    console.error('Error adding holding:', error);
    res.status(500).json({ message: error.message || 'Server error adding to portfolio' });
  }
};
