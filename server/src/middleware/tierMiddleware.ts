import { Request, Response, NextFunction } from 'express';
import Subscription from '../models/Subscription';

/**
 * Middleware factory: require minimum subscription tier
 */
export function requireTier(minimumTier: 'free' | 'pro' | 'enterprise') {
  const tierOrder = { free: 0, pro: 1, enterprise: 2 };
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      let sub = await Subscription.findOne({ userId });
      if (!sub) { sub = await Subscription.create({ userId, tier: 'free' }); }

      if (tierOrder[sub.tier] >= tierOrder[minimumTier]) {
        (req as any).subscription = sub;
        return next();
      }
      return res.status(403).json({
        error: 'Upgrade required',
        message: `This feature requires the ${minimumTier} plan or higher.`,
        currentTier: sub.tier,
        requiredTier: minimumTier,
        upgradeUrl: '/pricing',
      });
    } catch (error) {
      return res.status(500).json({ error: 'Failed to verify subscription' });
    }
  };
}

/**
 * Middleware: check if user has a specific feature enabled
 */
export function checkFeature(feature: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      let sub = await Subscription.findOne({ userId });
      if (!sub) { sub = await Subscription.create({ userId, tier: 'free' }); }

      const features = sub.features as any;
      if (features[feature] === true || features[feature] === -1 || (typeof features[feature] === 'number' && features[feature] > 0)) {
        (req as any).subscription = sub;
        return next();
      }
      return res.status(403).json({
        error: 'Feature not available',
        message: `Upgrade your plan to access ${feature}.`,
        upgradeUrl: '/pricing',
      });
    } catch (error) {
      return res.status(500).json({ error: 'Failed to check feature access' });
    }
  };
}

/**
 * Middleware: track and limit daily usage (e.g., AI chat limits)
 */
export function trackUsage(feature: string) {
  // Simple in-memory usage tracking (use Redis in production)
  const usageMap = new Map<string, { count: number; resetAt: number }>();

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      let sub = await Subscription.findOne({ userId });
      if (!sub) { sub = await Subscription.create({ userId, tier: 'free' }); }

      const limit = (sub.features as any)[feature];
      if (limit === -1) return next(); // Unlimited

      const key = `${userId}:${feature}`;
      const now = Date.now();
      const usage = usageMap.get(key);

      if (!usage || usage.resetAt < now) {
        usageMap.set(key, { count: 1, resetAt: now + 24 * 60 * 60 * 1000 });
        return next();
      }

      if (usage.count >= limit) {
        return res.status(429).json({
          error: 'Daily limit reached',
          message: `You've used ${usage.count}/${limit} ${feature} today. Upgrade for higher limits.`,
          limit,
          used: usage.count,
          resetsAt: new Date(usage.resetAt).toISOString(),
          upgradeUrl: '/pricing',
        });
      }

      usage.count++;
      return next();
    } catch (error) {
      return next(); // Don't block on tracking errors
    }
  };
}
