import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import type { ICoin } from '../types';
import { AIAdvisorPanel } from '../components/AIAdvisorPanel';
import { AIPredictionsWidget } from '../components/AIPredictionsWidget';
import { 
  TrendingUp, 
  ArrowUpRight, 
  Coins, 
  Briefcase, 
  Calendar,
  Layers,
  ArrowRight,
  Star,
  RefreshCw
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Mock dashboard stats
  const totalValue = 124582.40;
  const totalProfitLoss = 12450.25;
  const percentageChange = 11.12;

  // Watchlist & Holdings live states
  const [watchedCoins, setWatchedCoins] = useState<ICoin[]>([]);
  const [holdingsData, setHoldingsData] = useState<{ name: string; symbol: string; value: number }[]>([]);
  const [loadingWatchlist, setLoadingWatchlist] = useState(true);
  const [refreshingWatchlist, setRefreshingWatchlist] = useState(false);

  const fetchDashboardData = async (silent = false) => {
    if (!silent) setLoadingWatchlist(true);
    else setRefreshingWatchlist(true);

    try {
      const [watchlistRes, marketRes, portfolioRes] = await Promise.all([
        api.get('/watchlist'),
        api.get('/market'),
        api.get('/portfolio')
      ]);

      // Parse watchlists
      const watchedIds = watchlistRes.data.map((item: any) => item.coinId);
      const matched = marketRes.data.filter((coin: ICoin) => watchedIds.includes(coin.id));
      setWatchedCoins(matched);

      // Parse holdings weights for AI advisor
      const mappedHoldings = portfolioRes.data.map((h: any) => {
        const coin = marketRes.data.find((c: ICoin) => c.id === h.coinId);
        const price = coin?.current_price || 0;
        return {
          name: h.name,
          symbol: h.symbol,
          value: h.quantity * price
        };
      });
      setHoldingsData(mappedHoldings);

    } catch (err) {
      console.error('Error fetching dashboard database information:', err);
    } finally {
      setLoadingWatchlist(false);
      setRefreshingWatchlist(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRemoveWatchlist = async (e: React.MouseEvent, coinId: string) => {
    e.stopPropagation(); // Prevent navigation
    try {
      await api.post('/watchlist/toggle', { coinId });
      // Filter out of current state
      setWatchedCoins(prev => prev.filter(c => c.id !== coinId));
    } catch (err) {
      console.error('Error removing from watchlist:', err);
    }
  };

  // Mock summary metrics
  const summaryCards = [
    {
      title: 'Active Assets',
      value: '4 Holdings',
      subtitle: 'Spread across L1s & stables',
      icon: Coins,
      color: 'text-indigo-400 bg-indigo-500/10'
    },
    {
      title: 'Top Performer (24h)',
      value: 'Solana (SOL)',
      subtitle: '+8.45% outperformance',
      icon: TrendingUp,
      color: 'text-success bg-success/10'
    },
    {
      title: 'Ledger Health',
      value: '100% Synced',
      subtitle: 'Database connection secure',
      icon: Layers,
      color: 'text-indigo-400 bg-indigo-500/10'
    }
  ];

  // Mock recent transactions activity list
  const recentActivities = [
    {
      id: 1,
      type: 'buy',
      coin: 'Bitcoin',
      symbol: 'BTC',
      quantity: '0.45',
      amount: '$42,520',
      date: 'Today, 09:12 AM',
      status: 'Completed'
    },
    {
      id: 2,
      type: 'buy',
      coin: 'Ethereum',
      symbol: 'ETH',
      quantity: '2.50',
      amount: '$8,750',
      date: 'Yesterday, 04:30 PM',
      status: 'Completed'
    },
    {
      id: 3,
      type: 'sell',
      coin: 'Solana',
      symbol: 'SOL',
      quantity: '15.00',
      amount: '$2,100',
      date: '14 July 2026',
      status: 'Completed'
    },
    {
      id: 4,
      type: 'deposit',
      coin: 'Tether',
      symbol: 'USDT',
      quantity: '5,000.00',
      amount: '$5,000',
      date: '10 July 2026',
      status: 'Completed'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">
            Welcome back, {user?.name.split(' ')[0]}
          </h2>
          <p className="text-sm text-text-secondary">
            Here's a breakdown of your digital asset custody terminal.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-text-secondary bg-[#121216]/50 border border-border px-3.5 py-2 rounded-xl">
          <Calendar className="h-4 w-4 text-text-muted" />
          <span>Terminal loaded at {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      {/* CORE FINANCIALS BAR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* TOTAL PORTFOLIO VALUE */}
        <div className="lg:col-span-2 glass-panel rounded-3xl p-8 relative overflow-hidden shadow-glass-md flex flex-col justify-between">
          <div className="absolute top-[-30px] right-[-30px] w-60 h-60 rounded-full bg-indigo-500/5 blur-[80px] pointer-events-none"></div>
          <div>
            <div className="flex items-center gap-2 text-text-secondary mb-3">
              <Briefcase className="h-4.5 w-4.5 text-text-muted" />
              <span className="text-xs font-semibold uppercase tracking-wider">Total Portfolio Value</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl md:text-5xl font-bold tracking-tight text-text-primary">
                ${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-sm font-semibold text-text-secondary">USD</span>
            </div>
          </div>
          <div className="border-t border-border/60 pt-6 mt-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div>
                <p className="text-[10px] uppercase font-bold text-text-muted tracking-wider">Net Profit/Loss</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="p-1 rounded-lg bg-success/10 text-success">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-sm font-bold text-success">
                    +${totalProfitLoss.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
              <div className="h-8 w-px bg-border"></div>
              <div>
                <p className="text-[10px] uppercase font-bold text-text-muted tracking-wider">Total Returns</p>
                <span className="text-sm font-bold text-success mt-1 block">
                  +{percentageChange}%
                </span>
              </div>
            </div>
            <Link 
              to="/portfolio" 
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              Manage Ledger
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* AI ADVISOR ROBO GAUGES */}
        <AIAdvisorPanel holdings={holdingsData} />
      </div>

      {/* QUICK SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {summaryCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div key={idx} className="glass-panel rounded-2xl p-6 shadow-glass-sm flex items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-text-secondary">{card.title}</p>
                <p className="text-lg font-bold text-text-primary">{card.value}</p>
                <p className="text-[11px] text-text-muted">{card.subtitle}</p>
              </div>
              <div className={`p-3 rounded-xl shrink-0 ${card.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* BOTTOM SECTION: RECENT ACTIVITY & WATCHLIST SIDE-BY-SIDE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* RECENT ACTIVITIES */}
        <div className="lg:col-span-2 glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md">
          <div className="flex items-center justify-between border-b border-border/60 pb-5 mb-6">
            <div>
              <h3 className="text-base font-semibold text-text-primary">Recent Terminal Activity</h3>
              <p className="text-xs text-text-secondary mt-0.5">Summary of mock transactions logged in session.</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-[10px] font-bold uppercase tracking-widest text-text-muted">
                  <th className="py-3 px-4">Transaction</th>
                  <th className="py-3 px-4">Quantity</th>
                  <th className="py-3 px-4">Value</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 text-xs">
                {recentActivities.map((act) => (
                  <tr key={act.id} className="hover:bg-white/[0.01] transition-colors">
                    <td className="py-4 px-4 font-semibold text-text-primary">
                      <div className="flex items-center gap-3">
                        <span className={`p-1.5 rounded-lg text-xs ${act.type === 'buy' ? 'bg-success/10 text-success' : act.type === 'sell' ? 'bg-danger/10 text-danger' : 'bg-indigo-500/10 text-indigo-400'}`}>
                          <ArrowUpRight className="h-4 w-4" />
                        </span>
                        <div>
                          <span>{act.type === 'buy' ? 'Bought' : act.type === 'sell' ? 'Sold' : 'Deposited'} {act.coin}</span>
                          <span className="block text-[10px] font-bold text-text-muted mt-0.5">{act.symbol}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-text-secondary font-medium">{act.quantity} {act.symbol}</td>
                    <td className="py-4 px-4 text-text-primary font-semibold">{act.amount}</td>
                    <td className="py-4 px-4 text-right">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-success/10 text-success border border-success/20">
                        {act.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* WATCHLIST QUICK PANEL */}
        <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md flex flex-col">
          <div className="flex items-center justify-between border-b border-border/60 pb-5 mb-6">
            <div>
              <h3 className="text-base font-semibold text-text-primary">Watchlist Quick-View</h3>
              <p className="text-xs text-text-secondary mt-0.5">Asset tickers monitored on database.</p>
            </div>
            <button
              onClick={() => fetchDashboardData(true)}
              disabled={loadingWatchlist || refreshingWatchlist}
              className="p-1.5 border border-border bg-white/5 hover:bg-white/10 rounded-lg text-text-secondary hover:text-text-primary transition-all disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshingWatchlist ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[320px] pr-1">
            {loadingWatchlist ? (
              <div className="space-y-3.5">
                {[...Array(3)].map((_, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2 border-b border-border/20">
                    <div className="flex items-center gap-2 w-1/2">
                      <div className="h-7 w-7 rounded-full bg-white/[0.03] shimmer shrink-0"></div>
                      <div className="h-3 w-2/3 bg-white/[0.03] rounded shimmer"></div>
                    </div>
                    <div className="h-3 w-16 bg-white/[0.03] rounded shimmer"></div>
                  </div>
                ))}
              </div>
            ) : watchedCoins.length === 0 ? (
              <div className="text-center py-10 text-text-muted flex flex-col items-center justify-center h-full">
                <Star className="h-8 w-8 text-text-muted/40 mb-2.5" />
                <p className="text-xs">No watched assets yet.</p>
                <Link to="/market" className="text-[10px] text-indigo-400 font-semibold hover:text-indigo-300 mt-1">
                  Browse Market Tickers &rarr;
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {watchedCoins.map((coin) => {
                  const isPositive = coin.price_change_percentage_24h >= 0;
                  return (
                    <div
                      key={coin.id}
                      onClick={() => navigate(`/market/${coin.id}`, { state: { coin } })}
                      className="flex items-center justify-between p-2.5 rounded-xl hover:bg-white/[0.02] cursor-pointer border border-transparent hover:border-border/30 transition-all duration-300 group"
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <img src={coin.image} alt={coin.name} className="h-7 w-7 rounded-full bg-zinc-800 shrink-0" />
                        <div className="overflow-hidden">
                          <span className="text-xs font-semibold text-text-primary block truncate group-hover:text-indigo-300 transition-colors">{coin.name}</span>
                          <span className="text-[9px] uppercase font-bold text-text-muted tracking-wider">{coin.symbol}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <span className="text-xs font-bold text-text-primary block">
                            ${coin.current_price.toLocaleString('en-US', {
                              minimumFractionDigits: coin.current_price < 1 ? 4 : 2,
                              maximumFractionDigits: coin.current_price < 1 ? 6 : 2
                            })}
                          </span>
                          <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${isPositive ? 'text-success' : 'text-danger'}`}>
                            {isPositive ? '+' : ''}{coin.price_change_percentage_24h?.toFixed(2)}%
                          </span>
                        </div>

                        <button
                          onClick={(e) => handleRemoveWatchlist(e, coin.id)}
                          className="text-amber-400 hover:text-text-muted p-1 hover:bg-white/5 rounded transition-all"
                          title="Unwatch"
                        >
                          <Star className="h-4 w-4 fill-amber-400" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI TECHNICAL INDICATORS & 7-DAY FORECASTS */}
      <AIPredictionsWidget />
    </div>
  );
};
