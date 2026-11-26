import React, { useState } from 'react';
import api from '../services/api';
import { motion } from 'framer-motion';
import { Play, BarChart3, TrendingUp, DollarSign, Award, AlertTriangle, Target, Loader2 } from 'lucide-react';

interface BacktestResult {
  strategyType: string;
  coinId: string;
  startCapital: number;
  finalCapital: number;
  metrics: {
    totalTrades: number; winningTrades: number; losingTrades: number; winRate: number;
    totalPnL: number; totalPnLPct: number; profitFactor: number; sharpeRatio: number;
    maxDrawdown: number; maxDrawdownPct: number; avgHoldingPeriodHours: number; expectancy: number;
  };
  trades: Array<{ side: string; entryPrice: number; exitPrice: number; pnl: number; pnlPct: number; reason: string; entryTime: string; exitTime: string }>;
  equityCurve: Array<{ timestamp: number; equity: number }>;
  buyAndHoldReturn: number;
  outperformance: number;
}

interface EntryPlan {
  currentPrice: number; action: 'BUY_ZONE' | 'SCALE_IN' | 'WAIT'; confidence: number;
  entryZone: { low: number; high: number }; stopLoss: number; takeProfit: number; riskReward: number;
  reasons: string[];
}

const STRATEGIES = [
  { value: 'dca_advanced', label: 'Advanced DCA', desc: 'RSI-filtered dollar cost averaging' },
  { value: 'grid_smart', label: 'Smart Grid', desc: 'Volatility-adaptive grid trading' },
  { value: 'momentum', label: 'Momentum', desc: 'EMA crossover + ADX trend following' },
  { value: 'mean_reversion', label: 'Mean Reversion', desc: 'Bollinger Band bounce + Z-score' },
  { value: 'scalping', label: 'Scalping', desc: 'VWAP deviation micro-trades' },
  { value: 'arbitrage', label: 'Arbitrage', desc: 'Cross-exchange price difference capture' },
];

const COINS = [
  { id: 'bitcoin', symbol: 'BTC' }, { id: 'ethereum', symbol: 'ETH' }, { id: 'solana', symbol: 'SOL' },
  { id: 'binancecoin', symbol: 'BNB' }, { id: 'ripple', symbol: 'XRP' },
];

