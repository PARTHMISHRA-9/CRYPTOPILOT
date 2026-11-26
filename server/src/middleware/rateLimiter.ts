import { Request, Response, NextFunction } from 'express';
import * as redisService from '../services/redisService';

/**
 * Rate limiter by IP address
 */
export function rateLimitByIP(maxRequests: number = 100, windowSeconds: number = 60) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `ratelimit:ip:${ip}`;
    const count = await redisService.increment(key, windowSeconds);
    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - count));
    if (count > maxRequests) {
      return res.status(429).json({ error: 'Rate limit exceeded', retryAfter: windowSeconds });
    }
    next();
  };
}

/**
 * Rate limiter by authenticated user
 */
export function rateLimitByUser(maxRequests: number = 300, windowSeconds: number = 60) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = (req as any).userId || 'anon';
    const key = `ratelimit:user:${userId}`;
    const count = await redisService.increment(key, windowSeconds);
    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - count));
    if (count > maxRequests) {
      return res.status(429).json({ error: 'Rate limit exceeded', retryAfter: windowSeconds });
    }
    next();
  };
}

/**
 * Dynamic rate limiter based on subscription tier
 */
export function rateLimitByTier() {
  const tierLimits: Record<string, number> = { free: 60, pro: 300, enterprise: 1000 };
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = (req as any).userId || 'anon';
    const tier = (req as any).subscription?.tier || 'free';
    const maxReq = tierLimits[tier] || 60;
    const key = `ratelimit:tier:${userId}`;
    const count = await redisService.increment(key, 60);
    res.setHeader('X-RateLimit-Limit', maxReq);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, maxReq - count));
    if (count > maxReq) {
      return res.status(429).json({ error: 'Rate limit exceeded', retryAfter: 60 });
    }
    next();
  };
}
