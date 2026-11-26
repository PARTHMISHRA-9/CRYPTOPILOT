import { Request, Response } from 'express';
import { User } from '../models/User';
import { Transaction } from '../models/Transaction';
import Payment from '../models/Payment';
import { BankAccount } from '../models/BankAccount';
import { AuthRequest } from '../types';
import { writeAuditLog } from '../utils/auditLogger';
import { findBankByCode } from '../data/indianBanks';
import {
  RazorpayNotConfiguredError,
  createImpsPayout,
  createOrder,
  createUpiCollect,
  isRazorpayConfigured,
  validateVpa,
  verifyWebhookSignature,
} from '../services/razorpayService';

let stripeClient: any;
function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  if (!stripeClient) stripeClient = new (require('stripe'))(process.env.STRIPE_SECRET_KEY);
  return stripeClient;
}

const UPI_RE = /^[\w.\-]{2,256}@[a-zA-Z]{2,64}$/;
const PHONE_RE = /^[6-9]\d{9}$/;
const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_RE = /^\d{9,18}$/;

function inrPerUsd(): number {
  const n = Number(process.env.INR_USD_RATE || 83.5);
  return n > 0 ? n : 83.5;
}

function inrToUsd(inr: number): number {
  return Math.round((inr / inrPerUsd()) * 100) / 100;
}

function usdToInrPaise(usd: number): number {
  return Math.round(usd * inrPerUsd() * 100);
}

