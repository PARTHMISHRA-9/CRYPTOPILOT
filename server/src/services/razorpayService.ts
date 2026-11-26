import axios from 'axios';
import crypto from 'crypto';

const RAZORPAY_API = 'https://api.razorpay.com/v1';

export class RazorpayNotConfiguredError extends Error {
  constructor() {
    super('Razorpay keys are missing. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env');
    this.name = 'RazorpayNotConfiguredError';
  }
}

function authHeader(): string {
  const key = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key || !secret) throw new RazorpayNotConfiguredError();
  return Buffer.from(`${key}:${secret}`).toString('base64');
}

export function isRazorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

async function rzp<T>(method: 'get' | 'post', path: string, data?: object): Promise<T> {
  const res = await axios.request<T>({
    method,
    url: `${RAZORPAY_API}${path}`,
    data,
    headers: {
      Authorization: `Basic ${authHeader()}`,
      'Content-Type': 'application/json',
    },
    timeout: 20000,
    validateStatus: () => true,
  });
  const body = res.data as any;
  if (res.status >= 400) {
    const msg = body?.error?.description || body?.error?.reason || `Razorpay error (${res.status})`;
    throw new Error(msg);
  }
  return res.data;
}

export async function validateVpa(vpa: string): Promise<{ valid: boolean; customerName?: string; vpa: string }> {
  const normalized = vpa.trim().toLowerCase();
  const result = await rzp<{ success?: boolean; vpa?: string; customer_name?: string }>(
    'post',
    '/payments/validate/vpa',
    { vpa: normalized }
  );
  const valid = Boolean(result.success);
  return { valid, customerName: result.customer_name, vpa: result.vpa || normalized };
}

export async function createOrder(params: {
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
}) {
  return rzp<{ id: string; amount: number; currency: string }>(
    'post',
    '/orders',
    {
      amount: params.amountPaise,
      currency: 'INR',
      receipt: params.receipt.slice(0, 40),
      notes: params.notes,
      payment_capture: 1,
    }
  );
}

/** Sends a UPI collect / pay-request notification to the customer's UPI app. */
export async function createUpiCollect(params: {
  amountPaise: number;
  orderId: string;
  vpa: string;
  email: string;
  contact: string;
}) {
  return rzp<{ id: string; status: string }>(
    'post',
    '/payments/create/upi',
    {
      amount: params.amountPaise,
      currency: 'INR',
      order_id: params.orderId,
      email: params.email,
      contact: params.contact,
      method: 'upi',
      upi: {
        flow: 'collect',
        vpa: params.vpa,
        expiry_time: 15,
      },
    }
  );
}

export async function fetchPayment(paymentId: string) {
  return rzp<any>('get', `/payments/${paymentId}`);
}

export function verifyWebhookSignature(rawBody: Buffer, signature: string | undefined): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

export async function createImpsPayout(params: {
  amountPaise: number;
  accountNumber: string;
  ifsc: string;
  name: string;
  referenceId: string;
  purpose: string;
}) {
  const account = process.env.RAZORPAY_X_ACCOUNT_NUMBER;
  if (!account) {
    throw new Error('RAZORPAY_X_ACCOUNT_NUMBER is not set. Add your RazorpayX current-account number to send payouts.');
  }
  const fundAccount = await rzp<{ id: string }>('post', '/fund_accounts', {
    account_type: 'bank_account',
    bank_account: {
      name: params.name,
      ifsc: params.ifsc,
      account_number: params.accountNumber,
    },
  });
  return rzp<{ id: string; status: string; utr?: string }>(
    'post',
    '/payouts',
    {
      account_number: account,
      fund_account_id: fundAccount.id,
      amount: params.amountPaise,
      currency: 'INR',
      mode: 'IMPS',
      purpose: 'payout',
      queue_if_low_balance: true,
      reference_id: params.referenceId,
      narration: params.purpose.slice(0, 30),
    }
  );
}