export const BacktestPage: React.FC = () => {
  const [strategy, setStrategy] = useState('dca_advanced');
  const [coinId, setCoinId] = useState('bitcoin');
  const [startCapital, setStartCapital] = useState(10000);
  const [days, setDays] = useState(90);
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [entryPlan, setEntryPlan] = useState<EntryPlan | null>(null);
  const [entryLoading, setEntryLoading] = useState(false);

  const getEntryPlan = async () => {
    setEntryLoading(true);
    try {
      const { data } = await api.get(`/ai/entry/${coinId}`);
      setEntryPlan(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Entry analysis is temporarily unavailable.');
    } finally { setEntryLoading(false); }
  };

  const runBacktest = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const coin = COINS.find(c => c.id === coinId);
      const { data } = await api.post('/backtest', {
        strategyType: strategy,
        coinId,
        symbol: coin?.symbol || 'BTC',
        startCapital,
        days,
      });
      setResult(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Backtest failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatMoney = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatPct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-purple-500/10 rounded-xl border border-purple-500/20">
          <BarChart3 className="w-5 h-5 text-purple-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Strategy Backtesting</h1>
          <p className="text-sm text-zinc-500">Test trading strategies against historical market data</p>
        </div>
      </div>

      {/* Config Panel */}
      <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-6 backdrop-blur-xl">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {/* Strategy */}
          <div className="md:col-span-2">
            <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Strategy</label>
            <select
              value={strategy}
              onChange={e => setStrategy(e.target.value)}
              className="w-full bg-zinc-800 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:border-indigo-500 outline-none transition-colors"
            >
              {STRATEGIES.map(s => (
                <option key={s.value} value={s.value}>{s.label} — {s.desc}</option>
              ))}
            </select>
          </div>

          {/* Coin */}
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Asset</label>
            <select
              value={coinId}
              onChange={e => setCoinId(e.target.value)}
              className="w-full bg-zinc-800 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:border-indigo-500 outline-none transition-colors"
            >
              {COINS.map(c => <option key={c.id} value={c.id}>{c.symbol}</option>)}
            </select>
          </div>

          {/* Capital */}
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Capital (USD)</label>
            <input
              type="number"
              value={startCapital}
              onChange={e => setStartCapital(Number(e.target.value))}
              className="w-full bg-zinc-800 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:border-indigo-500 outline-none transition-colors"
              min={100}
            />
          </div>

          {/* Days */}
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Period (days)</label>
            <select
              value={days}
              onChange={e => setDays(Number(e.target.value))}
              className="w-full bg-zinc-800 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:border-indigo-500 outline-none transition-colors"
            >
              <option value={30}>30 days</option>
              <option value={60}>60 days</option>
              <option value={90}>90 days</option>
              <option value={180}>180 days</option>
              <option value={365}>1 year</option>
            </select>
          </div>
        </div>

        <button
          onClick={runBacktest}
          disabled={loading}
          className="mt-4 flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-purple-500 hover:to-indigo-500 transition-all disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          {loading ? 'Running Backtest...' : 'Run Backtest'}
        </button>

        {error && <p className="mt-3 text-sm text-rose-400 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" />{error}</p>}
      </div>

      <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-6 backdrop-blur-xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div><h2 className="text-base font-bold text-white">AI Entry Planner</h2><p className="text-xs text-zinc-500 mt-1">Uses RSI, trend, MACD, Bollinger Bands and ATR to identify a risk-defined entry zone for the selected asset.</p></div>
          <button onClick={getEntryPlan} disabled={entryLoading} className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-xs font-semibold text-white rounded-xl disabled:opacity-50">{entryLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Target className="w-4 h-4" />}{entryLoading ? 'Analyzing…' : `Analyze ${COINS.find(c => c.id === coinId)?.symbol || 'asset'} entry`}</button>
        </div>
        {entryPlan && <div className="mt-5 grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          <div className="rounded-xl bg-white/5 p-3"><span className="block text-zinc-500">Signal</span><b className={entryPlan.action === 'WAIT' ? 'text-amber-400' : 'text-emerald-400'}>{entryPlan.action.replace('_', ' ')}</b></div>
          <div className="rounded-xl bg-white/5 p-3"><span className="block text-zinc-500">Entry zone</span><b className="text-white">{formatMoney(entryPlan.entryZone.low)}–{formatMoney(entryPlan.entryZone.high)}</b></div>
          <div className="rounded-xl bg-white/5 p-3"><span className="block text-zinc-500">Stop loss</span><b className="text-rose-400">{formatMoney(entryPlan.stopLoss)}</b></div>
          <div className="rounded-xl bg-white/5 p-3"><span className="block text-zinc-500">Target</span><b className="text-emerald-400">{formatMoney(entryPlan.takeProfit)}</b></div>
          <div className="rounded-xl bg-white/5 p-3"><span className="block text-zinc-500">Confidence / R:R</span><b className="text-white">{entryPlan.confidence}% / {entryPlan.riskReward.toFixed(1)}x</b></div>
          <p className="col-span-full text-zinc-500">{entryPlan.reasons.join(' · ')}. Informational only—not a guaranteed or personalized trade recommendation.</p>
        </div>}
      </div>

      {/* Results */}
      {result && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {[
              { label: 'Final Capital', value: formatMoney(result.finalCapital), icon: DollarSign, color: result.metrics.totalPnL >= 0 ? 'text-emerald-400' : 'text-rose-400' },
              { label: 'Total Return', value: formatPct(result.metrics.totalPnLPct), icon: TrendingUp, color: result.metrics.totalPnLPct >= 0 ? 'text-emerald-400' : 'text-rose-400' },
              { label: 'Win Rate', value: `${(result.metrics.winRate * 100).toFixed(1)}%`, icon: Award, color: result.metrics.winRate >= 0.5 ? 'text-emerald-400' : 'text-rose-400' },
              { label: 'Trades', value: result.metrics.totalTrades.toString(), icon: BarChart3, color: 'text-indigo-400' },
              { label: 'Sharpe Ratio', value: result.metrics.sharpeRatio.toFixed(2), icon: Target, color: result.metrics.sharpeRatio >= 1 ? 'text-emerald-400' : 'text-amber-400' },
              { label: 'Max Drawdown', value: formatPct(-result.metrics.maxDrawdownPct), icon: AlertTriangle, color: 'text-rose-400' },
            ].map((metric, i) => (
              <motion.div key={metric.label} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }}
                className="bg-zinc-900/50 border border-white/5 rounded-xl p-4 backdrop-blur-xl"
              >
                <metric.icon className={`w-4 h-4 ${metric.color} mb-2`} />
                <p className={`text-lg font-bold ${metric.color}`}>{metric.value}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{metric.label}</p>
              </motion.div>
            ))}
          </div>

          {/* Buy & Hold Comparison */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-6 backdrop-blur-xl">
            <h3 className="text-sm font-semibold text-zinc-400 mb-4">Strategy vs Buy & Hold</h3>
            <div className="grid grid-cols-3 gap-6 text-center">
              <div>
                <p className={`text-2xl font-bold ${result.metrics.totalPnLPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{formatPct(result.metrics.totalPnLPct)}</p>
                <p className="text-xs text-zinc-500 mt-1">Strategy Return</p>
              </div>
              <div>
                <p className={`text-2xl font-bold ${result.buyAndHoldReturn >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{formatPct(result.buyAndHoldReturn)}</p>
                <p className="text-xs text-zinc-500 mt-1">Buy & Hold</p>
              </div>
              <div>
                <p className={`text-2xl font-bold ${result.outperformance >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{formatPct(result.outperformance)}</p>
                <p className="text-xs text-zinc-500 mt-1">Outperformance</p>
              </div>
            </div>
          </div>

          {/* Trade History Table */}
          {result.trades.length > 0 && (
            <div className="bg-zinc-900/50 border border-white/5 rounded-2xl overflow-hidden backdrop-blur-xl">
              <div className="p-4 border-b border-white/5">
                <h3 className="text-sm font-semibold text-white">Trade History ({result.trades.length} trades)</h3>
              </div>
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="text-zinc-500 border-b border-white/5 sticky top-0 bg-zinc-900">
                    <tr>
                      <th className="text-left px-4 py-2">Side</th>
                      <th className="text-right px-4 py-2">Entry</th>
                      <th className="text-right px-4 py-2">Exit</th>
                      <th className="text-right px-4 py-2">PnL</th>
                      <th className="text-right px-4 py-2">PnL %</th>
                      <th className="text-left px-4 py-2">Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.trades.map((trade, i) => (
                      <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                        <td className={`px-4 py-2 font-semibold ${trade.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}`}>{trade.side}</td>
                        <td className="px-4 py-2 text-right text-zinc-300">${trade.entryPrice.toLocaleString()}</td>
                        <td className="px-4 py-2 text-right text-zinc-300">${trade.exitPrice.toLocaleString()}</td>
                        <td className={`px-4 py-2 text-right font-medium ${trade.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{formatMoney(trade.pnl)}</td>
                        <td className={`px-4 py-2 text-right ${trade.pnlPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{formatPct(trade.pnlPct)}</td>
                        <td className="px-4 py-2 text-zinc-500 max-w-[200px] truncate">{trade.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default BacktestPage;
