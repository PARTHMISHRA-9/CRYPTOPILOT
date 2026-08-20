import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { PerformanceChart } from '../components/PerformanceChart';
import { AIRebalancerModal } from '../components/AIRebalancerModal';
import { 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight, 
  RefreshCw, 
  AlertCircle,
  Briefcase,
  PieChart,
  Layers,
  Award,
  Sparkles
} from 'lucide-react';

interface PerformanceData {
  netWorth: number;
  currentPortfolioValue: number;
  cashBalance: number;
  startingCapital: number;
  netProfitLoss: number;
  returnPercentage: number;
  totalTrades: number;
  buyCount: number;
  sellCount: number;
  winRate: number;
  holdingDetails: {
    symbol: string;
    name: string;
    quantity: number;
    currentPrice: number;
    value: number;
  }[];
  performanceHistory: {
    date: string;
    value: number;
  }[];
}

export const Analytics: React.FC = () => {
  const { format } = useCurrency();
  const [data, setData] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [rebalanceModalOpen, setRebalanceModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const response = await api.get('/analytics/performance');
      setData(response.data);
    } catch (err: any) {
      console.error('Error loading analytics statistics:', err);
      setError(err.response?.data?.message || 'Failed to fetch performance analytics data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const isProfit = (data?.netProfitLoss || 0) >= 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">Performance Analytics & PnL</h2>
          <p className="text-sm text-text-secondary">
            Track historical net worth trajectories, profit margins, and trading win-rates.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setRebalanceModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-xs font-semibold text-white rounded-xl shadow-glow-primary transition-all active:scale-95"
          >
            <Sparkles className="h-4 w-4" />
            AI Rebalance Optimizer
          </button>

          <button
            onClick={() => loadAnalytics(true)}
            disabled={loading || refreshing}
            className="flex items-center gap-2 px-4 py-2.5 border border-border hover:border-border-hover bg-white/5 hover:bg-white/10 text-xs font-semibold text-text-secondary hover:text-text-primary rounded-xl transition-all disabled:opacity-40"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Analytics
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger animate-pulse">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold">Sync Error</h4>
            <p className="mt-0.5 text-xs opacity-90">{error}</p>
          </div>
        </div>
      )}

      {/* METRIC HIGHLIGHTS CARDS */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-28 bg-white/[0.03] rounded-3xl shimmer"></div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* NET WORTH */}
          <div className="glass-panel rounded-3xl p-6 shadow-glass-sm flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-medium text-text-secondary">Total Net Worth</span>
              <p className="text-2xl font-bold text-text-primary">{format(data?.netWorth || 0)}</p>
              <p className="text-[10px] text-text-muted">Portfolio + Cash Reserve</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-indigo-500/10 text-indigo-400">
              <Briefcase className="h-5.5 w-5.5" />
            </div>
          </div>

          {/* NET PNL */}
          <div className="glass-panel rounded-3xl p-6 shadow-glass-sm flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-medium text-text-secondary">All-Time Net PnL</span>
              <p className={`text-2xl font-bold flex items-center gap-1 ${isProfit ? 'text-success' : 'text-danger'}`}>
                {isProfit ? '+' : ''}{format(data?.netProfitLoss || 0)}
              </p>
              <p className="text-[10px] text-text-muted">Vs Starting ${data?.startingCapital.toLocaleString()}</p>
            </div>
            <div className={`p-3.5 rounded-2xl ${isProfit ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>
              {isProfit ? <ArrowUpRight className="h-5.5 w-5.5" /> : <ArrowDownRight className="h-5.5 w-5.5" />}
            </div>
          </div>

          {/* RETURN % */}
          <div className="glass-panel rounded-3xl p-6 shadow-glass-sm flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-medium text-text-secondary">Total Return %</span>
              <p className={`text-2xl font-bold ${isProfit ? 'text-success' : 'text-danger'}`}>
                {isProfit ? '+' : ''}{data?.returnPercentage.toFixed(2)}%
              </p>
              <p className="text-[10px] text-text-muted">Percentage Yield</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-indigo-500/10 text-indigo-400">
              <TrendingUp className="h-5.5 w-5.5" />
            </div>
          </div>

          {/* WIN RATE */}
          <div className="glass-panel rounded-3xl p-6 shadow-glass-sm flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-medium text-text-secondary">Trading Win Rate</span>
              <p className="text-2xl font-bold text-text-primary">{data?.winRate}%</p>
              <p className="text-[10px] text-text-muted">{data?.totalTrades} Total Orders</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-indigo-500/10 text-indigo-400">
              <Award className="h-5.5 w-5.5" />
            </div>
          </div>
        </div>
      )}

      {/* PERFORMANCE CHART CONTAINER */}
      <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md overflow-hidden">
        <h3 className="text-base font-semibold text-text-primary mb-6 pb-4 border-b border-border/40 flex items-center gap-2">
          <TrendingUp className="h-4.5 w-4.5 text-indigo-400" />
          30-Day Valuation Trajectory Curve
        </h3>

        {loading ? (
          <div className="h-64 bg-white/[0.03] rounded-2xl shimmer flex items-center justify-center text-text-muted text-xs">
            Loading performance data points...
          </div>
        ) : (
          <PerformanceChart data={data?.performanceHistory || []} />
        )}
      </div>

      {/* ASSET WEIGHTS & TRADE STATS SIDE-BY-SIDE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ASSET BREAKDOWN (Col span 2) */}
        <div className="lg:col-span-2 glass-panel rounded-3xl p-6 shadow-glass-md overflow-hidden">
          <h3 className="text-base font-semibold text-text-primary mb-4 pb-4 border-b border-border/40 flex items-center gap-2">
            <PieChart className="h-4.5 w-4.5 text-indigo-400" />
            Asset Allocation Metrics
          </h3>

          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, idx) => (
                <div key={idx} className="h-10 bg-white/[0.03] rounded-xl shimmer"></div>
              ))}
            </div>
          ) : (data?.holdingDetails.length || 0) === 0 ? (
            <div className="text-center py-10 text-text-muted text-xs">
              No holdings recorded for performance breakdown.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-[10px] font-bold uppercase tracking-widest text-text-muted">
                    <th className="py-3 px-4">Asset</th>
                    <th className="py-3 px-4">Holding Quantity</th>
                    <th className="py-3 px-4">Live Rate</th>
                    <th className="py-3 px-4 text-right">Valuation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40 text-xs">
                  {data?.holdingDetails.map((h, idx) => (
                    <tr key={idx} className="hover:bg-white/[0.01] transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-text-primary">
                        {h.name} ({h.symbol.toUpperCase()})
                      </td>
                      <td className="py-3.5 px-4 text-text-secondary">{h.quantity.toLocaleString()}</td>
                      <td className="py-3.5 px-4 text-text-primary">{format(h.currentPrice)}</td>
                      <td className="py-3.5 px-4 font-bold text-text-primary text-right">{format(h.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* TRADE STATS BREAKDOWN (Col span 1) */}
        <div className="glass-panel rounded-3xl p-6 shadow-glass-md flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-text-primary mb-4 pb-4 border-b border-border/40 flex items-center gap-2">
              <Layers className="h-4.5 w-4.5 text-indigo-400" />
              Order Statistics
            </h3>

            <div className="space-y-4 text-xs">
              <div className="flex justify-between p-3 rounded-xl bg-[#121216]/50 border border-border">
                <span className="text-text-secondary">Starting Baseline Capital</span>
                <span className="font-semibold text-text-primary">${data?.startingCapital.toLocaleString()} USD</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#121216]/50 border border-border">
                <span className="text-text-secondary">Simulated Cash Balance</span>
                <span className="font-semibold text-text-primary">{format(data?.cashBalance || 0)}</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#121216]/50 border border-border">
                <span className="text-text-secondary">Active Crypto Holdings</span>
                <span className="font-semibold text-text-primary">{format(data?.currentPortfolioValue || 0)}</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#121216]/50 border border-border">
                <span className="text-text-secondary">Total Orders Executed</span>
                <span className="font-semibold text-text-primary">{data?.totalTrades} (BUY: {data?.buyCount}, SELL: {data?.sellCount})</span>
              </div>
            </div>
          </div>

          <div className="border-t border-border/40 pt-4 mt-6 text-[10px] text-text-muted">
            <span>Historical analytics generated at: {new Date().toLocaleTimeString()}</span>
          </div>
        </div>
      </div>

      {/* AI REBALANCER MODAL */}
      <AIRebalancerModal
        isOpen={rebalanceModalOpen}
        onClose={() => setRebalanceModalOpen(false)}
        onSuccess={() => loadAnalytics(true)}
      />
    </div>
  );
};
