import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import type { ICoin, ITransaction } from '../types';
import { TradingViewChart } from '../components/TradingViewChart';
import { 
  TrendingUp, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownRight, 
  AlertCircle,
  RefreshCw,
  Clock
} from 'lucide-react';

export const TradingTerminal: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [coins, setCoins] = useState<ICoin[]>([]);
  const [transactions, setTransactions] = useState<ITransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [tradeLoading, setTradeLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // User Cash Balance State (instantly synchronized on simulated trades)
  const [cashBalance, setCashBalance] = useState(user?.cashBalance || 100000);

  // Form States
  const [selectedCoinId, setSelectedCoinId] = useState('');
  const [tradeType, setTradeType] = useState<'buy' | 'sell'>('buy');
  const [quantity, setQuantity] = useState('');

  const loadTradingData = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);

    try {
      const [marketRes, transactionsRes, userRes] = await Promise.all([
        api.get('/market'),
        api.get('/portfolio/transactions'),
        api.get('/auth/me')
      ]);

      setCoins(marketRes.data);
      setTransactions(transactionsRes.data);
      setCashBalance(userRes.data.cashBalance);

      if (marketRes.data.length > 0 && !selectedCoinId) {
        setSelectedCoinId(marketRes.data[0].id);
      }
    } catch (err: any) {
      console.error('Error loading trading details:', err);
      setError('Failed to sync trading parameters. Check connections.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTradingData();
  }, []);

  const selectedCoin = coins.find((c) => c.id === selectedCoinId);
  const livePrice = selectedCoin?.current_price || 0;
  const qtyNumber = Number(quantity);
  const totalCost = isNaN(qtyNumber) ? 0 : qtyNumber * livePrice;


  const handleExecuteTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCoin) return;

    if (isNaN(qtyNumber) || qtyNumber <= 0) {
      showToast('error', 'Invalid Quantity', 'Please specify a positive trade amount.');
      return;
    }

    setTradeLoading(true);

    try {
      const response = await api.post('/portfolio/trade', {
        coinId: selectedCoin.id,
        symbol: selectedCoin.symbol,
        name: selectedCoin.name,
        type: tradeType,
        quantity: qtyNumber,
        price: livePrice,
      });

      showToast(
        'success',
        'Order Executed',
        `Successfully ${tradeType === 'buy' ? 'bought' : 'sold'} ${qtyNumber} ${selectedCoin.symbol.toUpperCase()} at $${livePrice.toLocaleString()}`
      );

      // Reset form quantity
      setQuantity('');

      // Update cash balance and re-fetch transaction history
      setCashBalance(response.data.cashBalance);
      loadTradingData(true);
    } catch (err: any) {
      console.error('Trading order error:', err);
      showToast('error', 'Execution Failed', err.response?.data?.message || 'Failed to complete order');
    } finally {
      setTradeLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">Simulated Paper Trading</h2>
          <p className="text-sm text-text-secondary">
            Execute mock buy and sell orders at live market rates using simulated USD capital.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => loadTradingData(true)}
            className="flex items-center justify-center p-2.5 border border-border hover:border-border-hover bg-white/5 hover:bg-white/10 text-text-secondary hover:text-text-primary rounded-xl transition-all"
            title="Refresh Terminal"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger animate-pulse">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold">Sync Failed</h4>
            <p className="mt-0.5 text-xs opacity-90">{error}</p>
          </div>
        </div>
      )}

      {/* TOP SECTION: TRADING WIDGET & TRADINGVIEW CHART SIDE-BY-SIDE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ORDER ENTRY FORM (Col span 1) */}
        <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md flex flex-col justify-between h-fit relative overflow-hidden">
          <div className="absolute top-[-30px] right-[-30px] w-60 h-60 rounded-full bg-indigo-500/5 blur-[80px] pointer-events-none"></div>
          <div>
            <div className="flex items-center justify-between border-b border-border/40 pb-4 mb-6">
              <div className="flex items-center gap-2">
                <Wallet className="h-4.5 w-4.5 text-indigo-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-text-primary">Order Ticket</span>
              </div>
              <span className="text-xs font-bold text-success bg-success/15 border border-success/20 px-2.5 py-0.5 rounded-full">
                Paper Trading Mode
              </span>
            </div>

            {/* Simulated Balance glance */}
            <div className="bg-[#121216]/50 border border-border rounded-2xl p-4 mb-6">
              <span className="text-[10px] font-bold text-text-secondary uppercase tracking-widest block mb-1">
                Simulated Balance
              </span>
              <span className="text-xl font-black text-text-primary">
                ${cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-xs font-bold text-text-secondary ml-1.5">USD</span>
            </div>

            <form onSubmit={handleExecuteTrade} className="space-y-4">
              {/* Token Selector */}
              <div>
                <label className="block text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-2">
                  Select Asset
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

              {/* Order Type Toggle */}
              <div>
                <label className="block text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-2">
                  Order Type
                </label>
                <div className="grid grid-cols-2 gap-2 bg-[#121216]/50 p-1 border border-border rounded-xl">
                  <button
                    type="button"
                    onClick={() => setTradeType('buy')}
                    className={`py-2 rounded-lg text-xs font-bold transition-all ${
                      tradeType === 'buy'
                        ? 'bg-success text-white shadow-glow-success'
                        : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    BUY
                  </button>
                  <button
                    type="button"
                    onClick={() => setTradeType('sell')}
                    className={`py-2 rounded-lg text-xs font-bold transition-all ${
                      tradeType === 'sell'
                        ? 'bg-danger text-white shadow-glow-danger'
                        : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    SELL
                  </button>
                </div>
              </div>

              {/* Order Quantity */}
              <div>
                <label className="block text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-2">
                  Quantity
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g. 0.05"
                    className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-indigo-500/50"
                    required
                  />
                  <span className="absolute right-4 inset-y-0 flex items-center text-xs font-bold text-text-muted">
                    {selectedCoin?.symbol.toUpperCase() || 'UNIT'}
                  </span>
                </div>
              </div>

              {/* Summary calculations */}
              <div className="bg-[#121216]/20 border border-border/40 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Estimated live Rate</span>
                  <span className="font-semibold text-text-primary">${livePrice.toLocaleString()}</span>
                </div>
                <div className="flex justify-between border-t border-border/40 pt-2 font-bold">
                  <span className="text-text-secondary">Order Valuation</span>
                  <span className="text-text-primary">${totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={tradeLoading || loading || !selectedCoin}
                className={`w-full flex items-center justify-center gap-2 rounded-xl text-xs font-bold py-4 mt-6 transition-all duration-300 disabled:opacity-50 ${
                  tradeType === 'buy'
                    ? 'bg-success hover:bg-success-hover text-white shadow-glow-success'
                    : 'bg-danger hover:bg-danger-hover text-white shadow-glow-danger'
                }`}
              >
                {tradeLoading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-t-2 border-r-2 border-white"></div>
                ) : (
                  `Execute simulated ${tradeType.toUpperCase()} Order`
                )}
              </button>
            </form>
          </div>
        </div>

        {/* TRADINGVIEW CANDLESTICK CHART CONTAINER (Col span 2) */}
        <div className="lg:col-span-2 glass-panel rounded-3xl p-6 shadow-glass-md overflow-hidden min-h-[420px]">
          {loading ? (
            <div className="h-full flex items-center justify-center flex-col gap-4 py-32">
              <div className="h-10 w-10 border-4 border-t-indigo-500 border-r-indigo-500 border-b-zinc-800 border-l-zinc-800 rounded-full animate-spin"></div>
              <span className="text-xs text-text-secondary">Initialising Interactive TradingView Chart...</span>
            </div>
          ) : (
            <TradingViewChart coinId={selectedCoin?.id || 'bitcoin'} symbol={selectedCoin?.symbol || 'btc'} />
          )}
        </div>
      </div>

      {/* RECENT TRANSACTION HISTORY */}
      <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-glass-md overflow-hidden">
        <h3 className="text-base font-semibold text-text-primary mb-4 pb-4 border-b border-border/40 flex items-center gap-2">
          <Clock className="h-4.5 w-4.5 text-indigo-400" />
          Simulated Transactions Ledger
        </h3>

        {loading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, idx) => (
              <div key={idx} className="h-10 bg-white/[0.03] rounded-xl shimmer"></div>
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-10 text-text-muted flex flex-col items-center justify-center">
            <TrendingUp className="h-8 w-8 text-text-muted/40 mb-2.5" />
            <p className="text-xs">No paper trades logged in history. Execute orders above to populate logs.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-[10px] font-bold uppercase tracking-widest text-text-muted">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Asset</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Quantity</th>
                  <th className="py-3 px-4">Exec Rate</th>
                  <th className="py-3 px-4 text-right">Valuation (USD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 text-xs">
                {transactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-white/[0.01] transition-colors">
                    <td className="py-3.5 px-4 text-text-muted">{new Date(tx.createdAt).toLocaleString()}</td>
                    <td className="py-3.5 px-4 font-semibold text-text-primary">
                      {tx.name} ({tx.symbol.toUpperCase()})
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        tx.type === 'buy'
                          ? 'bg-success/10 text-success border-success/20'
                          : 'bg-danger/10 text-danger border-danger/20'
                      }`}>
                        {tx.type === 'buy' ? (
                          <ArrowUpRight className="h-3 w-3" />
                        ) : (
                          <ArrowDownRight className="h-3 w-3" />
                        )}
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-text-secondary font-medium">{tx.quantity.toLocaleString()}</td>
                    <td className="py-3.5 px-4 text-text-primary">${tx.price.toLocaleString()}</td>
                    <td className="py-3.5 px-4 text-text-primary font-bold text-right">${tx.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
