import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { Sparkles, RefreshCw } from 'lucide-react';

interface AIPrediction {
  coinId: string;
  symbol: string;
  name: string;
  currentPrice: number;
  rsi: number;
  macdSignal: string;
  ma50: number;
  ma200: number;
  predictedTarget7d: number;
  confidencePercent: number;
  rating: string;
}

export const AIPredictionsWidget: React.FC = () => {
  const { format } = useCurrency();
  const [predictions, setPredictions] = useState<AIPrediction[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPredictions = async () => {
    setLoading(true);
    try {
      const response = await api.get('/ai/predictions');
      setPredictions(response.data);
    } catch (err) {
      console.error('Error loading AI predictions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPredictions();
  }, []);

  return (
    <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md overflow-hidden">
      <div className="flex items-center justify-between border-b border-border/40 pb-4 mb-6">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-indigo-400" />
          <h3 className="text-base font-semibold text-text-primary">AI Technical Indicators & 7-Day Forecasts</h3>
        </div>
        <button
          onClick={loadPredictions}
          className="p-1.5 rounded-lg border border-border hover:bg-white/5 text-text-muted hover:text-text-primary transition-colors"
          title="Recalculate AI Signals"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...Array(3)].map((_, idx) => (
            <div key={idx} className="h-36 bg-white/[0.03] rounded-2xl shimmer"></div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {predictions.map((p) => (
            <div key={p.coinId} className="bg-[#121216]/50 border border-border hover:border-indigo-500/30 rounded-2xl p-5 transition-all flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between border-b border-border/40 pb-3 mb-3">
                  <div>
                    <span className="font-bold text-sm text-text-primary">{p.name}</span>
                    <span className="text-[10px] text-text-muted block font-semibold uppercase">{p.symbol}</span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase border ${p.rating.includes('BUY') ? 'bg-success/10 text-success border-success/20' : p.rating.includes('SELL') ? 'bg-danger/10 text-danger border-danger/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>
                    {p.rating} ({p.confidencePercent}%)
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Current Live Rate</span>
                    <span className="font-bold text-text-primary">{format(p.currentPrice)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">RSI (14 Period)</span>
                    <span className="font-bold text-indigo-400">{p.rsi}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">MACD Signal</span>
                    <span className="font-bold text-text-primary">{p.macdSignal}</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#121216]/60 border border-border/40 p-3 rounded-xl flex justify-between items-center text-xs">
                <span className="text-text-muted font-medium text-[10px] uppercase">7-Day Forecast</span>
                <span className="font-extrabold text-success text-sm">{format(p.predictedTarget7d)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
