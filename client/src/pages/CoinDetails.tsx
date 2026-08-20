import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';
import type { ICoin } from '../types';
import { TradingViewChart } from '../components/TradingViewChart';
import { 
  ArrowLeft, 
  Star, 
  TrendingUp, 
  TrendingDown, 
  AlertCircle,
  Plus,
  Activity
} from 'lucide-react';

export const CoinDetails: React.FC = () => {
  const { coinId } = useParams<{ coinId: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const [coin, setCoin] = useState<ICoin | null>(null);
  const [isWatched, setIsWatched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form overlay state for quick adding
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quantity, setQuantity] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);

  useEffect(() => {
    const loadCoinDetails = async () => {
      setLoading(true);
      setError(null);

      try {
        // Try to load coin from router state first to be quick
        let activeCoin = location.state?.coin as ICoin | undefined;

        if (!activeCoin) {
          // If direct navigation, fetch from backend proxy
          const response = await api.get('/market');
          activeCoin = response.data.find((c: ICoin) => c.id === coinId);
        }

        if (!activeCoin) {
          throw new Error('Coin details not found or unsupported');
        }

        setCoin(activeCoin);

        // Fetch watchlist status
        const watchlistResponse = await api.get('/watchlist');
        const watchedIds = watchlistResponse.data.map((item: any) => item.coinId);
        setIsWatched(watchedIds.includes(activeCoin.id));

      } catch (err: any) {
        console.error('Error loading coin details:', err);
        setError(err.message || 'Failed to retrieve asset details.');
      } finally {
        setLoading(false);
      }
    };

    loadCoinDetails();
  }, [coinId, location.state]);

  const handleToggleWatchlist = async () => {
    if (!coin) return;
    try {
      const response = await api.post('/watchlist/toggle', { coinId: coin.id });
      setIsWatched(response.data.watched);
    } catch (err) {
      console.error('Error toggling watchlist:', err);
    }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coin) return;

    const qtyNumber = Number(quantity);
    if (isNaN(qtyNumber) || qtyNumber <= 0) {
      alert('Quantity must be a positive number');
      return;
    }

    setFormLoading(true);
    setFormSuccess(false);

    try {
      await api.post('/portfolio', {
        coinId: coin.id,
        symbol: coin.symbol,
        name: coin.name,
        quantity: qtyNumber,
      });

      setFormSuccess(true);
      setQuantity('');
      setTimeout(() => {
        setFormSuccess(false);
        setQuickAddOpen(false);
      }, 1500);
    } catch (err) {
      console.error('Error logging purchase:', err);
      alert('Failed to log asset holding to database');
    } finally {
      setFormLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-t-2 border-r-2 border-indigo-500"></div>
          <p className="text-sm font-medium text-text-secondary animate-pulse">Mounting chart assets...</p>
        </div>
      </div>
    );
  }

  if (error || !coin) {
    return (
      <div className="max-w-md mx-auto py-12 text-center">
        <div className="h-12 w-12 flex items-center justify-center rounded-2xl bg-danger/10 text-danger border border-danger/20 mx-auto mb-4 animate-pulse">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-semibold text-text-primary">Failed to load details</h3>
        <p className="text-xs text-text-secondary mt-1">{error || 'Asset not found'}</p>
        <button
          onClick={() => navigate('/market')}
          className="mt-6 inline-flex items-center gap-2 px-4 py-2 border border-border hover:border-indigo-500/30 bg-white/5 text-xs font-semibold text-text-secondary hover:text-indigo-400 rounded-xl transition-all"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Market
        </button>
      </div>
    );
  }

  const isPositive = coin.price_change_percentage_24h >= 0;

  return (
    <div className="space-y-6">
      {/* Back & Breadcrumb header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/market')}
          className="flex items-center gap-2 text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors group"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          Back to Market
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleWatchlist}
            className={`flex items-center gap-2 px-4 py-2 border rounded-xl text-xs font-semibold transition-all duration-300 ${
              isWatched
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                : 'border-border bg-white/5 text-text-secondary hover:text-text-primary hover:border-border-hover'
            }`}
          >
            <Star className={`h-4 w-4 ${isWatched ? 'fill-amber-400 text-amber-400' : ''}`} />
            {isWatched ? 'Watched' : 'Watchlist'}
          </button>
          
          <button
            onClick={() => setQuickAddOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-xs font-semibold text-white rounded-xl shadow-glow-primary transition-all duration-300"
          >
            <Plus className="h-4 w-4" />
            Buy / Log Asset
          </button>
        </div>
      </div>

      {/* Ticker & Price Header */}
      <div className="glass-panel rounded-3xl p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={coin.image}
            alt={coin.name}
            className="h-14 w-14 rounded-full object-cover bg-zinc-800"
          />
          <div>
            <div className="flex items-baseline gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-text-primary">{coin.name}</h2>
              <span className="text-xs uppercase font-bold text-text-muted tracking-wider">{coin.symbol}</span>
            </div>
            <p className="text-xs text-text-secondary mt-1">Live exchange feeds synced via TradingView integration.</p>
          </div>
        </div>

        <div className="flex flex-col md:items-end gap-1 shrink-0">
          <div className="text-3xl font-extrabold tracking-tight text-text-primary">
            ${coin.current_price.toLocaleString('en-US', {
              minimumFractionDigits: coin.current_price < 1 ? 4 : 2,
              maximumFractionDigits: coin.current_price < 1 ? 6 : 2
            })}
          </div>
          <span className={`inline-flex items-center gap-1 font-bold text-sm ${isPositive ? 'text-success' : 'text-danger'}`}>
            {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
            {isPositive ? '+' : ''}{coin.price_change_percentage_24h?.toFixed(2)}% (24h)
          </span>
        </div>
      </div>

      {/* TradingView Chart Container */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider">Trading Desk Chart</h3>
        </div>
        <TradingViewChart coinId={coin.id} symbol={coin.symbol} />
      </div>

      {/* Quick Add Overlay Drawer */}
      {quickAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setQuickAddOpen(false)}></div>
          
          <div className="relative w-full max-w-sm bg-[#09090b] border border-border rounded-3xl shadow-2xl p-6 z-10 animate-in fade-in zoom-in-95 duration-200">
            <h4 className="text-base font-bold text-text-primary mb-1">Add to Portfolio Holdings</h4>
            <p className="text-xs text-text-secondary mb-5">Record a holding acquisition of {coin.name} ({coin.symbol.toUpperCase()})</p>

            {formSuccess ? (
              <div className="flex flex-col items-center justify-center py-6 text-center text-success space-y-2 animate-bounce">
                <Activity className="h-10 w-10 text-success" />
                <h5 className="font-semibold text-sm">Holding Logged Successfully!</h5>
              </div>
            ) : (
              <form onSubmit={handleQuickAdd} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                    Enter Quantity
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g. 0.05"
                    className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-4 text-sm text-text-primary placeholder:text-text-muted input-glow transition-all"
                    required
                    autoFocus
                  />
                </div>

                <div className="flex items-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setQuickAddOpen(false)}
                    className="flex-1 py-3 text-xs font-semibold text-text-secondary border border-border hover:bg-white/5 rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="flex-1 py-3 text-xs font-semibold text-white bg-indigo-500 hover:bg-indigo-600 rounded-xl shadow-glow-primary transition-all disabled:opacity-50"
                  >
                    {formLoading ? 'Logging...' : 'Confirm'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
