import { Response, NextFunction } from 'express';
import { User } from '../models/User';
import { AuthRequest } from '../types';

export const adminOnly = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ message: 'Not authorized, session missing' });
      return;
    }

    const user = await User.findById(req.userId);

    if (!user || user.role !== 'admin') {
      res.status(403).json({ message: 'Access denied: Admin permissions required' });
      return;
    }

    next();
  } catch (error) {
    console.error('Admin middleware validation error:', error);
    res.status(500).json({ message: 'Server error verifying permissions' });
  }
};
