import React, { useState } from 'react';
import api from '../services/api';
import { useToast } from './Toast';
import { useCurrency } from '../context/CurrencyContext';
import { X, DollarSign, ArrowUpRight, ArrowDownRight, AlertCircle } from 'lucide-react';

interface FiatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialMode?: 'deposit' | 'withdraw';
}

export const FiatModal: React.FC<FiatModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'deposit',
}) => {
  const { showToast } = useToast();
  const { format } = useCurrency();
  const [mode, setMode] = useState<'deposit' | 'withdraw'>(initialMode);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid positive dollar amount.');
      return;
    }

    setLoading(true);

    try {
      const endpoint = mode === 'deposit' ? '/portfolio/fiat-deposit' : '/portfolio/fiat-withdraw';
      const response = await api.post(endpoint, { amount: numAmount });

      showToast(
        'success',
        mode === 'deposit' ? 'Fiat Deposited' : 'Fiat Withdrawn',
        response.data.message
      );

      setAmount('');
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || `Failed to process ${mode}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose}></div>

      <div className="relative w-full max-w-md bg-[#09090b] border border-border rounded-3xl shadow-2xl p-6 md:p-8 z-10 animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-text-muted hover:text-text-primary transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className={`h-10 w-10 flex items-center justify-center rounded-xl border ${
            mode === 'deposit'
              ? 'bg-success/10 text-success border-success/20'
              : 'bg-danger/10 text-danger border-danger/20'
          }`}>
            {mode === 'deposit' ? <ArrowUpRight className="h-5.5 w-5.5" /> : <ArrowDownRight className="h-5.5 w-5.5" />}
          </div>
          <div>
            <h3 className="text-base font-bold text-text-primary">
              {mode === 'deposit' ? 'Deposit Fiat Reserve' : 'Withdraw Fiat Reserve'}
            </h3>
            <p className="text-xs text-text-secondary">Simulated USD bank transfer gateway</p>
          </div>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-2 gap-2 bg-[#121216]/50 p-1 border border-border rounded-xl mb-6">
          <button
            type="button"
            onClick={() => setMode('deposit')}
            className={`py-2 rounded-lg text-xs font-bold transition-all ${
              mode === 'deposit'
                ? 'bg-success text-white shadow-glow-success'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Deposit (+)
          </button>
          <button
            type="button"
            onClick={() => setMode('withdraw')}
            className={`py-2 rounded-lg text-xs font-bold transition-all ${
              mode === 'withdraw'
                ? 'bg-danger text-white shadow-glow-danger'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Withdraw (-)
          </button>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-danger/20 bg-danger/5 p-3 text-xs text-danger">
            <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
              Amount (USD)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted pointer-events-none">
                <DollarSign className="h-4 w-4" />
              </span>
              <input
                type="number"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 5000"
                className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 pl-10 pr-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-indigo-500/50"
                required
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            {[1000, 5000, 10000, 25000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(preset.toString())}
                className="flex-1 py-1.5 bg-white/5 border border-border hover:bg-white/10 rounded-lg text-[10px] font-bold text-text-secondary transition-all"
              >
                +{format(preset, 0, 0)}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full flex items-center justify-center gap-2 rounded-xl text-xs font-bold py-3.5 mt-6 transition-all duration-300 shadow-glow-primary disabled:opacity-50 ${
              mode === 'deposit' ? 'bg-success hover:bg-success-hover text-white' : 'bg-danger hover:bg-danger-hover text-white'
            }`}
          >
            {loading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-t-2 border-r-2 border-white"></div>
            ) : (
              `Confirm Fiat ${mode === 'deposit' ? 'Deposit' : 'Withdrawal'}`
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
