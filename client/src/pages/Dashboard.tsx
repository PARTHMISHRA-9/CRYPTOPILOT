import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import api from '../services/api';
import type { ICoin } from '../types';
import { AIAdvisorPanel } from '../components/AIAdvisorPanel';
import { AIPredictionsWidget } from '../components/AIPredictionsWidget';
import { 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight,
  Wallet,
  AlertTriangle,
  Coins, 
  Briefcase, 
  Calendar,
  Layers,
  ArrowRight,
  Star,
  RefreshCw
} from 'lucide-react';

interface DashboardSummary {
  netWorth: number;
  portfolioValue: number;
  cashBalance: number;
  costBasis: number;
  unrealizedPnL: number;
  realizedPnL: number;
  netProfitLoss: number;
  returnPercentage: number;
  dayChangeUSD: number;
  dayChangePercent: number;
  activeAssets: number;
  topPerformer: { name: string; symbol: string; change24h: number } | null;
  recentTransactions: {
    id: string;
    type: 'buy' | 'sell' | 'deposit' | 'withdraw';
    name: string;
    symbol: string;
    quantity: number;
    price: number;
    total: number;
    createdAt: string;
  }[];
  market: { source: string; updatedAt: number | null; stale: boolean; error: string | null };
}

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { format } = useCurrency();

  // Live dashboard summary computed on the server from the user's ledger + live prices
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  // Watchlist & Holdings live states
  const [watchedCoins, setWatchedCoins] = useState<ICoin[]>([]);
  const [holdingsData, setHoldingsData] = useState<{ name: string; symbol: string; value: number }[]>([]);
  const [loadingWatchlist, setLoadingWatchlist] = useState(true);
  const [refreshingWatchlist, setRefreshingWatchlist] = useState(false);

  const fetchDashboardData = async (silent = false) => {
    if (!silent) setLoadingWatchlist(true);
    else setRefreshingWatchlist(true);

    try {
      const [watchlistRes, marketRes, portfolioRes, summaryRes] = await Promise.all([
        api.get('/watchlist'),
        api.get('/market'),
        api.get('/portfolio'),
        api.get('/analytics/dashboard')
      ]);
      setSummary(summaryRes.data);
      setSummaryError(null);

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

    } catch (err: any) {
      console.error('Error fetching dashboard database information:', err);
      setSummaryError(err?.response?.data?.message || 'Could not load live dashboard data. The market provider may be rate-limited.');
    } finally {
      setLoadingWatchlist(false);
      setRefreshingWatchlist(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // keep the dashboard live: silent refresh every 60s
    const timer = setInterval(() => fetchDashboardData(true), 60000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const pnl = summary?.netProfitLoss ?? 0;
  const pnlPositive = pnl >= 0;
  const returnPct = summary?.returnPercentage ?? 0;
  const top = summary?.topPerformer ?? null;
  const marketOk = !!summary && !summary.market.error && summary.market.source !== 'none';

  const summaryCards = [
    {
      title: 'Active Assets',
      value: summary ? `${summary.activeAssets} Holding${summary.activeAssets === 1 ? '' : 's'}` : '—',
      subtitle: summary
        ? summary.activeAssets > 0
          ? `Invested: ${format(summary.portfolioValue)}`
          : 'No positions yet — place your first trade'
        : 'Loading…',
      icon: Coins,
      color: 'text-indigo-400 bg-indigo-500/10'
    },
    {
      title: 'Top Performer (24h)',
      value: top ? `${top.name} (${top.symbol})` : '—',
      subtitle: top
        ? `${top.change24h >= 0 ? '+' : ''}${top.change24h.toFixed(2)}% in the last 24h`
        : 'Hold an asset to see its 24h move',
      icon: TrendingUp,
      color: top && top.change24h < 0 ? 'text-danger bg-danger/10' : 'text-success bg-success/10'
    },
    {
      title: 'Market Feed',
      value: marketOk ? 'Live' : summary ? 'Degraded' : '—',
      subtitle: marketOk
        ? `${summary!.market.source} · updated ${new Date(summary!.market.updatedAt!).toLocaleTimeString()}`
        : summary?.market.error || 'Waiting for data…',
      icon: Layers,
      color: marketOk ? 'text-indigo-400 bg-indigo-500/10' : 'text-amber-400 bg-amber-500/10'
    }
  ];

  const activityLabel = (t: string) =>
    t === 'buy' ? 'Bought' : t === 'sell' ? 'Sold' : t === 'deposit' ? 'Deposited' : 'Withdrew';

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

      {summaryError && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Live data unavailable</p>
            <p className="text-amber-300/80">{summaryError}</p>
          </div>
          <button onClick={() => fetchDashboardData()} className="font-semibold underline underline-offset-2 hover:text-amber-200">
            Retry
          </button>
        </div>
      )}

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
                {summary ? format(summary.netWorth) : '—'}
              </span>
              <span className="text-sm font-semibold text-text-secondary">Net Worth</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 mt-6 text-xs">
            <div>
              <p className="text-[10px] uppercase font-bold text-text-muted tracking-wider flex items-center gap-1"><Wallet className="h-3 w-3" />Cash</p>
              <p className="mt-1 font-bold text-text-primary">{summary ? format(summary.cashBalance) : '—'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-text-muted tracking-wider">Invested</p>
              <p className="mt-1 font-bold text-text-primary">{summary ? format(summary.portfolioValue) : '—'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-text-muted tracking-wider">24h Change</p>
              <p className={`mt-1 font-bold ${(summary?.dayChangeUSD ?? 0) >= 0 ? 'text-success' : 'text-danger'}`}>
                {summary ? `${summary.dayChangeUSD >= 0 ? '+' : '-'}${format(Math.abs(summary.dayChangeUSD))} (${summary.dayChangePercent.toFixed(2)}%)` : '—'}
              </p>
            </div>
          </div>
          <div className="border-t border-border/60 pt-6 mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div>
                <p className="text-[10px] uppercase font-bold text-text-muted tracking-wider">Net Profit/Loss</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className={`p-1 rounded-lg ${pnlPositive ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>
                    {pnlPositive ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                  </span>
                  <span className={`text-sm font-bold ${pnlPositive ? 'text-success' : 'text-danger'}`}>
                    {summary ? `${pnlPositive ? '+' : '-'}${format(Math.abs(pnl))}` : '—'}
                  </span>
                </div>
              </div>
              <div className="h-8 w-px bg-border"></div>
              <div>
                <p className="text-[10px] uppercase font-bold text-text-muted tracking-wider">Total Returns</p>
                <span className={`text-sm font-bold mt-1 block ${returnPct >= 0 ? 'text-success' : 'text-danger'}`}>
                  {summary ? `${returnPct >= 0 ? '+' : ''}${returnPct.toFixed(2)}%` : '—'}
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
              <p className="text-xs text-text-secondary mt-0.5">Your latest trades and deposits from the ledger.</p>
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
                {!summary || summary.recentTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-text-muted">
                      {summary ? (
                        <>No transactions yet. <Link to="/trade" className="text-indigo-400 font-semibold hover:text-indigo-300">Place your first trade &rarr;</Link></>
                      ) : 'Loading ledger…'}
                    </td>
                  </tr>
                ) : (
                  summary.recentTransactions.map((act) => (
                    <tr key={act.id} className="hover:bg-white/[0.01] transition-colors">
                      <td className="py-4 px-4 font-semibold text-text-primary">
                        <div className="flex items-center gap-3">
                          <span className={`p-1.5 rounded-lg text-xs ${act.type === 'buy' ? 'bg-success/10 text-success' : act.type === 'sell' ? 'bg-danger/10 text-danger' : 'bg-indigo-500/10 text-indigo-400'}`}>
                            {act.type === 'sell' || act.type === 'withdraw' ? <ArrowDownRight className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                          </span>
                          <div>
                            <span>{activityLabel(act.type)} {act.name}</span>
                            <span className="block text-[10px] font-bold text-text-muted mt-0.5">
                              {new Date(act.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-text-secondary font-medium">
                        {act.quantity.toLocaleString('en-US', { maximumFractionDigits: 6 })} {act.symbol}
                      </td>
                      <td className="py-4 px-4 text-text-primary font-semibold">{format(act.total)}</td>
                      <td className="py-4 px-4 text-right">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-success/10 text-success border border-success/20">
                          Completed
                        </span>
                      </td>
                    </tr>
                  ))
                )}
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
