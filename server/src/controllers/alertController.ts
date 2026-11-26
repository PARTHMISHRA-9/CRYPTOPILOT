import { Response } from 'express';
import { Alert } from '../models/Alert';
import { AuthRequest } from '../types';
import { sendAlertNotification } from '../services/websocketServer';

export const getAlerts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const list = await Alert.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(list);
  } catch (error: any) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ message: 'Server error retrieving alerts' });
  }
};

export const createAlert = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { coinId, symbol, targetPrice, condition } = req.body;

    if (!coinId || !symbol || targetPrice === undefined || !condition) {
      res.status(400).json({ message: 'Please provide all required fields: coinId, symbol, targetPrice, condition' });
      return;
    }

    const priceNum = Number(targetPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      res.status(400).json({ message: 'Target price must be a positive number' });
      return;
    }

    if (condition !== 'above' && condition !== 'below') {
      res.status(400).json({ message: 'Condition must be either "above" or "below"' });
      return;
    }

    const alert = await Alert.create({
      userId: req.userId,
      coinId,
      symbol,
      targetPrice: priceNum,
      condition,
      isTriggered: false,
    });

    res.status(201).json(alert);
  } catch (error: any) {
    console.error('Error creating alert:', error);
    res.status(500).json({ message: error.message || 'Server error creating alert' });
  }
};

export const triggerAlert = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { alertId } = req.params;

    const alert = await Alert.findOneAndUpdate(
      { _id: alertId, userId: req.userId },
      { isTriggered: true },
      { new: true }
    );

    if (!alert) {
      res.status(404).json({ message: 'Alert not found or unauthorized' });
      return;
    }

    sendAlertNotification(req.userId!, alert);

    res.json({ message: 'Alert triggered successfully', alert });
  } catch (error: any) {
    console.error('Error triggering alert:', error);
    res.status(500).json({ message: 'Server error updating alert state' });
  }
};

export const deleteAlert = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { alertId } = req.params;

    const result = await Alert.deleteOne({ _id: alertId, userId: req.userId });

    if (result.deletedCount === 0) {
      res.status(404).json({ message: 'Alert not found or unauthorized' });
      return;
    }

    res.json({ message: 'Alert deleted successfully', alertId });
  } catch (error: any) {
    console.error('Error deleting alert:', error);
    res.status(500).json({ message: 'Server error deleting alert' });
  }
};
