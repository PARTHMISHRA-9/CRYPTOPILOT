import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import type { IHolding, ICoin } from '../types';
import { SVGDonutChart } from '../components/SVGDonutChart';
import { exportHoldingsToCSV } from '../utils/csvExporter';
import { exportPortfolioToPDF } from '../utils/pdfExporter';
import { FiatModal } from '../components/FiatModal';
import { 
  Plus, 
  Wallet, 
  RefreshCw, 
  AlertCircle, 
  X, 
  Coins, 
  Activity,
  DollarSign,
  Download,
  FileText,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

export const Portfolio: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { format } = useCurrency();

  const [holdings, setHoldings] = useState<IHolding[]>([]);
  const [coins, setCoins] = useState<ICoin[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [fiatModalOpen, setFiatModalOpen] = useState(false);
  const [fiatMode, setFiatMode] = useState<'deposit' | 'withdraw'>('deposit');
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [selectedCoinId, setSelectedCoinId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);

    try {
      // Load both holdings and live market data in parallel
      const [holdingsRes, marketRes] = await Promise.all([
        api.get('/portfolio'),
        api.get('/market')
      ]);

      setHoldings(holdingsRes.data);
      setCoins(marketRes.data);

      // Pre-select the first coin in the dropdown if available
      if (marketRes.data.length > 0) {
        setSelectedCoinId(marketRes.data[0].id);
      }
    } catch (err: any) {
      console.error('Error loading portfolio data:', err);
      setError(err.response?.data?.message || 'Failed to sync ledger. Check server/database connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const coin = coins.find(c => c.id === selectedCoinId);
    if (!coin) {
      setFormError('Please select a valid cryptocurrency');
      return;
    }

    const qtyNumber = Number(quantity);
    if (isNaN(qtyNumber) || qtyNumber <= 0) {
      setFormError('Quantity must be a positive number');
      return;
    }

    setFormLoading(true);

    try {
      await api.post('/portfolio', {
        coinId: coin.id,
        symbol: coin.symbol,
        name: coin.name,
        quantity: qtyNumber,
      });

      // Reset form and reload
      setQuantity('');
      setModalOpen(false);
      loadData(true);
    } catch (err: any) {
      console.error('Error saving asset:', err);
      setFormError(err.response?.data?.message || 'Failed to save transaction to database');
    } finally {
      setFormLoading(false);
    }
  };

  // Helper to map live prices to holdings
  const getHoldingDetails = (holding: IHolding) => {
    const liveCoin = coins.find(c => c.id === holding.coinId);
    const currentPrice = liveCoin?.current_price || 0;
    const value = holding.quantity * currentPrice;
    const image = liveCoin?.image || 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png';
    return {
      currentPrice,
      value,
      image
    };
  };

  // Sum total value of holdings
  const totalLedgerValue = holdings.reduce((sum, h) => {
    const { value } = getHoldingDetails(h);
    return sum + value;
  }, 0);

  const cashBalance = user?.cashBalance || 100000;
  const totalNetWorth = totalLedgerValue + cashBalance;

  // Trigger CSV export
  const handleExportCSV = () => {
    const dataToExport = holdings.map((h) => {
      const { currentPrice, value } = getHoldingDetails(h);
      return {
        name: h.name,
        symbol: h.symbol,
        quantity: h.quantity,
        currentPrice,
        value,
      };
    });
    exportHoldingsToCSV(dataToExport);
  };

  // Trigger PDF Statement export
  const handleExportPDF = async () => {
    try {
      const txRes = await api.get('/portfolio/transactions');
      const mappedHoldings = holdings.map((h) => {
        const { currentPrice, value } = getHoldingDetails(h);
        return {
          name: h.name,
          symbol: h.symbol,
          quantity: h.quantity,
          currentPrice,
          value,
        };
      });

      exportPortfolioToPDF({
        userName: user?.name || 'Valued Client',
        userEmail: user?.email || 'user@cryptopilot.io',
        date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
        totalPortfolioValue: totalLedgerValue,
        cashBalance,
        totalNetWorth,
        holdings: mappedHoldings,
        transactions: txRes.data,
      });
    } catch (err) {
      console.error('Error exporting PDF statement:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">Portfolio Holdings</h2>
          <p className="text-sm text-text-secondary">
            Manage your verified cryptographically backed assets and cash reserves.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => loadData(true)}
            className="flex items-center justify-center p-2.5 border border-border hover:border-border-hover bg-white/5 hover:bg-white/10 text-text-secondary hover:text-text-primary rounded-xl transition-all"
            title="Refresh Ledger"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          
          <button
            onClick={handleExportCSV}
            disabled={holdings.length === 0}
            className="flex items-center gap-2 px-3.5 py-2.5 border border-border hover:border-border-hover bg-white/5 hover:bg-white/10 text-xs font-semibold text-text-secondary hover:text-text-primary rounded-xl transition-all disabled:opacity-40"
            title="Download CSV Ledger"
          >
            <Download className="h-4 w-4" />
            CSV
          </button>

          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-3.5 py-2.5 border border-border hover:border-border-hover bg-white/5 hover:bg-white/10 text-xs font-semibold text-text-secondary hover:text-text-primary rounded-xl transition-all"
            title="Download PDF Statement"
          >
            <FileText className="h-4 w-4 text-indigo-400" />
            PDF Statement
          </button>

          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-xs font-semibold text-white rounded-xl shadow-glow-primary transition-all duration-300 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            Add Asset
          </button>
        </div>
      </div>

      {/* ERROR SUMMARY */}
      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger animate-pulse">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold">Sync Failed</h4>
            <p className="mt-0.5 text-xs opacity-90">{error}</p>
          </div>
        </div>
      )}

      {/* OVERVIEW PANEL GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* TOTAL NET WORTH */}
        <div className="md:col-span-2 glass-panel rounded-3xl p-8 relative overflow-hidden shadow-glass-md flex flex-col justify-between">
          <div className="absolute top-[-30px] right-[-30px] w-60 h-60 rounded-full bg-indigo-500/5 blur-[80px] pointer-events-none"></div>
          <div>
            <div className="flex items-center gap-2 text-text-secondary mb-3">
              <Wallet className="h-4.5 w-4.5 text-text-muted" />
              <span className="text-xs font-semibold uppercase tracking-wider">Estimated Total Net Worth</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl md:text-5xl font-bold tracking-tight text-text-primary">
                {format(totalNetWorth)}
              </span>
            </div>
          </div>
          <div className="border-t border-border/60 pt-6 mt-8 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div>
              <span className="text-[10px] text-text-muted uppercase font-bold tracking-wider block">Crypto Allocation</span>
              <span className="font-bold text-text-primary mt-0.5 block">{format(totalLedgerValue)}</span>
            </div>
            <div className="h-8 w-px bg-border hidden sm:block"></div>
            <div>
              <span className="text-[10px] text-text-muted uppercase font-bold tracking-wider block">Simulated Cash Balance</span>
              <span className="font-bold text-text-primary mt-0.5 block">{format(cashBalance)}</span>
            </div>
          </div>
        </div>

        {/* FIAT GATEWAY CARD */}
        <div className="glass-panel rounded-3xl p-8 shadow-glass-md flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary block mb-3">
              Fiat Cash Reserve
            </span>
            <span className="text-3xl font-bold text-text-primary block">
              {format(cashBalance)}
            </span>
            <p className="text-xs text-text-muted mt-2 leading-relaxed">
              Available liquid funds to execute instant paper trading buy orders.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-6">
            <button
              onClick={() => {
                setFiatMode('deposit');
                setFiatModalOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 py-2.5 bg-success/10 hover:bg-success/20 border border-success/20 text-success rounded-xl text-xs font-bold transition-all"
            >
              <ArrowUpRight className="h-4 w-4" /> Deposit
            </button>
            <button
              onClick={() => {
                setFiatMode('withdraw');
                setFiatModalOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 py-2.5 bg-danger/10 hover:bg-danger/20 border border-danger/20 text-danger rounded-xl text-xs font-bold transition-all"
            >
              <ArrowDownRight className="h-4 w-4" /> Withdraw
            </button>
          </div>
        </div>
      </div>

      {/* DETAILED CONTENT: SIDE-BY-SIDE GRID */}
      {holdings.length === 0 && !loading ? (
        <div className="glass-panel rounded-3xl p-6 shadow-glass-md text-center py-16">
          <div className="h-12 w-12 flex items-center justify-center rounded-2xl bg-white/5 border border-border text-text-muted mb-4 mx-auto">
            <Coins className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-semibold text-text-primary">Your portfolio is empty</h3>
          <p className="text-xs text-text-secondary mt-1 max-w-sm mx-auto">
            Start logging your holdings by clicking the "Add Asset" button to record transactions securely on MongoDB.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="mt-6 inline-flex items-center gap-2 px-4 py-2 border border-border hover:border-indigo-500/30 bg-white/5 text-xs font-semibold text-text-secondary hover:text-indigo-400 rounded-xl transition-all"
          >
            Add Asset Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* HOLDINGS TABLE (Col span 2) */}
          <div className="lg:col-span-2 glass-panel rounded-3xl p-6 shadow-glass-md overflow-hidden h-fit">
            {loading ? (
              <div className="space-y-4">
                <div className="h-10 w-full bg-white/[0.03] rounded-xl shimmer"></div>
                {[...Array(4)].map((_, idx) => (
                  <div key={idx} className="flex items-center justify-between py-4 border-b border-border/40">
                    <div className="h-4 w-1/4 bg-white/[0.03] rounded shimmer"></div>
                    <div className="h-4 w-20 bg-white/[0.03] rounded shimmer"></div>
                    <div className="h-4 w-20 bg-white/[0.03] rounded shimmer"></div>
                    <div className="h-4 w-24 bg-white/[0.03] rounded shimmer"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border text-[10px] font-bold uppercase tracking-widest text-text-muted">
                      <th className="py-3 px-4">Asset Name</th>
                      <th className="py-3 px-4">Quantity</th>
                      <th className="py-3 px-4">Live Price</th>
                      <th className="py-3 px-4">Holding Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40 text-xs">
                    {holdings.map((h) => {
                      const { currentPrice, value, image } = getHoldingDetails(h);
                      return (
                        <tr key={h._id} className="hover:bg-white/[0.01] transition-colors">
                          <td className="py-4 px-4 font-semibold text-text-primary">
                            <div className="flex items-center gap-3">
                              <img
                                src={image}
                                alt={h.name}
                                className="h-8 w-8 rounded-full object-cover bg-zinc-800"
                              />
                              <div>
                                <span className="text-sm block">{h.name}</span>
                                <span className="text-[10px] uppercase font-bold text-text-muted mt-0.5 tracking-wider">{h.symbol}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-text-secondary font-medium">
                            {h.quantity.toLocaleString('en-US', { maximumFractionDigits: 6 })}
                          </td>
                          <td className="py-4 px-4 text-text-primary font-semibold">
                            {currentPrice > 0 ? format(currentPrice) : '--'}
                          </td>
                          <td className="py-4 px-4 text-text-primary font-bold text-sm">
                            {format(value)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* DISTRIBUTION CHART (Col span 1) */}
          <div className="glass-panel rounded-3xl p-6 shadow-glass-md flex flex-col h-fit">
            <h3 className="text-base font-semibold text-text-primary border-b border-border/60 pb-4 mb-4">
              Asset Allocation Weights
            </h3>
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12 gap-4">
                <div className="h-36 w-36 rounded-full border-4 border-t-indigo-500 border-r-indigo-500 border-b-zinc-800 border-l-zinc-800 animate-spin"></div>
                <div className="h-3 w-20 bg-white/[0.03] rounded shimmer"></div>
              </div>
            ) : (
              <SVGDonutChart 
                data={holdings.map((h) => {
                  const { value } = getHoldingDetails(h);
                  return {
                    name: h.name,
                    symbol: h.symbol,
                    value,
                  };
                })}
              />
            )}
          </div>
        </div>
      )}

      {/* ADD ASSET MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setModalOpen(false)}></div>
          
          <div className="relative w-full max-w-md bg-[#09090b] border border-border rounded-3xl shadow-2xl p-6 md:p-8 z-10 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 text-text-muted hover:text-text-primary"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Activity className="h-5.5 w-5.5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-text-primary">Add Asset Holding</h3>
                <p className="text-xs text-text-secondary">Log a new cryptocurrency acquisition</p>
              </div>
            </div>

            {formError && (
              <div className="mb-5 flex items-start gap-2 rounded-xl border border-danger/20 bg-danger/5 p-3 text-xs text-danger">
                <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAddAsset} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  Select Cryptocurrency
                </label>
                <select
                  value={selectedCoinId}
                  onChange={(e) => setSelectedCoinId(e.target.value)}
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-3.5 text-sm text-text-primary focus:outline-none focus:border-indigo-500/50"
                  required
                >
                  {coins.map((coin) => (
                    <option key={coin.id} value={coin.id} className="bg-background">
                      {coin.name} ({coin.symbol.toUpperCase()}) - ${coin.current_price.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                  Quantity
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted pointer-events-none">
                    <DollarSign className="h-4 w-4" />
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g. 0.045 or 12.5"
                    className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 pl-10 pr-4 text-sm text-text-primary placeholder:text-text-muted input-glow transition-all duration-300"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={formLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-sm font-semibold text-white py-3.5 mt-6 transition-all duration-300 shadow-glow-primary disabled:opacity-50"
              >
                {formLoading ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-t-2 border-r-2 border-white"></div>
                ) : (
                  'Log Holding'
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* FIAT DEPOSIT/WITHDRAWAL MODAL */}
      <FiatModal
        isOpen={fiatModalOpen}
        onClose={() => setFiatModalOpen(false)}
        onSuccess={() => {
          refreshUser();
          loadData(true);
        }}
        initialMode={fiatMode}
      />
    </div>
  );
};
