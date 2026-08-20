import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useToast } from '../components/Toast';
import { useCurrency } from '../context/CurrencyContext';
import type { ITraderLeader, INewsArticle } from '../types';
import { 
  Users, 
  Award, 
  Zap, 
  Copy, 
  ExternalLink, 
  RefreshCw, 
  AlertCircle,
  X,
  DollarSign,
  ShieldCheck,
  Newspaper
} from 'lucide-react';

export const SocialTrading: React.FC = () => {
  const { showToast } = useToast();
  const { format } = useCurrency();

  const [leaderboard, setLeaderboard] = useState<ITraderLeader[]>([]);
  const [news, setNews] = useState<INewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [selectedTrader, setSelectedTrader] = useState<ITraderLeader | null>(null);
  const [copyAmount, setCopyAmount] = useState('1000');
  const [copyLoading, setCopyLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSocialData = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);

    try {
      const [leaderRes, newsRes] = await Promise.all([
        api.get('/social/leaderboard'),
        api.get('/news')
      ]);

      setLeaderboard(leaderRes.data);
      setNews(newsRes.data);
    } catch (err: any) {
      console.error('Error loading social feed:', err);
      setError(err.response?.data?.message || 'Failed to load social signals. Check network.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSocialData();
  }, []);

  const handleCopySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrader) return;

    const numAmount = Number(copyAmount);
    if (isNaN(numAmount) || numAmount < 100) {
      showToast('error', 'Invalid Amount', 'Minimum copy allocation is $100 USD.');
      return;
    }

    setCopyLoading(true);

    try {
      const response = await api.post('/social/copy', {
        traderId: selectedTrader.id,
        traderName: selectedTrader.name,
        amount: numAmount,
      });

      showToast('success', 'Strategy Copied!', response.data.message);
      setCopyModalOpen(false);
      loadSocialData(true);
    } catch (err: any) {
      showToast('error', 'Execution Error', err.response?.data?.message || 'Failed to copy trader strategy.');
    } finally {
      setCopyLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">Social Copy Trading & Signals</h2>
          <p className="text-sm text-text-secondary">
            Follow top-ranked traders, replicate institutional strategies, and read real-time AI news sentiment.
          </p>
        </div>
        <div>
          <button
            onClick={() => loadSocialData(true)}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 border border-border hover:border-border-hover bg-white/5 hover:bg-white/10 text-xs font-semibold text-text-secondary hover:text-text-primary rounded-xl transition-all disabled:opacity-40"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh Feed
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

      {/* TOP TRADER RANKINGS LEADERBOARD */}
      <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md overflow-hidden">
        <div className="flex items-center justify-between border-b border-border/40 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-indigo-400" />
            <h3 className="text-base font-semibold text-text-primary">Global Trader Leaderboard</h3>
          </div>
          <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full">
            Top Performers
          </span>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, idx) => (
              <div key={idx} className="h-12 bg-white/[0.03] rounded-xl shimmer"></div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-[10px] font-bold uppercase tracking-widest text-text-muted">
                  <th className="py-3 px-4">Rank & Trader</th>
                  <th className="py-3 px-4">Badge</th>
                  <th className="py-3 px-4">All-Time ROI</th>
                  <th className="py-3 px-4">Win Rate</th>
                  <th className="py-3 px-4">Copiers</th>
                  <th className="py-3 px-4">Risk Level</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 text-xs">
                {leaderboard.map((trader, idx) => (
                  <tr key={trader.id} className="hover:bg-white/[0.01] transition-colors">
                    <td className="py-4 px-4 font-semibold text-text-primary">
                      <div className="flex items-center gap-3">
                        <span className={`h-6 w-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
                          idx === 0 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' :
                          idx === 1 ? 'bg-slate-300/20 text-slate-200 border border-slate-300/40' :
                          idx === 2 ? 'bg-amber-700/20 text-amber-500 border border-amber-700/40' :
                          'bg-white/5 text-text-muted'
                        }`}>
                          #{idx + 1}
                        </span>
                        <span>{trader.name}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border bg-indigo-500/10 text-indigo-300 border-indigo-500/30">
                        {trader.badge}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-bold text-success">
                      +{trader.roi}%
                    </td>
                    <td className="py-4 px-4 text-text-primary font-semibold">
                      {trader.winRate}%
                    </td>
                    <td className="py-4 px-4 text-text-secondary">
                      <div className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-text-muted" />
                        <span>{trader.copiers.toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                        trader.riskScore.includes('Low') ? 'bg-success/10 text-success border-success/20' : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                      }`}>
                        {trader.riskScore}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedTrader(trader);
                          setCopyModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg text-xs font-bold transition-all shadow-glow-primary active:scale-95"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy Strategy
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* AI CRYPTO NEWS & SHORT SIGNALS FEED */}
      <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md overflow-hidden">
        <div className="flex items-center justify-between border-b border-border/40 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <Newspaper className="h-5 w-5 text-indigo-400" />
            <h3 className="text-base font-semibold text-text-primary">AI Market News & Sentiment Signals</h3>
          </div>
          <span className="text-xs font-bold text-success bg-success/10 border border-success/20 px-3 py-1 rounded-full flex items-center gap-1">
            <Zap className="h-3.5 w-3.5 fill-success" /> Live Feed
          </span>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, idx) => (
              <div key={idx} className="h-24 bg-white/[0.03] rounded-2xl shimmer"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {news.map((item) => (
              <div key={item.id} className="bg-[#121216]/50 border border-border hover:border-indigo-500/30 rounded-2xl p-5 transition-all flex flex-col justify-between space-y-4 group">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                      {item.source} &bull; {item.timeAgo}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                      item.sentiment === 'Bullish'
                        ? 'bg-success/10 text-success border-success/20'
                        : item.sentiment === 'Bearish'
                        ? 'bg-danger/10 text-danger border-danger/20'
                        : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                    }`}>
                      {item.sentiment === 'Bullish' ? '🚀 Bullish' : item.sentiment === 'Bearish' ? '🔻 Bearish' : '⚖️ Neutral'} ({item.sentimentScore}%)
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-text-primary group-hover:text-indigo-300 transition-colors leading-snug">
                    {item.title}
                  </h4>
                  <p className="text-xs text-text-secondary mt-2 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-border/40 pt-3 text-xs">
                  <span className="font-semibold text-text-muted">Asset: {item.symbol}</span>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-bold"
                  >
                    Read Article <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* COPY TRADER MODAL */}
      {copyModalOpen && selectedTrader && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setCopyModalOpen(false)}></div>

          <div className="relative w-full max-w-md bg-[#09090b] border border-border rounded-3xl shadow-2xl p-6 md:p-8 z-10 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setCopyModalOpen(false)}
              className="absolute top-4 right-4 text-text-muted hover:text-text-primary"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <ShieldCheck className="h-5.5 w-5.5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-text-primary">Copy Strategy: {selectedTrader.name}</h3>
                <p className="text-xs text-text-secondary">Replicate allocation into paper trading ledger</p>
              </div>
            </div>

            <form onSubmit={handleCopySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  Copy Allocation Amount (USD)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted pointer-events-none">
                    <DollarSign className="h-4 w-4" />
                  </span>
                  <input
                    type="number"
                    value={copyAmount}
                    onChange={(e) => setCopyAmount(e.target.value)}
                    placeholder="1000"
                    className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 pl-10 pr-4 text-sm text-text-primary focus:outline-none focus:border-indigo-500/50"
                    required
                  />
                </div>
              </div>

              <div className="bg-[#121216]/40 border border-border/40 p-3 rounded-xl space-y-1 text-xs">
                <div className="flex justify-between text-text-secondary">
                  <span>Trader All-Time ROI</span>
                  <span className="font-bold text-success">+{selectedTrader.roi}%</span>
                </div>
                <div className="flex justify-between text-text-secondary">
                  <span>Risk Score</span>
                  <span className="font-bold text-text-primary">{selectedTrader.riskScore}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={copyLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-sm font-semibold text-white py-3.5 mt-6 transition-all shadow-glow-primary disabled:opacity-50"
              >
                {copyLoading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-t-2 border-r-2 border-white"></div>
                ) : (
                  `Confirm ${format(Number(copyAmount) || 0)} Copy Allocation`
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
