import axios from 'axios';

interface CachedMarketData {
  data: any;
  timestamp: number;
}

// In-memory cache store
let marketCache: CachedMarketData | null = null;
const CACHE_TTL = 60 * 1000; // 60 seconds (1 minute)

export const fetchMarketData = async (): Promise<any> => {
  const now = Date.now();

  // Return cached data if valid
  if (marketCache && now - marketCache.timestamp < CACHE_TTL) {
    return marketCache.data;
  }

  try {
    const apiKey = process.env.COINGECKO_API_KEY;
    const url = 'https://api.coingecko.com/api/v3/coins/markets';
    
    const headers: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    };
    if (apiKey) {
      headers['x-cg-demo-api-key'] = apiKey;
    }

    const response = await axios.get(url, {
      params: {
        vs_currency: 'usd',
        order: 'market_cap_desc',
        per_page: 50,
        page: 1,
        sparkline: false
      },
      headers,
      timeout: 10000, // 10s timeout
    });

    // Update Cache
    marketCache = {
      data: response.data,
      timestamp: now,
    };

    return response.data;
  } catch (error: any) {
    console.error('Error fetching data from CoinGecko:', error.message || error);
    
    // Resilient Fallback: serve expired cache if available rather than failing completely
    if (marketCache) {
      console.log('Serving expired market cache as a fallback');
      return marketCache.data;
    }
    
    throw new Error('Failed to retrieve market data. CoinGecko API may be rate-limited.');
  }
};
