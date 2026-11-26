import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bot, BarChart3, Shield, Zap, TrendingUp, Brain, Layers, ArrowRight, Sparkles, Globe, Lock, Activity } from 'lucide-react';

const FEATURES = [
  { icon: Brain, title: 'GPT-4o AI Copilot', desc: 'Intelligent chat with real-time portfolio analysis, trade signals, and function calling', color: 'from-gold-500 to-gold-700' },
  { icon: BarChart3, title: '25+ Technical Indicators', desc: 'RSI, MACD, Bollinger Bands, Ichimoku, ADX, Supertrend and more — computed from real data', color: 'from-emerald-500 to-emerald-700' },
  { icon: Bot, title: '6 AI Trading Strategies', desc: 'Advanced DCA, Smart Grid, Momentum, Mean Reversion, Scalping, and Arbitrage', color: 'from-gold-600 to-emerald-700' },
  { icon: Activity, title: 'Real-Time Market Feed', desc: 'Sub-second price updates via Binance WebSocket with Redis caching', color: 'from-emerald-400 to-emerald-600' },
  { icon: TrendingUp, title: 'Strategy Backtesting', desc: 'Test strategies against historical data with walk-forward simulation and performance metrics', color: 'from-gold-400 to-gold-600' },
  { icon: Shield, title: 'Institutional Risk Engine', desc: 'VaR, CVaR, Sharpe, Sortino, max drawdown, and MPT portfolio optimization', color: 'from-emerald-600 to-emerald-800' },
  { icon: Layers, title: 'Multi-Tier Subscriptions', desc: 'Stripe-powered payment gateway with Free, Pro, and Enterprise tiers', color: 'from-gold-500 to-gold-800' },
  { icon: Globe, title: 'Sentiment Analysis', desc: 'Fear & Greed Index, news sentiment NLP, and social media signal aggregation', color: 'from-emerald-500 to-gold-600' },
];

const STATS = [
  { value: '25+', label: 'Technical Indicators' },
  { value: '6', label: 'AI Strategies' },
  { value: '<100ms', label: 'Latency' },
  { value: '99.9%', label: 'Uptime SLA' },
];

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-xl border-b border-gold-500/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold-500 to-gold-700 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-background-dark" />
            </div>
            <span className="text-xl font-bold text-gold-300 tracking-tight">CryptoPilot</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="px-4 py-2 text-sm text-text-secondary hover:text-text-primary transition-colors">Sign In</Link>
            <Link to="/register" className="px-5 py-2.5 bg-gradient-to-r from-gold-500 to-gold-700 text-background-dark text-sm font-semibold rounded-xl hover:from-gold-400 hover:to-gold-600 transition-all shadow-lg shadow-gold-500/20">
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6">
        {/* Gradient orbs */}
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-emerald-700/15 rounded-full blur-[120px]" />
        <div className="absolute top-40 right-1/4 w-96 h-96 bg-gold-700/10 rounded-full blur-[120px]" />

        <div className="relative max-w-5xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-gold-500/10 border border-gold-500/20 rounded-full mb-6">
              <Zap className="w-3.5 h-3.5 text-gold-400" />
              <span className="text-xs text-gold-300 font-medium">AI-Powered Trading Intelligence Platform</span>
            </div>
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl md:text-7xl font-bold text-text-primary leading-tight mb-6"
          >
            Your AI Trading
            <br />
            <span className="bg-gradient-to-r from-gold-300 via-gold-400 to-gold-600 text-transparent bg-clip-text">
              Copilot Awaits
            </span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg text-text-secondary max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            CryptoPilot combines GPT-4o intelligence, 25+ technical indicators, 6 automated strategies,
            and real-time WebSocket feeds into the most advanced crypto trading platform ever built.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
            className="flex items-center justify-center gap-4"
          >
            <Link to="/register" className="flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-gold-500 to-gold-700 text-background-dark font-semibold rounded-2xl hover:from-gold-400 hover:to-gold-600 transition-all shadow-2xl shadow-gold-500/25 hover:shadow-gold-500/40 hover:scale-105">
              Start Trading Free <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/login" className="px-8 py-4 bg-emerald-800/50 text-text-secondary font-semibold rounded-2xl border border-gold-500/15 hover:bg-emerald-700/50 hover:text-text-primary transition-all">
              Live Demo
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-y border-gold-500/10">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-6">
          {STATS.map((stat, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="text-center">
              <p className="text-3xl font-bold bg-gradient-to-r from-gold-300 to-gold-500 text-transparent bg-clip-text">{stat.value}</p>
              <p className="text-sm text-text-muted mt-1">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-text-primary mb-3">Everything You Need to Trade Smarter</h2>
            <p className="text-text-secondary max-w-xl mx-auto">Institutional-grade tools accessible to everyone. No compromises.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURES.map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass-panel rounded-2xl p-6 hover:border-gold-500/25 transition-all group"
              >
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <feature.icon className="w-5 h-5 text-background-dark" />
                </div>
                <h3 className="text-sm font-bold text-text-primary mb-2">{feature.title}</h3>
                <p className="text-xs text-text-secondary leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto text-center bg-gradient-to-b from-gold-500/5 to-emerald-700/10 border border-gold-500/15 rounded-3xl p-12">
          <h2 className="text-3xl font-bold text-text-primary mb-4">Ready to Elevate Your Trading?</h2>
          <p className="text-text-secondary mb-8">Join thousands of traders using AI-powered intelligence to make smarter decisions.</p>
          <Link to="/register" className="inline-flex items-center gap-2 px-10 py-4 bg-gradient-to-r from-gold-500 to-gold-700 text-background-dark font-semibold rounded-2xl hover:from-gold-400 hover:to-gold-600 transition-all shadow-2xl shadow-gold-500/25">
            Create Free Account <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gold-500/10 py-8 px-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-gold-400" />
          <span className="text-sm font-semibold text-gold-300">CryptoPilot</span>
        </div>
        <p className="text-xs text-text-muted">© {new Date().getFullYear()} CryptoPilot. AI-Powered Crypto Trading Intelligence.</p>
        <div className="flex items-center justify-center gap-4 mt-3">
          <Lock className="w-3 h-3 text-text-muted" />
          <span className="text-[10px] text-text-muted">Paper trading only. Not financial advice. Past performance is not indicative of future results.</span>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
