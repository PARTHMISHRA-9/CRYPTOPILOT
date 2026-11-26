import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useToast } from '../components/Toast';
import { useCurrency } from '../context/CurrencyContext';
import type { IBot, ICoin } from '../types';
import { Link } from 'react-router-dom';
import { 
  Bot, 
  Plus, 
  Play, 
  Pause, 
  Square, 
  Trash2, 
  RefreshCw, 
  AlertCircle,
  X,
  Cpu,
  DollarSign
  ,FlaskConical
} from 'lucide-react';

export const BotTrading: React.FC = () => {
  const { showToast } = useToast();
  const { format } = useCurrency();

  const [bots, setBots] = useState<IBot[]>([]);
  const [coins, setCoins] = useState<ICoin[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [type, setType] = useState('dca_advanced');
  const [selectedCoinId, setSelectedCoinId] = useState('');
  const [capital, setCapital] = useState('500');
  const [formLoading, setFormLoading] = useState(false);
  const [strategies, setStrategies] = useState([
    { type: 'dca_advanced', name: 'Advanced DCA', desc: 'RSI-filtered dollar cost averaging' },
    { type: 'grid_smart', name: 'Smart Grid', desc: 'Volatility-adaptive grid trading' },
    { type: 'momentum', name: 'Momentum', desc: 'EMA crossover + ADX trend following' },
    { type: 'mean_reversion', name: 'Mean Reversion', desc: 'Bollinger Band bounce + Z-score' },
    { type: 'scalping', name: 'Scalping', desc: 'VWAP deviation micro-trades' },
    { type: 'arbitrage', name: 'Arbitrage', desc: 'Cross-exchange price detection' },
  ]);

  const loadBotData = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);

    try {
      const [botsRes, marketRes, strategiesRes] = await Promise.all([
        api.get('/bots'),
        api.get('/market'),
        api.get('/bots/strategies'),
      ]);

      setBots(botsRes.data);
      setCoins(marketRes.data);
      setStrategies(strategiesRes.data);

      if (marketRes.data.length > 0 && !selectedCoinId) {
        setSelectedCoinId(marketRes.data[0].id);
      }
    } catch (err: any) {
      console.error('Error loading trading bots:', err);
      setError(err.response?.data?.message || 'Failed to sync trading bots.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBotData();
  }, []);

  const handleCreateBot = async (e: React.FormEvent) => {
    e.preventDefault();

    const selectedCoin = coins.find((c) => c.id === selectedCoinId);
    if (!selectedCoin) return;

    const numCapital = Number(capital);
    if (isNaN(numCapital) || numCapital < 10) {
      showToast('error', 'Invalid Capital', 'Minimum bot allocation is $10 USD.');
      return;
    }

    setFormLoading(true);

    try {
      const response = await api.post('/bots', {
        name: name || `${selectedCoin.symbol.toUpperCase()} ${type.toUpperCase()} Bot`,
        type,
        coinId: selectedCoin.id,
        symbol: selectedCoin.symbol,
        allocatedCapital: numCapital,
      });

      showToast('success', 'Bot Deployed', response.data.message);
      setName('');
      setCapital('500');
      setModalOpen(false);
      loadBotData(true);
    } catch (err: any) {
      showToast('error', 'Deployment Failed', err.response?.data?.message || 'Failed to deploy bot');
    } finally {
      setFormLoading(false);
    }
  };

  const handleToggleStatus = async (botId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'paused' : 'active';
    try {
      const response = await api.put(`/bots/${botId}/toggle`, { status: nextStatus });
      showToast('info', 'Status Updated', response.data.message);
      loadBotData(true);
    } catch (err: any) {
      showToast('error', 'Update Error', 'Failed to update bot state.');
    }
  };

  const handleStopBot = async (botId: string) => {
    try {
      const response = await api.put(`/bots/${botId}/toggle`, { status: 'stopped' });
      showToast('info', 'Bot Stopped', response.data.message);
      loadBotData(true);
    } catch (err: any) {
      showToast('error', 'Error', 'Failed to stop bot.');
    }
  };

  const handleExecuteBot = async (botId: string) => {
    try {
      const { data } = await api.post(`/bots/${botId}/execute`);
      showToast('info', 'Strategy Cycle Complete', data.message);
      loadBotData(true);
    } catch (err: any) {
      showToast('error', 'Execution Error', err.response?.data?.message || 'Could not run this strategy cycle.');
    }
  };

  const handleDeleteBot = async (botId: string) => {
    try {
      await api.delete(`/bots/${botId}`);
      showToast('success', 'Bot Removed', 'Bot configuration deleted.');
      loadBotData(true);
    } catch (err: any) {
      showToast('error', 'Error', 'Failed to remove bot.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">AI Trading Bot Engine</h2>
          <p className="text-sm text-text-secondary">
            Deploy 6 AI-powered strategies: Advanced DCA, Smart Grid, Momentum, Mean Reversion, Scalping & Arbitrage.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/backtest" className="flex items-center gap-2 px-3 py-2.5 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/10 text-xs font-semibold rounded-xl transition-all">
            <FlaskConical className="h-4 w-4" /> Backtest
          </Link>
          <button
            onClick={() => loadBotData(true)}
            className="flex items-center justify-center p-2.5 border border-border hover:border-border-hover bg-white/5 hover:bg-white/10 text-text-secondary hover:text-text-primary rounded-xl transition-all"
            title="Refresh Bots"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-xs font-semibold text-white rounded-xl shadow-glow-primary transition-all duration-300 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            Deploy Bot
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

      {/* BOTS GRID LIST */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, idx) => (
            <div key={idx} className="h-52 bg-white/[0.03] rounded-3xl shimmer"></div>
          ))}
        </div>
      ) : bots.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center shadow-glass-md flex flex-col items-center justify-center">
          <Cpu className="h-12 w-12 text-text-muted/40 mb-3" />
          <h3 className="text-sm font-semibold text-text-primary">No Active Trading Bots</h3>
          <p className="text-xs text-text-secondary mt-1 max-w-sm">
            Deploy an automated DCA or Grid trading bot to execute orders around the clock.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="mt-6 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-xs font-semibold text-white rounded-xl shadow-glow-primary transition-all"
          >
            Deploy Your First Bot
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {bots.map((b) => (
            <div key={b._id} className="glass-panel rounded-3xl p-6 shadow-glass-md flex flex-col justify-between relative overflow-hidden group">
              <div>
                <div className="flex items-center justify-between border-b border-border/40 pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-text-primary">{b.name}</h4>
                      <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">{b.symbol} &bull; {b.type.toUpperCase()}</span>
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                    b.status === 'active'
                      ? 'bg-success/10 text-success border-success/20'
                      : b.status === 'paused'
                      ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                      : 'bg-danger/10 text-danger border-danger/20'
                  }`}>
                    {b.status}
                  </span>
                </div>

                <div className="space-y-2.5 text-xs mb-6">
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Allocated Capital</span>
                    <span className="font-semibold text-text-primary">{format(b.allocatedCapital)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Yield Generated</span>
                    <span className="font-bold text-success">+{format(b.totalProfit)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border/40 pt-4">
                <div className="flex items-center gap-1.5">
                  {b.status !== 'stopped' && (
                    <button onClick={() => handleExecuteBot(b._id)} className="p-2 rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 transition-all" title="Run strategy cycle">
                      <Play className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {b.status !== 'stopped' && (
                    <button
                      onClick={() => handleToggleStatus(b._id, b.status)}
                      className={`p-2 rounded-xl border transition-all text-xs font-bold flex items-center gap-1 ${
                        b.status === 'active'
                          ? 'bg-amber-500/10 border-amber-500/20 text-amber-300 hover:bg-amber-500/20'
                          : 'bg-success/10 border-success/20 text-success hover:bg-success/20'
                      }`}
                      title={b.status === 'active' ? 'Pause Bot' : 'Resume Bot'}
                    >
                      {b.status === 'active' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    </button>
                  )}

                  {b.status !== 'stopped' && (
                    <button
                      onClick={() => handleStopBot(b._id)}
                      className="p-2 rounded-xl bg-danger/10 border border-danger/20 text-danger hover:bg-danger/20 transition-all"
                      title="Stop Bot & Return Funds"
                    >
                      <Square className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <button
                  onClick={() => handleDeleteBot(b._id)}
                  className="text-text-muted hover:text-danger p-2 rounded-xl hover:bg-white/5 transition-colors"
                  title="Delete Config"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* DEPLOY BOT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setModalOpen(false)}></div>

          <div className="relative w-full max-w-md bg-[#09090b] border border-border rounded-3xl shadow-2xl p-6 md:p-8 z-10 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 text-text-muted hover:text-text-primary"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Cpu className="h-5.5 w-5.5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-text-primary">Deploy Automated Bot</h3>
                <p className="text-xs text-text-secondary">Choose a strategy, market and paper-trading allocation</p>
              </div>
            </div>

            <form onSubmit={handleCreateBot} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  Bot Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. BTC DCA Accumulator"
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-4 text-sm text-text-primary focus:outline-none focus:border-indigo-500/50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  AI Strategy
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-3.5 text-sm text-text-primary focus:outline-none focus:border-indigo-500/50"
                >
                  {strategies.map((s) => (
                    <option key={s.type} value={s.type} className="bg-background">
                      {s.name} — {s.desc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  Select Target Coin
                </label>
                <select
                  value={selectedCoinId}
                  onChange={(e) => setSelectedCoinId(e.target.value)}
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-3.5 text-sm text-text-primary focus:outline-none focus:border-indigo-500/50"
                  required
                >
                  {coins.map((coin) => (
                    <option key={coin.id} value={coin.id} className="bg-background">
                      {coin.name} ({coin.symbol.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  Allocated Capital (USD)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted pointer-events-none">
                    <DollarSign className="h-4 w-4" />
                  </span>
                  <input
                    type="number"
                    value={capital}
                    onChange={(e) => setCapital(e.target.value)}
                    placeholder="500"
                    className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 pl-10 pr-4 text-sm text-text-primary focus:outline-none focus:border-indigo-500/50"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={formLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-sm font-semibold text-white py-3.5 mt-6 transition-all shadow-glow-primary disabled:opacity-50"
              >
                {formLoading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-t-2 border-r-2 border-white"></div>
                ) : (
                  'Deploy Bot Strategy'
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
