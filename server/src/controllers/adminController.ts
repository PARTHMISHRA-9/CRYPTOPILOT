import { Response } from 'express';
import { User } from '../models/User';
import { Portfolio } from '../models/Portfolio';
import { Watchlist } from '../models/Watchlist';
import { Alert } from '../models/Alert';
import { AuditLog } from '../models/AuditLog';
import { AuthRequest } from '../types';

export const getAdminStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [totalUsers, totalPortfolios, totalWatchlist, totalAlerts, totalAuditLogs] = await Promise.all([
      User.countDocuments(),
      Portfolio.countDocuments(),
      Watchlist.countDocuments(),
      Alert.countDocuments(),
      AuditLog.countDocuments(),
    ]);

    res.json({
      totalUsers,
      totalPortfolios,
      totalWatchlist,
      totalAlerts,
      totalAuditLogs,
      systemStatus: 'Online',
      databaseEngine: 'MongoDB Native Connection',
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('Error fetching admin statistics:', error);
    res.status(500).json({ message: 'Server error retrieving system metrics' });
  }
};

export const getAdminUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error: any) {
    console.error('Error fetching admin users:', error);
    res.status(500).json({ message: 'Server error retrieving user registry' });
  }
};

export const getAdminAuditLogs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100);
    res.json(logs);
  } catch (error: any) {
    console.error('Error fetching admin audit logs:', error);
    res.status(500).json({ message: 'Server error retrieving compliance audit logs' });
  }
};
