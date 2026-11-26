import React, { useState } from 'react';
import api from '../services/api';
import { AlertTriangle, CheckCircle2, Crosshair, Loader2, Target } from 'lucide-react';

const ASSETS = [
  ['bitcoin', 'BTC'], ['ethereum', 'ETH'], ['solana', 'SOL'], ['binancecoin', 'BNB'], ['ripple', 'XRP'],
  ['cardano', 'ADA'], ['dogecoin', 'DOGE'], ['avalanche-2', 'AVAX'], ['chainlink', 'LINK'], ['polkadot', 'DOT'],
] as const;

interface Plan {
  currentPrice: number; action: 'BUY_ZONE' | 'SCALE_IN' | 'WAIT'; confidence: number; conclusion: string; signal: string;
  entryZone: { low: number; high: number }; stopLoss: number; takeProfit: number; riskReward: number;
  reasons: string[]; categoryScores: Record<string, number>;
  indicatorEvidence: Array<{ name: string; signal: string; strength: number; description: string }>;
  disclaimer: string;
}

const money = (value: number) => `$${value.toLocaleString('en-US', { maximumFractionDigits: value < 10 ? 4 : 2 })}`;
const tone = (signal: string) => signal.includes('BUY') ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : signal.includes('SELL') ? 'text-rose-400 bg-rose-500/10 border-rose-500/20' : 'text-zinc-400 bg-white/5 border-border';

export const EntryPlannerPage: React.FC = () => {
  const [asset, setAsset] = useState('bitcoin');
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const analyze = async () => {
    setLoading(true); setError('');
    try { const { data } = await api.get(`/ai/entry/${asset}`); setPlan(data); }
    catch (err: any) { setError(err.response?.data?.message || 'Entry analysis could not be generated.'); }
    finally { setLoading(false); }
  };
  return <div className="max-w-6xl mx-auto space-y-6">
    <div className="flex items-center gap-3"><div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20"><Crosshair className="w-6 h-6 text-indigo-400" /></div><div><h1 className="text-2xl font-bold text-text-primary">AI Entry Planner</h1><p className="text-sm text-text-secondary">Full-indicator confluence analysis with a transparent, risk-defined entry plan.</p></div></div>
    <div className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row gap-3 sm:items-end"><div className="flex-1"><label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-2">Asset</label><select value={asset} onChange={e => { setAsset(e.target.value); setPlan(null); }} className="w-full bg-[#121216] border border-border rounded-xl px-3 py-3 text-sm text-text-primary">{ASSETS.map(([id, symbol]) => <option key={id} value={id}>{symbol} — {id}</option>)}</select></div><button onClick={analyze} disabled={loading} className="flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 px-5 py-3 rounded-xl text-sm font-semibold text-white">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Target className="w-4 h-4" />}{loading ? 'Analyzing all indicators…' : 'Build Entry Plan'}</button></div>
    {error && <div className="flex gap-2 p-4 rounded-xl border border-danger/20 bg-danger/5 text-danger text-sm"><AlertTriangle className="w-5 h-5 shrink-0" />{error}</div>}
    {plan && <>
      <div className="glass-panel rounded-2xl p-6"><div className="flex flex-col md:flex-row gap-4 justify-between"><div><span className={`inline-flex px-2.5 py-1 border rounded-full text-xs font-bold ${tone(plan.action)}`}>{plan.action.replace('_', ' ')}</span><h2 className="mt-3 text-lg font-bold text-text-primary">{plan.conclusion}</h2><p className="mt-2 text-sm text-text-secondary">Current price: {money(plan.currentPrice)} · Signal: {plan.signal} · Confidence: {plan.confidence}%</p></div><div className="text-xs text-text-muted max-w-md"><CheckCircle2 className="inline w-4 h-4 text-indigo-400 mr-1" />{plan.reasons.join(' · ')}</div></div><div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 text-xs"><div className="rounded-xl bg-white/5 p-3"><span className="block text-text-muted">Entry zone</span><b className="text-text-primary">{money(plan.entryZone.low)} – {money(plan.entryZone.high)}</b></div><div className="rounded-xl bg-white/5 p-3"><span className="block text-text-muted">Stop loss</span><b className="text-rose-400">{money(plan.stopLoss)}</b></div><div className="rounded-xl bg-white/5 p-3"><span className="block text-text-muted">Take-profit</span><b className="text-emerald-400">{money(plan.takeProfit)}</b></div><div className="rounded-xl bg-white/5 p-3"><span className="block text-text-muted">Risk / reward</span><b className="text-text-primary">{plan.riskReward.toFixed(2)}x</b></div></div></div>
      <div className="grid md:grid-cols-2 gap-6"><div className="glass-panel rounded-2xl p-5"><h3 className="font-bold text-text-primary mb-4">Category confluence</h3>{Object.entries(plan.categoryScores).map(([name, score]) => <div key={name} className="mb-3"><div className="flex justify-between text-xs text-text-secondary mb-1"><span className="capitalize">{name}</span><span>{score.toFixed(0)}/100</span></div><div className="h-2 rounded-full bg-white/5"><div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.max(0, Math.min(100, score))}%` }} /></div></div>)}</div><div className="glass-panel rounded-2xl p-5"><h3 className="font-bold text-text-primary mb-4">Why this entry zone</h3><p className="text-sm text-text-secondary leading-relaxed">The zone is calculated from current price, trend averages, Bollinger support and ATR volatility. The conclusion is then gated by the full indicator set below, so a favorable zone is not presented as a buy unless broader evidence supports it.</p><p className="mt-4 text-xs text-text-muted">{plan.disclaimer}</p></div></div>
      <div className="glass-panel rounded-2xl overflow-hidden"><div className="p-5 border-b border-border"><h3 className="font-bold text-text-primary">All indicator evidence ({plan.indicatorEvidence.length})</h3><p className="text-xs text-text-muted mt-1">Every computed indicator contributes to the overall conclusion.</p></div><div className="divide-y divide-border/50">{plan.indicatorEvidence.map(indicator => <div key={indicator.name} className="p-4 flex flex-col sm:flex-row sm:items-center gap-2"><div className="sm:w-44 font-semibold text-sm text-text-primary">{indicator.name}</div><span className={`w-fit px-2 py-0.5 border rounded-full text-[10px] font-bold ${tone(indicator.signal)}`}>{indicator.signal.replace('_', ' ')}</span><p className="flex-1 text-xs text-text-secondary">{indicator.description}</p><span className="text-xs text-text-muted">Strength {indicator.strength}%</span></div>)}</div></div>
    </>}
  </div>;
};
