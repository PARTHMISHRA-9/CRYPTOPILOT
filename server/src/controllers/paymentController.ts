import { Request, Response } from 'express';
import * as paymentService from '../services/paymentService';
import { writeAuditLog } from '../utils/auditLogger';

/** GET /api/payments/plans — Get available subscription plans */
export const getPlans = async (req: Request, res: Response) => {
  try {
    res.json(paymentService.getPlans());
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

/** GET /api/payments/subscription — Get user's subscription status */
export const getSubscriptionStatus = async (req: Request, res: Response) => {
  try {
    const sub = await paymentService.getSubscriptionStatus((req as any).userId);
    res.json(sub);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

/** POST /api/payments/checkout — Create Stripe checkout session */
export const createCheckoutSession = async (req: Request, res: Response) => {
  try {
    const { tier } = req.body;
    if (!tier || !['pro', 'enterprise'].includes(tier)) {
      return res.status(400).json({ error: 'Invalid tier. Choose pro or enterprise.' });
    }
    const User = require('../models/User').default;
    const user = await User.findById((req as any).userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const url = await paymentService.createCheckoutSession((req as any).userId, tier, user.email, user.name);
    await writeAuditLog((req as any).userId, user.email, 'SUBSCRIPTION_CHECKOUT', `Initiated ${tier} checkout`, req.ip || '');
    res.json({ url });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

/** POST /api/payments/webhook — Handle Stripe webhook (no auth) */
export const handleStripeWebhook = async (req: Request, res: Response) => {
  try {
    const sig = req.headers['stripe-signature'] as string;
    // In production, verify signature with Stripe
    const event = req.body;
    await paymentService.handleWebhook(event);
    res.json({ received: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

/** POST /api/payments/cancel — Cancel subscription */
export const cancelSubscription = async (req: Request, res: Response) => {
  try {
    await paymentService.cancelSubscription((req as any).userId);
    res.json({ message: 'Subscription cancelled' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

/** GET /api/payments/history — Get payment history */
export const getPaymentHistory = async (req: Request, res: Response) => {
  try {
    const payments = await paymentService.getPaymentHistory((req as any).userId);
    res.json(payments);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
