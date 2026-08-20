import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import type { ICoin } from '../types';
import { Search, TrendingUp, TrendingDown, RefreshCw, AlertCircle, Star } from 'lucide-react';

export const Market: React.FC = () => {
  const navigate = useNavigate();
  const [coins, setCoins] = useState<ICoin[]>([]);
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWatchlist = async () => {
    try {
      const response = await api.get('/watchlist');
      setWatchlist(response.data.map((item: any) => item.coinId));
    } catch (err) {
      console.error('Error fetching watchlist:', err);
    }
  };

  const fetchCoins = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const response = await api.get('/market');
      setCoins(response.data);
    } catch (err: any) {
      console.error('Error loading coins list:', err);
      setError(err.response?.data?.message || 'Unable to retrieve real-time coin statistics. CoinGecko API may be rate-limited.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadData = async () => {
    setLoading(true);
    await Promise.all([fetchCoins(true), fetchWatchlist()]);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchCoins(true), fetchWatchlist()]);
    setRefreshing(false);
  };

  const handleToggleWatchlist = async (e: React.MouseEvent, coinId: string) => {
    e.stopPropagation(); // Prevent row click navigation
    try {
      const response = await api.post('/watchlist/toggle', { coinId });
      if (response.data.watched) {
        setWatchlist((prev) => [...prev, coinId]);
      } else {
        setWatchlist((prev) => prev.filter((id) => id !== coinId));
      }
    } catch (err) {
      console.error('Error toggling watchlist:', err);
    }
  };

  // Client-side search filter
  const filteredCoins = coins.filter(
    (coin) =>
      coin.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      coin.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">Live Cryptocurrency Market</h2>
          <p className="text-sm text-text-secondary">
            Global market valuations updated in real-time.
          </p>
        </div>
        
        <button
          onClick={handleRefresh}
          disabled={loading || refreshing}
          className="self-start sm:self-center flex items-center gap-2 px-4 py-2 border border-border hover:border-border-hover bg-white/5 hover:bg-white/10 text-xs font-semibold text-text-secondary hover:text-text-primary rounded-xl transition-all disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh Market'}
        </button>
      </div>

      {/* SEARCH CARD */}
      <div className="relative">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted pointer-events-none">
          <Search className="h-4.5 w-4.5" />
        </span>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by coin name or symbol (e.g. BTC, Solana)..."
          className="w-full bg-[#121216]/40 border border-border rounded-2xl py-3.5 pl-11 pr-4 text-sm text-text-primary placeholder:text-text-muted input-glow transition-all duration-300"
        />
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger animate-pulse">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold">Market Fetching Error</h4>
            <p className="mt-0.5 text-xs opacity-90">{error}</p>
          </div>
        </div>
      )}

      {/* MARKET TABLE CARD */}
      <div className="glass-panel rounded-3xl p-6 shadow-glass-md overflow-hidden">
        {loading ? (
          /* LOADING SKELETON */
          <div className="space-y-4">
            <div className="h-10 w-full bg-white/[0.03] rounded-xl shimmer"></div>
            {[...Array(8)].map((_, idx) => (
              <div key={idx} className="flex items-center justify-between py-4 border-b border-border/40">
                <div className="flex items-center gap-3 w-1/3">
                  <div className="h-8 w-8 rounded-full bg-white/[0.03] shimmer shrink-0"></div>
                  <div className="space-y-2 w-full">
                    <div className="h-4 w-2/3 bg-white/[0.03] rounded shimmer"></div>
                    <div className="h-3 w-1/3 bg-white/[0.03] rounded shimmer"></div>
                  </div>
                </div>
                <div className="h-4 w-20 bg-white/[0.03] rounded shimmer"></div>
                <div className="h-4 w-16 bg-white/[0.03] rounded shimmer"></div>
                <div className="h-4 w-24 bg-white/[0.03] rounded shimmer"></div>
              </div>
            ))}
          </div>
        ) : (
          /* LIVE COIN GRID / TABLE */
          <div className="overflow-x-auto">
            {filteredCoins.length === 0 ? (
              <div className="text-center py-12 text-text-muted">
                No cryptocurrencies found matching your search.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-[10px] font-bold uppercase tracking-widest text-text-muted">
                    <th className="py-3 px-4 w-10"></th>
                    <th className="py-3 px-4 w-12">#</th>
                    <th className="py-3 px-4">Name / Asset</th>
                    <th className="py-3 px-4">Price (USD)</th>
                    <th className="py-3 px-4">24h Change</th>
                    <th className="py-3 px-4">Market Capitalization</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40 text-xs">
                  {filteredCoins.map((coin, index) => {
                    const isPositive = coin.price_change_percentage_24h >= 0;
                    const isWatched = watchlist.includes(coin.id);
                    return (
                      <tr 
                        key={coin.id} 
                        onClick={() => navigate(`/market/${coin.id}`, { state: { coin } })}
                        className="hover:bg-white/[0.02] cursor-pointer transition-colors group"
                      >
                        {/* Watchlist toggle cell */}
                        <td className="py-4 px-4">
                          <button
                            onClick={(e) => handleToggleWatchlist(e, coin.id)}
                            className="flex items-center justify-center p-1 rounded hover:bg-white/5 transition-all"
                            title={isWatched ? 'Remove from Watchlist' : 'Add to Watchlist'}
                          >
                            <Star 
                              className={`h-4.5 w-4.5 transition-all ${
                                isWatched 
                                  ? 'fill-amber-400 text-amber-400 scale-110 drop-shadow-[0_0_8px_rgba(251,191,36,0.3)]' 
                                  : 'text-text-muted hover:text-text-primary'
                              }`} 
                            />
                          </button>
                        </td>
                        
                        <td className="py-4 px-4 text-text-muted font-medium">{index + 1}</td>
                        <td className="py-4 px-4 font-semibold text-text-primary">
                          <div className="flex items-center gap-3">
                            <img
                              src={coin.image}
                              alt={coin.name}
                              className="h-8 w-8 rounded-full object-cover bg-zinc-800"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png';
                              }}
                            />
                            <div>
                              <span className="text-sm block group-hover:text-indigo-300 transition-colors">{coin.name}</span>
                              <span className="text-[10px] uppercase font-bold text-text-muted mt-0.5 tracking-wider">{coin.symbol}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-text-primary font-bold">
                          ${coin.current_price.toLocaleString('en-US', { 
                            minimumFractionDigits: coin.current_price < 1 ? 4 : 2,
                            maximumFractionDigits: coin.current_price < 1 ? 6 : 2
                          })}
                        </td>
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center gap-1 font-bold text-xs ${isPositive ? 'text-success' : 'text-danger'}`}>
                            {isPositive ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                            {isPositive ? '+' : ''}{coin.price_change_percentage_24h?.toFixed(2)}%
                          </span>
                        </td>
                        <td className="py-4 px-4 font-semibold text-text-secondary">
                          ${coin.market_cap.toLocaleString('en-US')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
