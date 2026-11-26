import Redis from 'ioredis';

// ============================================================
// CryptoPilot Redis Cache & Pub/Sub Service
// Multi-tier caching with graceful fallback to in-memory
// ============================================================

const PREFIX = 'cp:';
let redisClient: Redis | null = null;
let isRedisConnected = false;

// In-memory fallback cache
const memoryCache: Map<string, { value: string; expiry: number }> = new Map();

/**
 * Initialize Redis connection
 */
export function initRedis(): void {
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  try {
    redisClient = new Redis(redisUrl, {
      retryStrategy: (times) => {
        if (times > 5) {
          console.warn('Redis: Max retries reached, using in-memory cache');
          return null; // Stop retrying
        }
        return Math.min(times * 500, 3000);
      },
      maxRetriesPerRequest: 3,
      lazyConnect: true,
      enableOfflineQueue: false,
    });

    redisClient.on('connect', () => { isRedisConnected = true; console.log('✅ Redis connected'); });
    redisClient.on('error', (err) => { isRedisConnected = false; console.warn('Redis error:', err.message); });
    redisClient.on('close', () => { isRedisConnected = false; });

    redisClient.connect().catch(() => {
      console.warn('⚠️ Redis unavailable, using in-memory cache fallback');
    });
  } catch (err) {
    console.warn('⚠️ Redis init failed, using in-memory cache');
  }
}

/** Check if Redis is connected */
export function isConnected(): boolean { return isRedisConnected; }

/** Get a cached value */
export async function get<T = any>(key: string): Promise<T | null> {
  const prefixedKey = PREFIX + key;
  if (isRedisConnected && redisClient) {
    try {
      const val = await redisClient.get(prefixedKey);
      return val ? JSON.parse(val) : null;
    } catch { /* fallthrough */ }
  }
  // In-memory fallback
  const entry = memoryCache.get(prefixedKey);
  if (entry && entry.expiry > Date.now()) return JSON.parse(entry.value);
  if (entry) memoryCache.delete(prefixedKey);
  return null;
}

/** Set a cached value with optional TTL in seconds */
export async function set(key: string, value: any, ttlSeconds?: number): Promise<void> {
  const prefixedKey = PREFIX + key;
  const serialized = JSON.stringify(value);
  if (isRedisConnected && redisClient) {
    try {
      if (ttlSeconds) await redisClient.setex(prefixedKey, ttlSeconds, serialized);
      else await redisClient.set(prefixedKey, serialized);
      return;
    } catch { /* fallthrough */ }
  }
  // In-memory fallback
  memoryCache.set(prefixedKey, { value: serialized, expiry: Date.now() + (ttlSeconds || 3600) * 1000 });
}

/** Delete a cached key */
export async function del(key: string): Promise<void> {
  const prefixedKey = PREFIX + key;
  if (isRedisConnected && redisClient) {
    try { await redisClient.del(prefixedKey); } catch { /* fallthrough */ }
  }
  memoryCache.delete(prefixedKey);
}

/** Cache-aside pattern: get or set if missing */
export async function getOrSet<T>(key: string, fetchFn: () => Promise<T>, ttlSeconds: number): Promise<T> {
  const cached = await get<T>(key);
  if (cached !== null) return cached;
  const fresh = await fetchFn();
  await set(key, fresh, ttlSeconds);
  return fresh;
}

/** Increment a counter (for rate limiting) */
export async function increment(key: string, ttlSeconds?: number): Promise<number> {
  const prefixedKey = PREFIX + key;
  if (isRedisConnected && redisClient) {
    try {
      const val = await redisClient.incr(prefixedKey);
      if (ttlSeconds && val === 1) await redisClient.expire(prefixedKey, ttlSeconds);
      return val;
    } catch { /* fallthrough */ }
  }
  // In-memory fallback
  const entry = memoryCache.get(prefixedKey);
  const current = entry && entry.expiry > Date.now() ? parseInt(entry.value) || 0 : 0;
  const newVal = current + 1;
  memoryCache.set(prefixedKey, { value: String(newVal), expiry: Date.now() + (ttlSeconds || 60) * 1000 });
  return newVal;
}

/** Publish a message to a channel */
export async function publish(channel: string, message: any): Promise<void> {
  if (isRedisConnected && redisClient) {
    try { await redisClient.publish(PREFIX + channel, JSON.stringify(message)); } catch { /* ignore */ }
  }
}

/** Get the raw Redis client */
export function getClient(): Redis | null { return redisClient; }

/** Clean shutdown */
export async function disconnect(): Promise<void> {
  if (redisClient) {
    try { await redisClient.quit(); } catch { /* ignore */ }
    redisClient = null;
    isRedisConnected = false;
  }
}

// Initialize on import
initRedis();
