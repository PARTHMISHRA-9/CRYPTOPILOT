import Subscription from '../models/Subscription';
import Payment from '../models/Payment';

// ============================================================
// CryptoPilot Stripe Payment Service
// Subscription management and payment processing
// ============================================================

let stripe: any = null;

function getStripe() {
  if (!stripe && process.env.STRIPE_SECRET_KEY) {
    const Stripe = require('stripe');
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return stripe;
}

const PLANS = {
  free: { name: 'Free', price: 0, priceId: '', features: ['2 Trading Bots', '5 Price Alerts', '10 AI Chats/Day', 'Basic Indicators', 'Paper Trading'] },
  pro: { name: 'Pro', price: 2900, priceId: process.env.STRIPE_PRO_PRICE_ID || '', features: ['10 Trading Bots', '50 Price Alerts', '100 AI Chats/Day', '25+ Advanced Indicators', 'Backtesting Engine', 'API Access', 'Priority Dashboard'] },
  enterprise: { name: 'Enterprise', price: 9900, priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID || '', features: ['Unlimited Bots', 'Unlimited Alerts', 'Unlimited AI Chats', 'All Indicators', 'Full Backtesting', 'Priority Support', 'Custom Strategies', 'White-Label Options'] },
};

/** Create or get Stripe customer */
export async function createCustomer(userId: string, email: string, name: string): Promise<string> {
  const s = getStripe();
  let sub = await Subscription.findOne({ userId });
  if (sub?.stripeCustomerId) return sub.stripeCustomerId;

  if (s) {
    const customer = await s.customers.create({ email, name, metadata: { userId } });
    if (!sub) sub = new Subscription({ userId, tier: 'free' });
    sub.stripeCustomerId = customer.id;
    await sub.save();
    return customer.id;
  }
  // No Stripe configured — return placeholder
  if (!sub) { sub = new Subscription({ userId, tier: 'free' }); await sub.save(); }
  return `cus_demo_${userId}`;
}

/** Create Stripe checkout session */
export async function createCheckoutSession(userId: string, tier: 'pro' | 'enterprise', email: string, name: string): Promise<string> {
  const s = getStripe();
  const plan = PLANS[tier];
  const customerId = await createCustomer(userId, email, name);

  if (s && plan.priceId) {
    const session = await s.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: plan.priceId, quantity: 1 }],
      success_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/settings?payment=success`,
      cancel_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/pricing?payment=cancelled`,
      metadata: { userId, tier },
    });
    return session.url;
  }

  // Demo mode: directly upgrade
  const sub = await Subscription.findOne({ userId });
  if (sub) { sub.tier = tier; sub.status = 'active'; sub.currentPeriodStart = new Date(); sub.currentPeriodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); await sub.save(); }
  await Payment.create({ userId, amount: plan.price / 100, currency: 'usd', method: 'stripe', status: 'completed', description: `${plan.name} Subscription - Demo Mode` });
  return `${process.env.CLIENT_URL || 'http://localhost:5173'}/settings?payment=success`;
}

/** Handle Stripe webhook event */
export async function handleWebhook(event: any): Promise<void> {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      const userId = session.metadata?.userId;
      const tier = session.metadata?.tier || 'pro';
      if (userId) {
        await Subscription.findOneAndUpdate({ userId }, { tier, status: 'active', stripeSubscriptionId: session.subscription, currentPeriodStart: new Date(), currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }, { upsert: true });
        await Payment.create({ userId, amount: session.amount_total / 100, currency: session.currency, method: 'stripe', status: 'completed', stripePaymentIntentId: session.payment_intent, description: `${tier} Subscription` });
      }
      break;
    }
    case 'invoice.paid': {
      const invoice = event.data.object;
      const customerId = invoice.customer;
      const sub = await Subscription.findOne({ stripeCustomerId: customerId });
      if (sub) { sub.status = 'active'; sub.currentPeriodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); await sub.save(); }
      break;
    }
    case 'invoice.payment_failed': {
      const invoice = event.data.object;
      const sub = await Subscription.findOne({ stripeCustomerId: invoice.customer });
      if (sub) { sub.status = 'past_due'; await sub.save(); }
      break;
    }
    case 'customer.subscription.deleted': {
      const subscription = event.data.object;
      const sub = await Subscription.findOne({ stripeSubscriptionId: subscription.id });
      if (sub) { sub.tier = 'free'; sub.status = 'cancelled'; await sub.save(); }
      break;
    }
  }
}

/** Get subscription status */
export async function getSubscriptionStatus(userId: string): Promise<any> {
  let sub = await Subscription.findOne({ userId });
  if (!sub) { sub = await Subscription.create({ userId, tier: 'free' }); }
  return sub;
}

/** Cancel subscription */
export async function cancelSubscription(userId: string): Promise<void> {
  const sub = await Subscription.findOne({ userId });
  if (!sub) return;
  const s = getStripe();
  if (s && sub.stripeSubscriptionId) {
    await s.subscriptions.update(sub.stripeSubscriptionId, { cancel_at_period_end: true });
    sub.cancelAtPeriodEnd = true;
  } else {
    sub.tier = 'free';
    sub.status = 'cancelled';
  }
  await sub.save();
}

/** Get payment history */
export async function getPaymentHistory(userId: string, limit: number = 20): Promise<any[]> {
  return Payment.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean();
}

/** Get available plans */
export function getPlans() { return PLANS; }
