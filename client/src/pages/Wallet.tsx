import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { FiatModal } from '../components/FiatModal';
import type { ITransaction } from '../types';
import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Landmark,
  Trash2,
  Wallet,
} from 'lucide-react';

interface SavedAccount {
  id: string;
  bankCode: string;
  bankName: string;
  accountHolderName: string;
  accountLast4: string;
  ifsc: string;
}

export const WalletPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { format } = useCurrency();
  const [fiatOpen, setFiatOpen] = useState(false);
  const [fiatMode, setFiatMode] = useState<'deposit' | 'withdraw'>('deposit');
  const [transactions, setTransactions] = useState<ITransaction[]>([]);
  const [saved, setSaved] = useState<SavedAccount[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [txRes, accRes] = await Promise.all([
        api.get('/portfolio/transactions'),
        api.get('/banks/accounts'),
      ]);
      setTransactions(txRes.data.filter((t: ITransaction) => t.type === 'deposit' || t.type === 'withdraw'));
      setSaved(accRes.data);
      await refreshUser();
    } catch (err) {
      console.error('Failed to load wallet', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const removeAccount = async (id: string) => {
    try {
      await api.delete(`/banks/accounts/${id}`);
      setSaved((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      console.error('Failed to remove beneficiary', err);
    }
  };

  const cashBalance = user?.cashBalance || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text-primary">Bank wallet</h2>
          <p className="text-sm text-text-secondary mt-1">
            Indian and international banks with logos. Deposits use Razorpay UPI collect; withdrawals need account number, UPI ID, and confirmation.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel rounded-3xl p-8">
          <div className="flex items-center gap-2 text-text-secondary mb-3">
            <Wallet className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Available cash</span>
          </div>
          <p className="text-4xl font-bold text-text-primary">{format(cashBalance)}</p>
          <p className="text-xs text-text-muted mt-3 max-w-xl">
            Ledger is USD internally. UPI amounts are INR via Razorpay. Switch the header currency to view INR.
          </p>
          <div className="grid grid-cols-2 gap-2 mt-8 max-w-sm">
            <button
              onClick={() => {
                setFiatMode('deposit');
                setFiatOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 py-2.5 bg-success/10 hover:bg-success/20 border border-success/20 text-success rounded-xl text-xs font-bold"
            >
              <ArrowUpRight className="h-4 w-4" /> Deposit
            </button>
            <button
              onClick={() => {
                setFiatMode('withdraw');
                setFiatOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 py-2.5 bg-danger/10 hover:bg-danger/20 border border-danger/20 text-danger rounded-xl text-xs font-bold"
            >
              <ArrowDownRight className="h-4 w-4" /> Withdraw
            </button>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Landmark className="h-4 w-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-text-primary">Saved beneficiaries</h3>
          </div>
          {saved.length === 0 ? (
            <p className="text-xs text-text-muted">Save a bank account when you withdraw.</p>
          ) : (
            <ul className="space-y-2">
              {saved.map((a) => (
                <li
                  key={a.id}
                  className="flex items-start justify-between gap-2 border border-border rounded-xl p-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-text-primary">{a.bankName}</p>
                    <p className="text-[10px] text-text-muted mt-0.5">
                      {a.accountHolderName} · ••••{a.accountLast4}
                    </p>
                    <p className="text-[10px] text-text-muted">{a.ifsc}</p>
                  </div>
                  <button
                    onClick={() => removeAccount(a.id)}
                    className="text-text-muted hover:text-danger p-1"
                    title="Remove"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="glass-panel rounded-3xl p-6 md:p-8 overflow-hidden">
        <h3 className="text-base font-semibold text-text-primary mb-4 pb-4 border-b border-border/40 flex items-center gap-2">
          <Building2 className="h-4 w-4 text-indigo-400" />
          Bank transfer history
        </h3>
        {loading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-10 bg-white/[0.03] rounded-xl shimmer" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <p className="text-xs text-text-muted py-8 text-center">No deposits or withdrawals yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-[10px] font-bold uppercase tracking-widest text-text-muted">
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Bank</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 text-xs">
                {transactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-white/[0.01]">
                    <td className="py-3.5 px-4 text-text-muted">{new Date(tx.createdAt).toLocaleString()}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          tx.type === 'deposit'
                            ? 'bg-success/10 text-success border-success/20'
                            : 'bg-danger/10 text-danger border-danger/20'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-text-primary font-medium">
                      {tx.bankName || '—'}
                      {tx.accountLast4 ? (
                        <span className="block text-[10px] text-text-muted">••••{tx.accountLast4}</span>
                      ) : null}
                    </td>
                    <td className="py-3.5 px-4 text-text-secondary uppercase">{tx.method || '—'}</td>
                    <td className="py-3.5 px-4 text-[10px] uppercase text-text-muted">{tx.status || 'completed'}</td>
                    <td className="py-3.5 px-4 text-text-muted font-mono text-[10px]">{tx.referenceId || '—'}</td>
                    <td className="py-3.5 px-4 text-right font-bold text-text-primary">{format(tx.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <FiatModal
        isOpen={fiatOpen}
        onClose={() => setFiatOpen(false)}
        onSuccess={load}
        initialMode={fiatMode}
      />
    </div>
  );
};
