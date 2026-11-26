import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useToast } from './Toast';
import { useCurrency } from '../context/CurrencyContext';
import { X, Sparkles, AlertCircle, ArrowUpRight, ArrowDownRight, CheckCircle2 } from 'lucide-react';

interface RecommendedTrade {
  coinId: string;
  symbol: string;
  name: string;
  action: 'BUY' | 'SELL' | 'HOLD';
  currentValuation: number;
  targetValuation: number;
  differenceUSD: number;
  tradeQuantity: number;
  price: number;
}

interface AIRebalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AIRebalancerModal: React.FC<AIRebalanceModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { showToast } = useToast();
  const { format } = useCurrency();

  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [netWorth, setNetWorth] = useState(0);
  const [currentCash, setCurrentCash] = useState(0);
  const [trades, setTrades] = useState<RecommendedTrade[]>([]);
  const [optimizer, setOptimizer] = useState<{ expectedReturn: number; portfolioVolatility: number; sharpeRatio: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRebalancePlan = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/ai/rebalance');
      setNetWorth(response.data.netWorth);
      setCurrentCash(response.data.currentCash);
      setTrades(response.data.recommendedTrades);
      setOptimizer(response.data.optimizer || null);
    } catch (err: any) {
      console.error('Error loading AI rebalance plan:', err);
      setError(err.response?.data?.message || 'Failed to generate rebalance plan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadRebalancePlan();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleExecuteRebalance = async () => {
    setExecuting(true);
    try {
      const response = await api.post('/ai/rebalance/execute', { trades });
      showToast('success', 'AI Rebalance Executed!', response.data.message);
      onSuccess();
      onClose();
    } catch (err: any) {
      showToast('error', 'Execution Error', err.response?.data?.message || 'Failed to execute rebalance.');
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose}></div>

      <div className="relative w-full max-w-lg bg-[#09090b] border border-border rounded-3xl shadow-2xl p-6 md:p-8 z-10 animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-text-muted hover:text-text-primary"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 mb-6 border-b border-border/40 pb-4">
          <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Sparkles className="h-5.5 w-5.5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-text-primary">AI Portfolio Optimizer</h3>
            <p className="text-xs text-text-secondary">Mean-variance targets computed from each asset’s recent risk-adjusted returns</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/5 p-3 text-xs text-danger">
            <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-3 py-8">
            <div className="h-12 bg-white/[0.03] rounded-xl shimmer"></div>
            <div className="h-12 bg-white/[0.03] rounded-xl shimmer"></div>
            <div className="h-12 bg-white/[0.03] rounded-xl shimmer"></div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-[#121216]/50 border border-border rounded-2xl p-4 flex justify-between text-xs">
              <div>
                <span className="text-text-muted font-semibold block text-[10px] uppercase tracking-wider">Total Net Worth</span>
                <span className="text-base font-bold text-text-primary">{format(netWorth)}</span>
              </div>
              <div className="text-right">
                <span className="text-text-muted font-semibold block text-[10px] uppercase tracking-wider">Available Cash</span>
                <span className="text-base font-bold text-success">{format(currentCash)}</span>
              </div>
            </div>

            {optimizer && <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
              <div className="rounded-xl border border-border bg-[#121216]/40 p-2"><span className="block text-text-muted">Expected return</span><b className="text-text-primary">{(optimizer.expectedReturn * 100).toFixed(1)}%</b></div>
              <div className="rounded-xl border border-border bg-[#121216]/40 p-2"><span className="block text-text-muted">Volatility</span><b className="text-text-primary">{(optimizer.portfolioVolatility * 100).toFixed(1)}%</b></div>
              <div className="rounded-xl border border-border bg-[#121216]/40 p-2"><span className="block text-text-muted">Sharpe</span><b className="text-text-primary">{optimizer.sharpeRatio.toFixed(2)}</b></div>
            </div>}

            <div className="space-y-2.5">
              <span className="text-[10px] font-bold uppercase text-text-muted tracking-wider block">Recommended Rebalance Adjustments</span>
              {trades.map((t) => (
                <div key={t.coinId} className="flex items-center justify-between p-3.5 bg-[#121216]/40 border border-border/40 rounded-xl text-xs">
                  <div>
                    <span className="font-bold text-text-primary">{t.name} ({t.symbol})</span>
                    <span className="text-[10px] text-text-muted block">
                      Target: {format(t.targetValuation)} (Current: {format(t.currentValuation)})
                    </span>
                  </div>

                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                    t.action === 'BUY'
                      ? 'bg-success/10 text-success border-success/20'
                      : t.action === 'SELL'
                      ? 'bg-danger/10 text-danger border-danger/20'
                      : 'bg-white/5 text-text-muted border-border'
                  }`}>
                    {t.action === 'BUY' ? <ArrowUpRight className="h-3 w-3" /> : t.action === 'SELL' ? <ArrowDownRight className="h-3 w-3" /> : null}
                    {t.action} {t.differenceUSD !== 0 ? format(Math.abs(t.differenceUSD)) : ''}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={handleExecuteRebalance}
              disabled={executing}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-sm font-semibold text-white py-3.5 mt-6 transition-all shadow-glow-primary disabled:opacity-50"
            >
              {executing ? (
                <div className="h-4 w-4 animate-spin rounded-full border-t-2 border-r-2 border-white"></div>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Execute 1-Click AI Rebalance
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
