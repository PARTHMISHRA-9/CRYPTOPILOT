import React, { useEffect, useRef, useState } from 'react';

interface TradingViewChartProps {
  coinId: string;
  symbol: string;
}

export const TradingViewChart: React.FC<TradingViewChartProps> = ({ coinId, symbol }) => {
  const containerId = 'tradingview_chart_container';
  const scriptLoaded = useRef(false);
  const [loadError, setLoadError] = useState(false);

  // Helper to map CoinGecko IDs to TradingView Tickers
  const getTradingViewSymbol = (id: string, sym: string): string => {
    const uppercaseSym = sym.toUpperCase();
    const mappings: Record<string, string> = {
      bitcoin: 'COINBASE:BTCUSD',
      ethereum: 'COINBASE:ETHUSD',
      solana: 'COINBASE:SOLUSD',
      cardano: 'COINBASE:ADAUSD',
      ripple: 'BITSTAMP:XRPUSD',
      tether: 'COINBASE:USDTUSD',
      dogecoin: 'COINBASE:DOGEUSD',
      polkadot: 'COINBASE:DOTUSD',
      chainlink: 'COINBASE:LINKUSD',
      uniswap: 'COINBASE:UNIUSD',
      litecoin: 'COINBASE:LTCUSD',
    };

    if (mappings[id]) {
      return mappings[id];
    }
    // Fallback: Default to Coinbase USD or Binance USDT pair
    return `BINANCE:${uppercaseSym}USDT`;
  };

  useEffect(() => {
    const tvSymbol = getTradingViewSymbol(coinId, symbol);
    
    const initWidget = () => {
      if ((window as any).TradingView) {
        new (window as any).TradingView.widget({
          width: '100%',
          height: 500,
          symbol: tvSymbol,
          interval: 'D',
          timezone: 'Etc/UTC',
          theme: 'dark',
          style: '1',
          locale: 'en',
          toolbar_bg: '#09090b',
          enable_publishing: false,
          hide_side_toolbar: false,
          allow_symbol_change: true,
          container_id: containerId,
          backgroundColor: '#09090b',
          gridColor: 'rgba(255, 255, 255, 0.04)',
          save_image: false,
          studies: [
            'RSI@tv-basicstudies',
            'MASimple@tv-basicstudies'
          ],
        });
      }
    };

    // Load TradingView script dynamically if not already loaded
    if (!scriptLoaded.current && !document.getElementById('tradingview-widget-script')) {
      const script = document.createElement('script');
      script.id = 'tradingview-widget-script';
      script.src = 'https://s3.tradingview.com/tv.js';
      script.type = 'text/javascript';
      script.async = true;
      script.onload = () => {
        scriptLoaded.current = true;
        initWidget();
      };
      script.onerror = () => {
        setLoadError(true);
      };
      document.head.appendChild(script);
    } else {
      // Script is already in DOM, just re-initialize the widget with the new symbol
      const interval = setInterval(() => {
        if ((window as any).TradingView) {
          initWidget();
          clearInterval(interval);
        }
      }, 100);
      return () => clearInterval(interval);
    }
  }, [coinId, symbol]);

  if (loadError) {
    return (
      <div className="flex h-[500px] w-full items-center justify-center rounded-3xl bg-[#0e0e11] border border-border text-xs text-text-muted">
        Failed to load TradingView chart library. Check your network connection.
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-border overflow-hidden bg-[#09090b] shadow-glass-md relative">
      {/* Dynamic mounting div */}
      <div id={containerId} className="w-full h-[500px]" />
    </div>
  );
};