function makeRef(kind: 'D' | 'W'): string {
  return `CP${kind}${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

export const gatewayStatus = async (_req: Request, res: Response): Promise<void> => {
  res.json({
    provider: 'razorpay',
    configured: isRazorpayConfigured(),
    payoutsConfigured: Boolean(process.env.RAZORPAY_X_ACCOUNT_NUMBER),
    currency: 'INR',
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
  });
};

/** Create a Stripe PaymentIntent for a USD wallet deposit. Credit is applied only by webhook. */
export const createStripeDepositIntent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const amount = Math.round(Number(req.body.amount) * 100) / 100;
    if (!Number.isFinite(amount) || amount < 1 || amount > 100000) { res.status(400).json({ message: 'Deposit must be between $1 and $100,000' }); return; }
    const client = stripe();
    if (!client) { res.status(503).json({ message: 'Stripe is not configured on this server' }); return; }
    const user = await User.findById(req.userId);
    if (!user) { res.status(404).json({ message: 'User not found' }); return; }
    const referenceId = makeRef('D');
    const intent = await client.paymentIntents.create({ amount: Math.round(amount * 100), currency: 'usd', automatic_payment_methods: { enabled: true }, metadata: { userId: String(user._id), referenceId, type: 'wallet_deposit' } });
    await Transaction.create({ userId: user._id, coinId: 'fiat-usd', symbol: 'USD', name: 'US Dollar (Fiat)', type: 'deposit', quantity: amount, price: 1, total: amount, method: 'stripe', status: 'pending', referenceId, stripePaymentIntentId: intent.id });
    await Payment.create({ userId: user._id, amount, currency: 'usd', method: 'stripe', status: 'pending', stripePaymentIntentId: intent.id, description: `Wallet deposit ${referenceId}` });
    res.status(201).json({ clientSecret: intent.client_secret, referenceId, amount });
  } catch (error: any) { res.status(400).json({ message: error.message || 'Could not create Stripe payment' }); }
};

export const handleStripeDepositWebhook = async (req: Request, res: Response): Promise<void> => {
  try {
    const client = stripe();
    const signature = req.headers['stripe-signature'] as string | undefined;
    if (!client || !signature || !process.env.STRIPE_WEBHOOK_SECRET) { res.status(400).json({ message: 'Stripe webhook is not configured' }); return; }
    const event = client.webhooks.constructEvent(req.body, signature, process.env.STRIPE_WEBHOOK_SECRET);
    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object;
      if (intent.metadata?.type === 'wallet_deposit') {
        const tx = await Transaction.findOne({ stripePaymentIntentId: intent.id, status: 'pending' });
        if (tx) { const user = await User.findById(tx.userId); if (user) { user.cashBalance += tx.total; await user.save(); } tx.status = 'completed'; await tx.save(); await Payment.findOneAndUpdate({ stripePaymentIntentId: intent.id }, { status: 'completed' }); }
      }
    }
    if (event.type === 'payment_intent.payment_failed') { await Transaction.findOneAndUpdate({ stripePaymentIntentId: event.data.object.id }, { status: 'failed' }); await Payment.findOneAndUpdate({ stripePaymentIntentId: event.data.object.id }, { status: 'failed' }); }
    res.json({ received: true });
  } catch (error: any) { res.status(400).json({ message: error.message || 'Invalid Stripe webhook' }); }
};

export const validateUpiId = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const vpa = String(req.body.upiId || '').trim().toLowerCase();
    if (!UPI_RE.test(vpa)) {
      res.status(400).json({ valid: false, message: 'UPI ID format looks wrong. Example: name@okhdfcbank' });
      return;
    }
    const result = await validateVpa(vpa);
    if (!result.valid) {
      res.status(400).json({ valid: false, message: 'This UPI ID is not active on NPCI. Check the ID and try again.' });
      return;
    }
    res.json({ valid: true, upiId: result.vpa, customerName: result.customerName });
  } catch (error: any) {
    if (error instanceof RazorpayNotConfiguredError) {
      res.status(503).json({ message: error.message });
      return;
    }
    res.status(400).json({ valid: false, message: error.message || 'Could not verify UPI ID' });
  }
};

export const startUpiDeposit = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { amountInr, upiId, bankCode, contact } = req.body;
    const inr = Math.round(Number(amountInr) * 100) / 100;
    if (isNaN(inr) || inr < 1 || inr > 100000) {
      res.status(400).json({ message: 'Deposit amount must be between ₹1 and ₹1,00,000' });
      return;
    }

    const vpa = String(upiId || '').trim().toLowerCase();
    if (!UPI_RE.test(vpa)) {
      res.status(400).json({ message: 'Enter a valid UPI ID like name@okhdfcbank' });
      return;
    }

    const phone = String(contact || '').replace(/\D/g, '').slice(-10);
    if (!PHONE_RE.test(phone)) {
      res.status(400).json({ message: 'Enter a 10-digit Indian mobile number for the UPI collect request' });
      return;
    }

    const bank = findBankByCode(String(bankCode || ''));
    if (!bank) {
      res.status(400).json({ message: 'Select a bank' });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const vpaCheck = await validateVpa(vpa);
    if (!vpaCheck.valid) {
      res.status(400).json({ message: 'Only a live UPI ID can receive the collect request. This ID failed NPCI lookup.' });
      return;
    }

    const amountPaise = Math.round(inr * 100);
    const amountUsd = inrToUsd(inr);
    const referenceId = makeRef('D');

    const order = await createOrder({
      amountPaise,
      receipt: referenceId,
      notes: {
        userId: String(user._id),
        referenceId,
        type: 'fiat_deposit',
      },
    });

    const collect = await createUpiCollect({
      amountPaise,
      orderId: order.id,
      vpa,
      email: user.email,
      contact: phone,
    });

    const transaction = await Transaction.create({
      userId: user._id,
      coinId: 'fiat-usd',
      symbol: 'USD',
      name: 'US Dollar (Fiat)',
      type: 'deposit',
      quantity: Math.max(amountUsd, 0.01),
      price: 1,
      total: Math.max(amountUsd, 0.01),
      bankCode: bank.code,
      bankName: bank.name,
      method: 'upi',
      status: 'pending',
      referenceId,
      upiId: vpa,
      razorpayOrderId: order.id,
      razorpayPaymentId: collect.id,
      amountInr: inr,
    });

    try {
      await Payment.create({
        userId: user._id,
        amount: inr,
        currency: 'inr',
        method: 'upi',
        status: 'pending',
        description: `UPI collect ${vpa} ${referenceId}`,
      });
    } catch (payErr) {
      console.error('Payment log skipped', payErr);
    }

    await writeAuditLog(
      user._id,
      user.email,
      'UPI_COLLECT_SENT',
      `UPI collect ₹${inr} sent to ${vpa} via ${bank.name} ref ${referenceId}`,
      req.ip
    );

    res.status(201).json({
      message: `Collect request sent to ${vpa}. Approve it in GPay / PhonePe / BHIM within 15 minutes.`,
      customerName: vpaCheck.customerName,
      referenceId,
      transactionId: transaction._id,
      razorpayPaymentId: collect.id,
      status: 'pending',
      amountInr: inr,
    });
  } catch (error: any) {
    if (error instanceof RazorpayNotConfiguredError) {
      res.status(503).json({ message: error.message });
      return;
    }
    console.error('UPI deposit error:', error);
    res.status(400).json({ message: error.message || 'Failed to send UPI collect request' });
  }
};

export const getDepositStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  const tx = await Transaction.findOne({
    userId: req.userId,
    referenceId: req.params.referenceId,
    type: 'deposit',
  });
  if (!tx) {
    res.status(404).json({ message: 'Deposit not found' });
    return;
  }
  res.json({
    referenceId: tx.referenceId,
    status: tx.status,
    amountInr: tx.amountInr,
    bankName: tx.bankName,
    upiId: tx.upiId,
  });
};

export const startWithdraw = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      amountInr,
      bankCode,
      accountNumber,
      ifsc,
      accountHolderName,
      upiId,
      confirm,
      saveBeneficiary,
    } = req.body;

    if (confirm !== true) {
      res.status(400).json({ message: 'Tick the confirmation box to authorize this withdrawal' });
      return;
    }

    const inr = Math.round(Number(amountInr) * 100) / 100;
    if (isNaN(inr) || inr < 1 || inr > 100000) {
      res.status(400).json({ message: 'Withdrawal amount must be between ₹1 and ₹1,00,000' });
      return;
    }

    const vpa = String(upiId || '').trim().toLowerCase();
    if (!UPI_RE.test(vpa)) {
      res.status(400).json({ message: 'UPI ID is required and must be valid' });
      return;
    }

    const holder = String(accountHolderName || '').trim();
    if (holder.length < 2) {
      res.status(400).json({ message: 'Account holder name is required' });
      return;
    }

    const acc = String(accountNumber || '').replace(/\s/g, '');
    if (!ACCOUNT_RE.test(acc)) {
      res.status(400).json({ message: 'Account number must be 9–18 digits' });
      return;
    }

    const bank = findBankByCode(String(bankCode || ''));
    if (!bank) {
      res.status(400).json({ message: 'Select a destination bank' });
      return;
    }

    if (bank.region !== 'india') {
      res.status(400).json({
        message: 'Live UPI/IMPS payouts only work for Indian bank accounts. International wires need a separate SWIFT partner.',
      });
      return;
    }

    const ifscCode = String(ifsc || '').toUpperCase().replace(/\s/g, '');
    if (!IFSC_RE.test(ifscCode)) {
      res.status(400).json({ message: 'IFSC must look like HDFC0001234' });
      return;
    }
    if (bank.ifscPrefix && !ifscCode.startsWith(bank.ifscPrefix)) {
      res.status(400).json({ message: `IFSC prefix should be ${bank.ifscPrefix} for ${bank.name}` });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const vpaCheck = await validateVpa(vpa);
    if (!vpaCheck.valid) {
      res.status(400).json({ message: 'UPI ID failed NPCI validation. Withdrawal not started.' });
      return;
    }

    const amountUsd = inrToUsd(inr);
    if (user.cashBalance < amountUsd) {
      res.status(400).json({
        message: `Insufficient wallet balance. Need about $${amountUsd.toFixed(2)} for ₹${inr}`,
      });
      return;
    }

    user.cashBalance -= amountUsd;
    await user.save();

    const referenceId = makeRef('W');
    let payoutId: string | undefined;
    let status: 'pending' | 'completed' = 'pending';
    let payoutNote = 'Queued for RazorpayX IMPS payout';

    try {
      const payout = await createImpsPayout({
        amountPaise: Math.round(inr * 100),
        accountNumber: acc,
        ifsc: ifscCode,
        name: holder,
        referenceId,
        purpose: 'Wallet withdraw',
      });
      payoutId = payout.id;
      if (payout.status === 'processed') status = 'completed';
      payoutNote = `RazorpayX payout ${payout.id} (${payout.status})`;
    } catch (payoutErr: any) {
      payoutNote = payoutErr.message || 'Payout API unavailable; amount held as pending withdrawal';
    }

    const transaction = await Transaction.create({
      userId: user._id,
      coinId: 'fiat-usd',
      symbol: 'USD',
      name: 'US Dollar (Fiat)',
      type: 'withdraw',
      quantity: Math.max(amountUsd, 0.01),
      price: 1,
      total: Math.max(amountUsd, 0.01),
      bankCode: bank.code,
      bankName: bank.name,
      method: 'imps',
      status,
      referenceId,
      accountLast4: acc.slice(-4),
      ifsc: ifscCode,
      upiId: vpa,
      payoutId,
      amountInr: inr,
    });

    if (saveBeneficiary) {
      try {
        await BankAccount.create({
          userId: user._id,
          bankCode: bank.code,
          bankName: bank.name,
          accountHolderName: holder,
          accountLast4: acc.slice(-4),
          ifsc: ifscCode,
          upiId: vpa,
        });
      } catch {
        /* duplicate beneficiary is fine */
      }
    }

    await writeAuditLog(
      user._id,
      user.email,
      'FIAT_WITHDRAW',
      `Withdraw ₹${inr} to ${bank.name} ****${acc.slice(-4)} UPI ${vpa} ref ${referenceId}. ${payoutNote}`,
      req.ip
    );

    res.status(201).json({
      message:
        status === 'completed'
          ? `Withdrawal sent to ${bank.name} ****${acc.slice(-4)}. Ref ${referenceId}`
          : `Withdrawal submitted. ${payoutNote}. Ref ${referenceId}`,
      cashBalance: user.cashBalance,
      transaction,
      vpaName: vpaCheck.customerName,
    });
  } catch (error: any) {
    if (error instanceof RazorpayNotConfiguredError) {
      res.status(503).json({ message: error.message });
      return;
    }
    console.error('Withdraw error:', error);
    res.status(400).json({ message: error.message || 'Withdrawal failed' });
  }
};

export const handleRazorpayWebhook = async (req: Request, res: Response): Promise<void> => {
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
  const signature = req.headers['x-razorpay-signature'] as string | undefined;
  if (!verifyWebhookSignature(raw, signature)) {
    res.status(400).json({ message: 'Invalid Razorpay webhook signature' });
    return;
  }

  const event = JSON.parse(raw.toString('utf8'));
  const type = event.event as string;
  const payment = event.payload?.payment?.entity;

  if (type === 'payment.captured' && payment) {
    const orderId = payment.order_id;
    const tx = await Transaction.findOne({ razorpayOrderId: orderId, type: 'deposit' });
    if (tx && tx.status !== 'completed') {
      const user = await User.findById(tx.userId);
      if (user) {
        user.cashBalance += tx.total;
        await user.save();
      }
      tx.status = 'completed';
      tx.razorpayPaymentId = payment.id;
      await tx.save();
      await Payment.findOneAndUpdate(
        { description: new RegExp(String(tx.referenceId || '')) },
        { status: 'completed' }
      );
    }
  }

  if (type === 'payment.failed' && payment) {
    const orderId = payment.order_id;
    await Transaction.findOneAndUpdate(
      { razorpayOrderId: orderId, type: 'deposit' },
      { status: 'failed' }
    );
    await Payment.findOneAndUpdate(
      { 'metadata.orderId': orderId },
      { status: 'failed' }
    );
  }

  res.json({ received: true });
};

export const inrUsdHelpers = { inrToUsd, usdToInrPaise, inrPerUsd };
