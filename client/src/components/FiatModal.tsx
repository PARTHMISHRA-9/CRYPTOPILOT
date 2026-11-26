import React, { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { useToast } from './Toast';
import { useAuth } from '../context/AuthContext';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import {
  X,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
  Search,
  Landmark,
  CheckCircle2,
} from 'lucide-react';

const stripePromise = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ? loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY) : null;

const StripeDepositForm: React.FC<{ onSuccess: () => void; onError: (message: string) => void }> = ({ onSuccess, onError }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [confirming, setConfirming] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setConfirming(true);
    const result = await stripe.confirmPayment({ elements, confirmParams: { return_url: window.location.href }, redirect: 'if_required' });
    setConfirming(false);
    if (result.error) onError(result.error.message || 'Card payment failed');
    else if (result.paymentIntent?.status === 'succeeded') onSuccess();
  };
  return <form onSubmit={submit} className="space-y-3"><PaymentElement /><button disabled={!stripe || confirming} className="w-full rounded-xl bg-indigo-500 py-3 text-xs font-bold text-white disabled:opacity-50">{confirming ? 'Confirming payment…' : 'Pay securely with Stripe'}</button></form>;
};

interface Bank {
  code: string;
  name: string;
  country: string;
  region: 'india' | 'international';
  ifscPrefix?: string;
  logoUrl: string;
}

interface SavedAccount {
  id: string;
  bankCode: string;
  bankName: string;
  accountHolderName: string;
  accountLast4: string;
  ifsc: string;
}

interface FiatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialMode?: 'deposit' | 'withdraw';
}

const BankMark: React.FC<{ bank: Bank; size?: string }> = ({ bank, size = 'h-6 w-6' }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className={`${size} rounded-md bg-indigo-500/20 text-indigo-300 text-[9px] font-bold flex items-center justify-center shrink-0`}>
        {bank.name.slice(0, 2).toUpperCase()}
      </span>
    );
  }
  return (
    <img
      src={bank.logoUrl}
      alt=""
      className={`${size} rounded-md bg-white object-contain shrink-0`}
      onError={() => setFailed(true)}
    />
  );
};

