import axios from 'axios';
import { MarketSnapshot } from '../models/MarketSnapshot';

export interface MarketCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  price_change_percentage_24h: number;
  market_cap: number;
  total_volume?: number;
  high_24h?: number;
  low_24h?: number;
}

export interface MarketStatus {
  source: string;
  updatedAt: number | null;
  stale: boolean;
}

const CACHE_TTL = 45 * 1000; // fresh for 45s
let cache: { data: MarketCoin[]; timestamp: number; source: string } | null = null;
let inFlight: Promise<MarketCoin[]> | null = null;

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

// CryptoCompare uses tickers; the app stores CoinGecko ids. Map the common ones.
const SYMBOL_TO_COINGECKO_ID: Record<string, string> = {
  BTC: 'bitcoin', ETH: 'ethereum', USDT: 'tether', XRP: 'ripple', BNB: 'binancecoin',
  SOL: 'solana', USDC: 'usd-coin', DOGE: 'dogecoin', TRX: 'tron', ADA: 'cardano',
  AVAX: 'avalanche-2', LINK: 'chainlink', TON: 'the-open-network', SHIB: 'shiba-inu',
  DOT: 'polkadot', BCH: 'bitcoin-cash', LTC: 'litecoin', XLM: 'stellar', UNI: 'uniswap',
  ATOM: 'cosmos', XMR: 'monero', ETC: 'ethereum-classic', NEAR: 'near', APT: 'aptos',
  ICP: 'internet-computer', FIL: 'filecoin', ARB: 'arbitrum', OP: 'optimism',
  HBAR: 'hedera-hashgraph', SUI: 'sui', PEPE: 'pepe', DAI: 'dai', WBTC: 'wrapped-bitcoin',
  CRO: 'crypto-com-chain', VET: 'vechain', INJ: 'injective-protocol', AAVE: 'aave',
  MKR: 'maker', ALGO: 'algorand', GRT: 'the-graph', RUNE: 'thorchain', SAND: 'the-sandbox',
  MANA: 'decentraland', AXS: 'axie-infinity', XTZ: 'tezos', EOS: 'eos', THETA: 'theta-token',
  FTM: 'fantom', QNT: 'quant-network', EGLD: 'elrond-erd-2', FLOW: 'flow', KAS: 'kaspa',
  IMX: 'immutable-x', TAO: 'bittensor', ONDO: 'ondo-finance', POL: 'polygon-ecosystem-token',
  MATIC: 'matic-network',
};

const fromCoinGecko = async (): Promise<MarketCoin[]> => {
  const apiKey = process.env.COINGECKO_API_KEY;
  const headers: Record<string, string> = { 'User-Agent': BROWSER_UA, Accept: 'application/json' };
  if (apiKey) headers['x-cg-demo-api-key'] = apiKey;

  const res = await axios.get('https://api.coingecko.com/api/v3/coins/markets', {
    params: { vs_currency: 'usd', order: 'market_cap_desc', per_page: 50, page: 1, sparkline: false },
    headers,
    timeout: 10000,
  });
  if (!Array.isArray(res.data) || res.data.length === 0) throw new Error('CoinGecko returned no data');
  return res.data;
};

const fromCryptoCompare = async (): Promise<MarketCoin[]> => {
  const res = await axios.get('https://min-api.cryptocompare.com/data/top/mktcapfull', {
    params: { limit: 50, tsym: 'USD' },
    headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
    timeout: 10000,
  });
  const rows: any[] = res.data?.Data;
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('CryptoCompare returned no data');

  return rows
    .filter((r) => r?.RAW?.USD?.PRICE)
    .map((r) => {
      const info = r.CoinInfo;
      const usd = r.RAW.USD;
      const symbol = String(info.Name).toUpperCase();
      return {
        id: SYMBOL_TO_COINGECKO_ID[symbol] || symbol.toLowerCase(),
        symbol: symbol.toLowerCase(),
        name: info.FullName || symbol,
        image: info.ImageUrl ? `https://www.cryptocompare.com${info.ImageUrl}` : '',
        current_price: usd.PRICE,
        price_change_percentage_24h: usd.CHANGEPCT24HOUR ?? 0,
        market_cap: usd.MKTCAP ?? 0,
        total_volume: usd.TOTALVOLUME24HTO,
        high_24h: usd.HIGH24HOUR,
        low_24h: usd.LOW24HOUR,
      };
    });
};

const refresh = async (): Promise<MarketCoin[]> => {
  const providers: [string, () => Promise<MarketCoin[]>][] = [
    ['CoinGecko', fromCoinGecko],
    ['CryptoCompare', fromCryptoCompare],
  ];

  let lastError = '';
  for (const [name, fn] of providers) {
    try {
      const data = await fn();
      cache = { data, timestamp: Date.now(), source: name };
      // Persist for restarts; never block or fail the request on this
      MarketSnapshot.findOneAndUpdate(
        { key: 'latest' },
        { source: name, data, updatedAt: new Date() },
        { upsert: true }
      ).catch((e) => console.error('Could not save market snapshot:', e.message));
      return data;
    } catch (err: any) {
      lastError = `${name}: ${err.response?.status || ''} ${err.message}`;
      console.error(`Market provider failed -> ${lastError}`);
    }
  }

  // Everything failed: serve the last good data (memory first, then database)
  if (cache) return cache.data;
  const snap: any = await MarketSnapshot.findOne({ key: 'latest' }).lean().catch(() => null);
  if (snap?.data?.length) {
    cache = { data: snap.data, timestamp: new Date(snap.updatedAt).getTime(), source: `${snap.source} (saved)` };
    return snap.data;
  }
  throw new Error(`Live market providers are unreachable right now (${lastError}). Please retry shortly.`);
};

export const fetchMarketData = async (): Promise<MarketCoin[]> => {
  if (cache && Date.now() - cache.timestamp < CACHE_TTL) return cache.data;
  // Many dashboard widgets call this at once; share a single upstream request
  if (!inFlight) {
    inFlight = refresh().finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
};

export const getMarketStatus = (): MarketStatus => ({
  source: cache?.source || 'none',
  updatedAt: cache?.timestamp || null,
  stale: cache ? Date.now() - cache.timestamp > CACHE_TTL * 4 : true,
});
