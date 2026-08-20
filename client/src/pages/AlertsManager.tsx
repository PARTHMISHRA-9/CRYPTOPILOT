import React, { useState, useEffect } from 'react';
import api from '../services/api';
import type { IAlert, ICoin } from '../types';
import { 
  Bell, 
  Plus, 
  Trash2, 
  RefreshCw, 
  AlertCircle, 
  ArrowUpRight, 
  ArrowDownRight
} from 'lucide-react';
import { useToast } from '../components/Toast';

export const AlertsManager: React.FC = () => {
  const { showToast } = useToast();
  const [alerts, setAlerts] = useState<IAlert[]>([]);
  const [coins, setCoins] = useState<ICoin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [selectedCoinId, setSelectedCoinId] = useState('');
  const [condition, setCondition] = useState<'above' | 'below'>('above');
  const [targetPrice, setTargetPrice] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);

    try {
      const [alertsRes, marketRes] = await Promise.all([
        api.get('/alerts'),
        api.get('/market')
      ]);

      setAlerts(alertsRes.data);
      setCoins(marketRes.data);

      if (marketRes.data.length > 0 && !selectedCoinId) {
        setSelectedCoinId(marketRes.data[0].id);
      }
    } catch (err: any) {
      console.error('Error loading alerts:', err);
      setError(err.response?.data?.message || 'Failed to sync alerts with backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();

    const coin = coins.find(c => c.id === selectedCoinId);
    if (!coin) {
      alert('Please select a valid cryptocurrency');
      return;
    }

    const priceNum = Number(targetPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      alert('Target price must be a positive number');
      return;
    }

    setFormLoading(true);

    try {
      await api.post('/alerts', {
        coinId: coin.id,
        symbol: coin.symbol,
        targetPrice: priceNum,
        condition,
      });

      setTargetPrice('');
      showToast('success', 'Alert Created', `You will be notified when ${coin.name} goes ${condition} $${priceNum.toLocaleString()}`);
      loadData(true);
    } catch (err: any) {
      console.error('Error creating alert:', err);
      alert(err.response?.data?.message || 'Failed to create price alert');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteAlert = async (alertId: string, coinName: string) => {
    try {
      await api.delete(`/alerts/${alertId}`);
      showToast('info', 'Alert Deleted', `Price alert for ${coinName} removed`);
      // Update local state instantly
      setAlerts(prev => prev.filter(a => a._id !== alertId));
    } catch (err) {
      console.error('Error deleting alert:', err);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">Real-Time Price Alerts</h2>
          <p className="text-sm text-text-secondary">
            Set custom trigger levels and receive immediate visual notifications when threshold triggers match.
          </p>
        </div>
        <button
          onClick={() => loadData(true)}
          className="self-start sm:self-center flex items-center justify-center p-2.5 border border-border hover:border-border-hover bg-white/5 hover:bg-white/10 text-text-secondary hover:text-text-primary rounded-xl transition-all"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger animate-pulse">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* CREATE ALERT PANEL */}
        <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md border border-border h-fit">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Bell className="h-5.5 w-5.5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-text-primary">Create Trigger Level</h3>
              <p className="text-xs text-text-secondary">Add a new market alert trigger</p>
            </div>
          </div>

          <form onSubmit={handleCreateAlert} className="space-y-4">
            {/* Select Asset */}
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                Cryptocurrency
              </label>
              <select
                value={selectedCoinId}
                onChange={(e) => setSelectedCoinId(e.target.value)}
                className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-3 text-sm text-text-primary focus:outline-none focus:border-indigo-500/50"
                required
              >
                {coins.map((coin) => (
                  <option key={coin.id} value={coin.id} className="bg-background">
                    {coin.name} ({coin.symbol.toUpperCase()}) - ${coin.current_price.toLocaleString()}
                  </option>
                ))}
              </select>
            </div>

            {/* Condition */}
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                Trigger Condition
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCondition('above')}
                  className={`py-3 text-xs font-semibold rounded-xl border transition-all ${
                    condition === 'above'
                      ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-400'
                      : 'border-border bg-transparent text-text-secondary hover:text-text-primary'
                  }`}
                >
                  Price Goes Above
                </button>
                <button
                  type="button"
                  onClick={() => setCondition('below')}
                  className={`py-3 text-xs font-semibold rounded-xl border transition-all ${
                    condition === 'below'
                      ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-400'
                      : 'border-border bg-transparent text-text-secondary hover:text-text-primary'
                  }`}
                >
                  Price Goes Below
                </button>
              </div>
            </div>

            {/* Target Price */}
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                Target Price (USD)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted pointer-events-none">
                  $
                </span>
                <input
                  type="number"
                  step="any"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  placeholder="e.g. 95000"
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 pl-8 pr-4 text-sm text-text-primary placeholder:text-text-muted input-glow transition-all"
                  required
                />
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={formLoading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-sm font-semibold text-white py-3.5 mt-6 transition-all duration-300 shadow-glow-primary disabled:opacity-50"
            >
              {formLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-t-2 border-r-2 border-white"></div>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Set Alert
                </>
              )}
            </button>
          </form>
        </div>

        {/* ALERTS DISPLAY GRID */}
        <div className="lg:col-span-2 glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md">
          <h3 className="text-base font-semibold text-text-primary border-b border-border/60 pb-4 mb-6">
            Monitored Alert Triggers
          </h3>

          {loading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, idx) => (
                <div key={idx} className="h-16 w-full bg-white/[0.03] rounded-2xl shimmer"></div>
              ))}
            </div>
          ) : alerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="h-12 w-12 flex items-center justify-center rounded-2xl bg-white/5 border border-border text-text-muted mb-4">
                <Bell className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-semibold text-text-primary">No alerts configured</h4>
              <p className="text-xs text-text-secondary mt-1 max-w-xs">
                Set thresholds using the configuration form to receive dynamic notifications once conditions trigger.
              </p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
              {alerts.map((alert) => {
                const coinDetails = coins.find(c => c.id === alert.coinId);
                const coinName = coinDetails?.name || alert.coinId;
                const coinLogo = coinDetails?.image || 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png';
                const livePrice = coinDetails?.current_price || 0;

                return (
                  <div 
                    key={alert._id}
                    className={`flex items-center justify-between p-4 rounded-2xl border bg-white/[0.01] hover:bg-white/[0.03] transition-all duration-300 relative overflow-hidden ${
                      alert.isTriggered ? 'border-border/30 opacity-60' : 'border-border'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <img src={coinLogo} alt={coinName} className="h-9 w-9 rounded-full bg-zinc-800 shrink-0" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-text-primary">{coinName}</span>
                          <span className="text-[10px] uppercase font-semibold text-text-muted">{alert.symbol}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            alert.condition === 'above' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
                          }`}>
                            {alert.condition === 'above' ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                            Price {alert.condition}
                          </span>
                          <span className="text-xs font-extrabold text-text-primary">
                            ${alert.targetPrice.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <span className="text-[10px] text-text-muted block">Live Price</span>
                        <span className="text-xs font-bold text-text-secondary">
                          ${livePrice > 0 ? livePrice.toLocaleString() : '--'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                          alert.isTriggered 
                            ? 'bg-zinc-800 text-text-muted border-border/20' 
                            : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 animate-pulse'
                        }`}>
                          {alert.isTriggered ? 'Triggered' : 'Active'}
                        </span>
                        
                        <button
                          onClick={() => handleDeleteAlert(alert._id, coinName)}
                          className="text-text-muted hover:text-danger p-2 hover:bg-white/5 rounded-xl transition-all"
                          title="Remove Alert"
                        >
                          <Trash2 className="h-4.5 w-4.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
