import { Response } from 'express';
import { Watchlist } from '../models/Watchlist';
import { AuthRequest } from '../types';

export const getWatchlist = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const list = await Watchlist.find({ userId: req.userId });
    res.json(list);
  } catch (error: any) {
    console.error('Error fetching watchlist:', error);
    res.status(500).json({ message: 'Server error retrieving watchlist' });
  }
};

export const toggleWatchlist = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { coinId } = req.body;

    if (!coinId) {
      res.status(400).json({ message: 'Coin ID is required' });
      return;
    }

    const userId = req.userId;

    // Check if the item is already watchlisted
    const existing = await Watchlist.findOne({ userId, coinId });

    if (existing) {
      // Remove it
      await Watchlist.deleteOne({ _id: existing._id });
      res.json({ message: 'Removed from watchlist', watched: false, coinId });
    } else {
      // Add it
      await Watchlist.create({ userId, coinId });
      res.status(201).json({ message: 'Added to watchlist', watched: true, coinId });
    }
  } catch (error: any) {
    console.error('Error toggling watchlist:', error);
    res.status(500).json({ message: error.message || 'Server error modifying watchlist' });
  }
};