export const FiatModal: React.FC<FiatModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'deposit',
}) => {
  const { showToast } = useToast();
  const { refreshUser } = useAuth();
  const [mode, setMode] = useState<'deposit' | 'withdraw'>(initialMode);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gatewayOk, setGatewayOk] = useState<boolean | null>(null);
  const [stripeOk, setStripeOk] = useState(false);
  const [depositMethod, setDepositMethod] = useState<'upi' | 'stripe'>('upi');
  const [stripeSecret, setStripeSecret] = useState<string | null>(null);

  const [banks, setBanks] = useState<Bank[]>([]);
  const [saved, setSaved] = useState<SavedAccount[]>([]);
  const [region, setRegion] = useState<'all' | 'india' | 'international'>('all');
  const [bankQuery, setBankQuery] = useState('');
  const [bankCode, setBankCode] = useState('');
  const [upiId, setUpiId] = useState('');
  const [upiName, setUpiName] = useState<string | null>(null);
  const [upiChecking, setUpiChecking] = useState(false);
  const [contact, setContact] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [saveBeneficiary, setSaveBeneficiary] = useState(true);
  const [selectedSavedId, setSelectedSavedId] = useState('');
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [collectSent, setCollectSent] = useState<{ referenceId: string; message: string } | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setCollectSent(null);
    setError(null);
    setConfirmWithdraw(false);
  }, [initialMode, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const load = async () => {
      try {
        const [banksRes, savedRes, gwRes] = await Promise.all([
          api.get('/banks'),
          api.get('/banks/accounts'),
          api.get('/wallet/gateway'),
        ]);
        setBanks(banksRes.data);
        setSaved(savedRes.data);
        setGatewayOk(Boolean(gwRes.data?.configured));
        setStripeOk(Boolean(gwRes.data?.stripeConfigured));
      } catch (err) {
        console.error('Failed to load banks', err);
      }
    };
    load();
  }, [isOpen]);

  const selectedBank = banks.find((b) => b.code === bankCode);

  const filteredBanks = useMemo(() => {
    const q = bankQuery.trim().toLowerCase();
    return banks.filter((b) => {
      if (region !== 'all' && b.region !== region) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.country.toLowerCase().includes(q) ||
        (b.ifscPrefix && b.ifscPrefix.toLowerCase().includes(q))
      );
    });
  }, [banks, bankQuery, region]);

  const applySaved = (id: string) => {
    setSelectedSavedId(id);
    const acc = saved.find((s) => s.id === id);
    if (!acc) return;
    setBankCode(acc.bankCode);
    setAccountHolderName(acc.accountHolderName);
    setIfsc(acc.ifsc);
    setAccountNumber('');
    setBankQuery(acc.bankName);
  };

  const verifyUpi = async () => {
    if (!upiId.trim()) return;
    setUpiChecking(true);
    setUpiName(null);
    setError(null);
    try {
      const { data } = await api.post('/wallet/upi/validate', { upiId });
      if (data.valid) {
        setUpiName(data.customerName || 'Verified UPI');
      }
    } catch (err: any) {
      setUpiName(null);
      setError(err.response?.data?.message || 'UPI ID is not valid');
    } finally {
      setUpiChecking(false);
    }
  };

  useEffect(() => {
    if (!collectSent?.referenceId) return;
    const timer = setInterval(async () => {
      try {
        const { data } = await api.get(`/wallet/deposit/${collectSent.referenceId}`);
        if (data.status === 'completed') {
          clearInterval(timer);
          showToast('success', 'Deposit received', 'UPI payment captured. Wallet credited.');
          await refreshUser();
          onSuccess();
          onClose();
        }
        if (data.status === 'failed') {
          clearInterval(timer);
          setError('UPI collect failed or expired. Try again.');
          setCollectSent(null);
        }
      } catch {
        /* keep polling */
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [collectSent, onClose, onSuccess, refreshUser, showToast]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Enter amount in INR.');
      return;
    }
    if ((mode === 'withdraw' || depositMethod === 'upi') && !bankCode) {
      setError('Select a bank.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'deposit' && depositMethod === 'stripe') {
        const { data } = await api.post('/wallet/deposit/stripe-intent', { amount: numAmount });
        setStripeSecret(data.clientSecret);
      } else if (mode === 'deposit') {
        const { data } = await api.post('/wallet/deposit/upi-collect', {
          amountInr: numAmount,
          upiId,
          bankCode,
          contact,
        });
        setCollectSent({ referenceId: data.referenceId, message: data.message });
        showToast('success', 'UPI collect sent', data.message);
      } else {
        const { data } = await api.post('/wallet/withdraw', {
          amountInr: numAmount,
          bankCode,
          accountNumber,
          ifsc,
          accountHolderName,
          upiId,
          confirm: confirmWithdraw,
          saveBeneficiary,
        });
        showToast('success', 'Withdrawal submitted', data.message);
        setAmount('');
        setAccountNumber('');
        await refreshUser();
        onSuccess();
        onClose();
      }
    } catch (err: any) {
      setError(err.response?.data?.message || `Failed to process ${mode}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose}></div>

      <div className="relative w-full max-w-lg bg-[#09090b] border border-border rounded-3xl shadow-2xl p-6 md:p-8 z-10 max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 text-text-muted hover:text-text-primary">
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div
            className={`h-10 w-10 flex items-center justify-center rounded-xl border ${
              mode === 'deposit' ? 'bg-success/10 text-success border-success/20' : 'bg-danger/10 text-danger border-danger/20'
            }`}
          >
            {mode === 'deposit' ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />}
          </div>
          <div>
            <h3 className="text-base font-bold text-text-primary">
              {mode === 'deposit' ? 'UPI deposit' : 'Bank withdrawal'}
            </h3>
            <p className="text-xs text-text-secondary">
              Razorpay UPI — live collect / IMPS when keys are configured
            </p>
          </div>
        </div>

        {gatewayOk === false && (
          <div className="mb-4 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
            Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to server/.env, then restart the API. Without keys, NPCI will not send a collect request.
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 bg-[#121216]/50 p-1 border border-border rounded-xl mb-5">
          <button type="button" onClick={() => setMode('deposit')} className={`py-2 rounded-lg text-xs font-bold ${mode === 'deposit' ? 'bg-success text-white' : 'text-text-secondary'}`}>
            Deposit
          </button>
          <button type="button" onClick={() => setMode('withdraw')} className={`py-2 rounded-lg text-xs font-bold ${mode === 'withdraw' ? 'bg-danger text-white' : 'text-text-secondary'}`}>
            Withdraw
          </button>
        </div>

        {mode === 'deposit' && (
          <div className="grid grid-cols-2 gap-2 bg-[#121216]/50 p-1 border border-border rounded-xl mb-5">
            <button type="button" onClick={() => { setDepositMethod('upi'); setStripeSecret(null); }} className={`py-2 rounded-lg text-xs font-bold ${depositMethod === 'upi' ? 'bg-success text-white' : 'text-text-secondary'}`}>UPI</button>
            <button type="button" disabled={!stripeOk || !stripePromise} onClick={() => { setDepositMethod('stripe'); setStripeSecret(null); }} className={`py-2 rounded-lg text-xs font-bold disabled:opacity-40 ${depositMethod === 'stripe' ? 'bg-indigo-500 text-white' : 'text-text-secondary'}`}>Card / Stripe</button>
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-danger/20 bg-danger/5 p-3 text-xs text-danger">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {collectSent && (
          <div className="mb-4 rounded-xl border border-success/20 bg-success/5 p-4 text-xs text-success space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" /> Waiting for you to approve on UPI
            </p>
            <p className="text-text-secondary">{collectSent.message}</p>
            <p className="text-text-muted font-mono">Ref {collectSent.referenceId}</p>
          </div>
        )}

        {stripeSecret && stripePromise ? (
          <Elements stripe={stripePromise} options={{ clientSecret: stripeSecret }}><StripeDepositForm onError={setError} onSuccess={async () => { showToast('success', 'Payment received', 'Your wallet will update after Stripe confirms the payment.'); await refreshUser(); onSuccess(); onClose(); }} /></Elements>
        ) : <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Amount (INR)</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted text-sm">₹</span>
              <input
                type="number"
                step="1"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 500"
                className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 pl-10 pr-4 text-sm text-text-primary focus:outline-none focus:border-indigo-500/50"
                required
              />
            </div>
            <div className="flex gap-2 pt-2">
              {[100, 500, 1000, 5000].map((preset) => (
                <button key={preset} type="button" onClick={() => setAmount(String(preset))} className="flex-1 py-1.5 bg-white/5 border border-border rounded-lg text-[10px] font-bold text-text-secondary">
                  ₹{preset}
                </button>
              ))}
            </div>
          </div>

          {(mode === 'withdraw' || depositMethod === 'upi') && <div className="flex gap-1.5">
            {(['all', 'india', 'international'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegion(r)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase border ${
                  region === r ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' : 'border-border text-text-muted'
                }`}
              >
                {r === 'all' ? 'All banks' : r === 'india' ? 'India' : 'International'}
              </button>
            ))}
          </div>}

          {mode === 'withdraw' && saved.length > 0 && (
            <select
              value={selectedSavedId}
              onChange={(e) => applySaved(e.target.value)}
              className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-3 text-sm text-text-primary"
            >
              <option value="">Saved beneficiary…</option>
              {saved.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.bankName} ••••{s.accountLast4}
                </option>
              ))}
            </select>
          )}

          {(mode === 'withdraw' || depositMethod === 'upi') && <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Bank</label>
            <div className="relative mb-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <input
                type="text"
                value={bankQuery}
                onChange={(e) => setBankQuery(e.target.value)}
                placeholder="Search HDFC, Chase, DBS…"
                className="w-full bg-[#121216]/50 border border-border rounded-xl py-2.5 pl-9 pr-3 text-sm text-text-primary"
              />
            </div>
            <div className="max-h-40 overflow-y-auto border border-border rounded-xl divide-y divide-border/50">
              {filteredBanks.map((b) => (
                <button
                  key={b.code}
                  type="button"
                  onClick={() => {
                    setBankCode(b.code);
                    setBankQuery(b.name);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center gap-2 ${
                    bankCode === b.code ? 'bg-indigo-500/15 text-indigo-200' : 'text-text-secondary hover:bg-white/5'
                  }`}
                >
                  <BankMark bank={b} />
                  <span className="font-semibold truncate">{b.name}</span>
                  <span className="ml-auto text-[10px] text-text-muted shrink-0">{b.country}</span>
                </button>
              ))}
            </div>
          </div>}

          {(mode === 'withdraw' || depositMethod === 'upi') && <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">UPI ID</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => {
                setUpiId(e.target.value);
                setUpiName(null);
              }}
              onBlur={verifyUpi}
              placeholder="name@okhdfcbank"
              className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-3.5 text-sm text-text-primary"
              required
            />
            {upiChecking && <p className="text-[10px] text-text-muted mt-1">Checking with Razorpay / NPCI…</p>}
            {upiName && <p className="text-[10px] text-success mt-1">Verified{upiName ? `: ${upiName}` : ''}</p>}
          </div>}

          {mode === 'deposit' && depositMethod === 'upi' && (
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                Mobile (for collect request)
              </label>
              <input
                type="tel"
                value={contact}
                onChange={(e) => setContact(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit number on that UPI app"
                className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-3.5 text-sm text-text-primary"
                required
              />
            </div>
          )}

          {mode === 'withdraw' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Account holder</label>
                <input
                  type="text"
                  value={accountHolderName}
                  onChange={(e) => setAccountHolderName(e.target.value)}
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-3.5 text-sm text-text-primary"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Account number</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-3.5 text-sm text-text-primary"
                  required
                />
              </div>
              {selectedBank?.region === 'india' && (
                <div>
                  <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                    IFSC {selectedBank.ifscPrefix ? `(${selectedBank.ifscPrefix})` : ''}
                  </label>
                  <input
                    type="text"
                    value={ifsc}
                    onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                    maxLength={11}
                    className="w-full bg-[#121216]/50 border border-border rounded-xl py-3 px-3.5 text-sm text-text-primary"
                    required
                  />
                </div>
              )}
              <label className="flex items-start gap-2 text-xs text-text-secondary">
                <input type="checkbox" checked={saveBeneficiary} onChange={(e) => setSaveBeneficiary(e.target.checked)} className="mt-0.5" />
                Save beneficiary
              </label>
              <label className="flex items-start gap-2 text-xs text-text-primary font-medium">
                <input
                  type="checkbox"
                  checked={confirmWithdraw}
                  onChange={(e) => setConfirmWithdraw(e.target.checked)}
                  className="mt-0.5"
                  required
                />
                I confirm this account number and UPI ID are mine, and I authorize CryptoPilot to send this IMPS payout.
              </label>
            </>
          )}

          <p className="text-[10px] text-text-muted leading-relaxed flex items-start gap-1.5">
            <Landmark className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            {mode === 'deposit' && depositMethod === 'stripe' ? 'Card details are collected by Stripe. Your wallet is credited only after the signed Stripe webhook confirms payment.' : 'Deposit sends a Razorpay UPI collect to the verified VPA. Wallet credits only after payment.captured webhook.'}
          </p>

          <button
            type="submit"
            disabled={loading || Boolean(collectSent) || (mode === 'withdraw' && !confirmWithdraw)}
            className={`w-full flex items-center justify-center gap-2 rounded-xl text-xs font-bold py-3.5 disabled:opacity-50 ${
              mode === 'deposit' ? 'bg-success text-white' : 'bg-danger text-white'
            }`}
          >
            {loading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-t-2 border-r-2 border-white" />
            ) : mode === 'deposit' ? (
              depositMethod === 'stripe' ? 'Continue to secure Stripe payment' : 'Send UPI collect request'
            ) : (
              'Confirm withdrawal'
            )}
          </button>
        </form>}
      </div>
    </div>
  );
};
