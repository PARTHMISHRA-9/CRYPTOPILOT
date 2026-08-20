import { Response } from 'express';
import { User } from '../models/User';
import { AuthRequest } from '../types';
import { writeAuditLog } from '../utils/auditLogger';

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, email } = req.body;

    if (!name || !email) {
      res.status(400).json({ message: 'Name and email are required parameters' });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ message: 'User profile not found' });
      return;
    }

    // Check email uniqueness if modified
    if (email.toLowerCase() !== user.email.toLowerCase()) {
      const emailExists = await User.findOne({ email: email.toLowerCase() });
      if (emailExists) {
        res.status(400).json({ message: 'Email address is already in use by another account' });
        return;
      }
    }

    const oldEmail = user.email;
    const oldName = user.name;

    user.name = name;
    user.email = email.toLowerCase();
    await user.save();

    // Compliance Audit log
    await writeAuditLog(
      user._id,
      user.email,
      'PROFILE_UPDATE',
      `Updated user profile settings (Name: "${oldName}" -> "${name}", Email: "${oldEmail}" -> "${email}")`,
      req.ip
    );

    res.json({
      message: 'Profile updated successfully!',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        cashBalance: user.cashBalance,
      }
    });

  } catch (error: any) {
    console.error('Error updating user profile settings:', error);
    res.status(500).json({ message: 'Server error updating profile settings' });
  }
};

export const changePassword = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      res.status(400).json({ message: 'Both current and new passwords are required' });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({ message: 'New password must be at least 6 characters long' });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ message: 'User profile not found' });
      return;
    }

    // Verify current password
    const isMatch = await user.comparePassword(oldPassword);
    if (!isMatch) {
      res.status(400).json({ message: 'Current password provided is incorrect' });
      return;
    }

    // Hash and save happens inside pre-save hooks
    user.password = newPassword;
    await user.save();

    // Compliance Audit log
    await writeAuditLog(
      user._id,
      user.email,
      'PASSWORD_CHANGE',
      'Modified account security credentials password',
      req.ip
    );

    res.json({ message: 'Account security credentials updated successfully!' });

  } catch (error: any) {
    console.error('Error updating user password settings:', error);
    res.status(500).json({ message: 'Server error updating account security credentials' });
  }
};

export const updateApiKey = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { coingeckoApiKey } = req.body;

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ message: 'User profile not found' });
      return;
    }

    user.coingeckoApiKey = coingeckoApiKey || '';
    await user.save();

    // Compliance Audit log
    await writeAuditLog(
      user._id,
      user.email,
      'API_KEY_UPDATE',
      coingeckoApiKey 
        ? 'Configured custom Developer CoinGecko API integration credentials' 
        : 'Deleted custom Developer CoinGecko API integration credentials',
      req.ip
    );

    res.json({ message: 'Developer CoinGecko API integrations updated successfully!' });

  } catch (error: any) {
    console.error('Error updating developer API keys:', error);
    res.status(500).json({ message: 'Server error updating developer API credentials' });
  }
};
