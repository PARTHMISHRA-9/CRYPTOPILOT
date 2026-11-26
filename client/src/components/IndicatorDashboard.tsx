import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { TrendingUp, TrendingDown, Minus, Activity, RefreshCw, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Indicator {
  name: string;
  value: any;
  signal: string;
  strength: number;
  description: string;
}

interface AnalysisData {
  indicators: Indicator[];
  summary: { signal: string; buyCount: number; sellCount: number; neutralCount: number; overallScore: number };
}

const COINS = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
  { id: 'solana', symbol: 'SOL', name: 'Solana' },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB' },
  { id: 'ripple', symbol: 'XRP', name: 'XRP' },
];

const signalColor = (signal: string) => {
  if (signal.includes('BUY')) return 'text-emerald-400';
  if (signal.includes('SELL')) return 'text-rose-400';
  return 'text-zinc-400';
};

const signalBg = (signal: string) => {
  if (signal.includes('BUY')) return 'bg-emerald-500/10 border-emerald-500/20';
  if (signal.includes('SELL')) return 'bg-rose-500/10 border-rose-500/20';
  return 'bg-zinc-500/10 border-zinc-500/20';
};

const signalIcon = (signal: string) => {
  if (signal.includes('BUY')) return <TrendingUp className="w-3.5 h-3.5" />;
  if (signal.includes('SELL')) return <TrendingDown className="w-3.5 h-3.5" />;
  return <Minus className="w-3.5 h-3.5" />;
};

export const IndicatorDashboard: React.FC = () => {
  const [selectedCoin, setSelectedCoin] = useState(COINS[0]);
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCoinPicker, setShowCoinPicker] = useState(false);

  const fetchAnalysis = async (coinId: string) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/ai/indicators/${coinId}`);
      setAnalysis(data);
    } catch (err) {
      console.error('Failed to fetch indicators:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAnalysis(selectedCoin.id); }, [selectedCoin.id]);

  const scoreColor = (score: number) => {
    if (score >= 65) return 'text-emerald-400';
    if (score >= 45) return 'text-amber-400';
    return 'text-rose-400';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
            <Activity className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Technical Indicator Dashboard</h2>
            <p className="text-xs text-zinc-500">25+ real-time indicators computed from market data</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Coin Picker */}
          <div className="relative">
            <button
              onClick={() => setShowCoinPicker(!showCoinPicker)}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-800 border border-white/10 rounded-xl hover:bg-zinc-700 transition-colors"
            >
              <span className="text-sm font-semibold text-white">{selectedCoin.symbol}</span>
              <ChevronDown className="w-4 h-4 text-zinc-400" />
            </button>
            <AnimatePresence>
              {showCoinPicker && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="absolute right-0 top-full mt-1 w-48 bg-zinc-800 border border-white/10 rounded-xl shadow-xl z-20 overflow-hidden"
                >
                  {COINS.map(coin => (
                    <button
                      key={coin.id}
                      onClick={() => { setSelectedCoin(coin); setShowCoinPicker(false); }}
                      className={`w-full flex items-center gap-2 px-4 py-2.5 text-left hover:bg-white/5 transition-colors ${selectedCoin.id === coin.id ? 'bg-indigo-500/10 text-indigo-400' : 'text-white'}`}
                    >
                      <span className="text-sm font-medium">{coin.symbol}</span>
                      <span className="text-xs text-zinc-500">{coin.name}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button onClick={() => fetchAnalysis(selectedCoin.id)} className="p-2 bg-zinc-800 border border-white/10 rounded-xl hover:bg-zinc-700 transition-colors" disabled={loading}>
            <RefreshCw className={`w-4 h-4 text-zinc-400 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Summary Card */}
      {analysis && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-zinc-900/50 border border-white/5 rounded-2xl p-6 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-zinc-400 uppercase">Overall Signal — {selectedCoin.name}</h3>
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${signalBg(analysis.summary.signal)} ${signalColor(analysis.summary.signal)}`}>
              {analysis.summary.signal}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-4">
            <div className="text-center">
              <p className={`text-2xl font-bold ${scoreColor(analysis.summary.overallScore)}`}>{analysis.summary.overallScore}</p>
              <p className="text-xs text-zinc-500 mt-1">Overall Score</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-emerald-400">{analysis.summary.buyCount}</p>
              <p className="text-xs text-zinc-500 mt-1">Buy Signals</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-rose-400">{analysis.summary.sellCount}</p>
              <p className="text-xs text-zinc-500 mt-1">Sell Signals</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-zinc-400">{analysis.summary.neutralCount}</p>
              <p className="text-xs text-zinc-500 mt-1">Neutral</p>
            </div>
          </div>

          {/* Score Bar */}
          <div className="mt-4">
            <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-1000 ${
                  analysis.summary.overallScore >= 60 ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' :
                  analysis.summary.overallScore >= 40 ? 'bg-gradient-to-r from-amber-500 to-amber-400' :
                  'bg-gradient-to-r from-rose-500 to-rose-400'
                }`}
                style={{ width: `${analysis.summary.overallScore}%` }}
              />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-[10px] text-rose-400">Strong Sell</span>
              <span className="text-[10px] text-zinc-500">Neutral</span>
              <span className="text-[10px] text-emerald-400">Strong Buy</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* Indicators Grid */}
      {analysis && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {analysis.indicators.map((ind, i) => (
            <motion.div
              key={ind.name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="bg-zinc-900/50 border border-white/5 rounded-xl p-4 hover:border-white/10 transition-all"
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-white">{ind.name}</h4>
                <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${signalBg(ind.signal)} ${signalColor(ind.signal)}`}>
                  {signalIcon(ind.signal)}
                  {ind.signal.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">{ind.description}</p>
              {/* Strength Bar */}
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-1 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${ind.signal.includes('BUY') ? 'bg-emerald-500' : ind.signal.includes('SELL') ? 'bg-rose-500' : 'bg-zinc-600'}`}
                    style={{ width: `${ind.strength}%` }}
                  />
                </div>
                <span className="text-[10px] text-zinc-500">{ind.strength}%</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {loading && !analysis && (
        <div className="flex items-center justify-center py-20">
          <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin" />
          <span className="ml-3 text-zinc-400">Computing 25+ indicators...</span>
        </div>
      )}
    </div>
  );
};

export default IndicatorDashboard;
