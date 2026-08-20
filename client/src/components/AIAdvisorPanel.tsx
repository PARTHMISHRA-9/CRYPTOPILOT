import React from 'react';
import { generateAIAdvice } from '../utils/aiAdvisor';
import { Sparkles, CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface AIAdvisorPanelProps {
  holdings: {
    name: string;
    symbol: string;
    value: number;
  }[];
}

export const AIAdvisorPanel: React.FC<AIAdvisorPanelProps> = ({ holdings }) => {
  const advice = generateAIAdvice(holdings);

  // SVG Gauge calculations
  const radius = 40;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius; // ~251.2
  const strokeLength = (advice.score / 100) * circumference;
  const strokeOffset = circumference - strokeLength;

  return (
    <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md border border-border relative overflow-hidden flex flex-col justify-between">
      <div className="absolute top-[-30px] right-[-30px] w-60 h-60 rounded-full bg-indigo-500/5 blur-[85px] pointer-events-none"></div>
      
      {/* Header Title */}
      <div className="flex items-center gap-2.5 mb-6 pb-4 border-b border-border/40">
        <Sparkles className="h-5 w-5 text-indigo-400 animate-pulse" />
        <div>
          <h3 className="text-base font-bold text-text-primary">AI Robo-Advisor</h3>
          <p className="text-[10px] text-text-secondary">Automated asset allocation analysis</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-8">
        {/* SVG SCORE GAUGE */}
        <div className="relative h-32 w-32 shrink-0">
          <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
            {/* Background ring */}
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="transparent"
              stroke="rgba(255, 255, 255, 0.03)"
              strokeWidth={strokeWidth}
            />
            {/* Value ring */}
            <motion.circle
              cx="50"
              cy="50"
              r={radius}
              fill="transparent"
              stroke={
                advice.score < 45 ? '#f43f5e' : advice.score < 75 ? '#f59e0b' : '#10b981'
              }
              strokeWidth={strokeWidth}
              strokeDasharray={`${circumference} ${circumference}`}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: strokeOffset }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              strokeLinecap="round"
            />
          </svg>
          {/* Inner Text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-black text-text-primary tracking-tighter">
              {advice.score}
            </span>
            <span className="text-[8px] font-bold text-text-muted uppercase tracking-wider">
              Health Score
            </span>
          </div>
        </div>

        {/* RISK ASSESMENT CARD */}
        <div className="flex-1 space-y-4 w-full">
          <div>
            <span className="text-[10px] font-bold uppercase text-text-muted tracking-wider">
              System Assessment
            </span>
            <div className="flex items-center gap-3 mt-1.5">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${advice.riskColor}`}>
                {advice.riskRating === 'Optimized' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                {advice.riskRating} Risk Profile
              </span>
            </div>
          </div>

          <p className="text-xs text-text-secondary leading-relaxed">
            The health score measures asset concentration variance, stablecoin liquid buffers, and the distribution of active token wallets.
          </p>
        </div>
      </div>

      {/* RECOMMENDATIONS CONTAINER */}
      <div className="mt-8 space-y-3.5 border-t border-border/40 pt-6">
        <span className="text-[10px] font-bold uppercase text-text-muted tracking-wider block">
          AI Recommendations
        </span>
        
        <div className="space-y-3">
          {advice.recommendations.map((rec, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.2 + 0.3 }}
              className="flex items-start gap-2.5 text-[11px] leading-relaxed text-text-secondary"
            >
              <span className="mt-0.5 shrink-0">
                {advice.score < 45 ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-danger" />
                ) : advice.score < 75 ? (
                  <HelpCircle className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                )}
              </span>
              <span>{rec}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};
