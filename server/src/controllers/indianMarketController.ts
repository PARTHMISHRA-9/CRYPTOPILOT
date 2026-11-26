import { Request, Response } from 'express';
/** Analysis-only endpoint: no broker authentication, orders, or execution. */
export const getIndianMarketDataStatus = (_req: Request, res: Response): void => {
  res.json({
    mode: 'analysis_only',
    tradingEnabled: false,
    sources: {
      nse: Boolean(process.env.NSE_DATA_API_KEY && process.env.NSE_DATA_API_BASE_URL),
      bse: Boolean(process.env.BSE_DATA_API_KEY && process.env.BSE_DATA_API_BASE_URL),
    },
    capabilities: ['quotes', 'OHLCV', 'fundamentals', 'sector-indices', 'research', 'backtesting', 'strategy-evaluation'],
  });
};
