import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { motion } from 'framer-motion';
import { CreditCard, Zap, Crown, Check, ArrowRight, Shield, Sparkles, BarChart3 } from 'lucide-react';

interface Plan {
  name: string;
  price: number;
  priceId: string;
  features: string[];
}

interface SubscriptionStatus {
  tier: string;
  status: string;
  currentPeriodEnd?: string;
  features: Record<string, any>;
}

const PLAN_ICONS: Record<string, React.ReactNode> = {
  Free: <Zap className="w-6 h-6" />,
  Pro: <Sparkles className="w-6 h-6" />,
  Enterprise: <Crown className="w-6 h-6" />,
};

const PLAN_COLORS: Record<string, string> = {
  Free: 'from-zinc-600 to-zinc-500',
  Pro: 'from-indigo-600 to-purple-600',
  Enterprise: 'from-amber-500 to-orange-600',
};

export const PaymentPage: React.FC = () => {
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [plansRes, subRes] = await Promise.all([
        api.get('/payments/plans'),
        api.get('/payments/subscription'),
      ]);
      setPlans(plansRes.data);
      setSubscription(subRes.data);
    } catch (err) {
      console.error('Failed to load payment data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (tier: string) => {
    setUpgrading(tier);
    try {
      const { data } = await api.post('/payments/checkout', { tier });
      if (data.url) window.location.href = data.url;
    } catch (err) {
      console.error('Checkout failed:', err);
    } finally {
      setUpgrading(null);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel your subscription?')) return;
    try {
      await api.post('/payments/cancel');
      loadData();
    } catch (err) {
      console.error('Cancel failed:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const planEntries = Object.entries(plans);

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white mb-2">Choose Your Plan</h1>
        <p className="text-zinc-400">Unlock the full power of CryptoPilot AI trading intelligence</p>
      </div>

      {/* Current Subscription Badge */}
      {subscription && (
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full">
            <Shield className="w-4 h-4 text-indigo-400" />
            <span className="text-sm text-indigo-300">Current Plan: <span className="font-bold text-white capitalize">{subscription.tier}</span></span>
            {subscription.currentPeriodEnd && (
              <span className="text-xs text-zinc-500">• Renews {new Date(subscription.currentPeriodEnd).toLocaleDateString()}</span>
            )}
          </div>
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {planEntries.map(([key, plan], i) => {
          const isCurrentPlan = subscription?.tier === key;
          const isPopular = key === 'pro';

          return (
            <motion.div
              key={key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`relative bg-zinc-900/50 border rounded-2xl overflow-hidden backdrop-blur-xl ${
                isPopular ? 'border-indigo-500/50 shadow-lg shadow-indigo-500/10' : 'border-white/10'
              }`}
            >
              {isPopular && (
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-purple-500" />
              )}

              <div className="p-6">
                {/* Plan Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 rounded-xl bg-gradient-to-br ${PLAN_COLORS[plan.name]} text-white`}>
                    {PLAN_ICONS[plan.name]}
                  </div>
                  {isPopular && (
                    <span className="px-2.5 py-1 text-[10px] font-bold uppercase bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-full">
                      Most Popular
                    </span>
                  )}
                </div>

                <h3 className="text-xl font-bold text-white mb-1">{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-3xl font-bold text-white">{plan.price === 0 ? 'Free' : `\$${(plan.price / 100).toFixed(0)}`}</span>
                  {plan.price > 0 && <span className="text-sm text-zinc-500">/month</span>}
                </div>

                {/* Features */}
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, fi) => (
                    <li key={fi} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-zinc-300">{feature}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA Button */}
                {isCurrentPlan ? (
                  <div className="space-y-2">
                    <button disabled className="w-full py-3 bg-zinc-700 text-zinc-400 rounded-xl font-semibold text-sm cursor-default">
                      Current Plan
                    </button>
                    {key !== 'free' && (
                      <button onClick={handleCancel} className="w-full py-2 text-xs text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors">
                        Cancel Subscription
                      </button>
                    )}
                  </div>
                ) : key === 'free' ? (
                  <button disabled className="w-full py-3 bg-zinc-800 text-zinc-500 rounded-xl font-semibold text-sm cursor-default">
                    Free Forever
                  </button>
                ) : (
                  <button
                    onClick={() => handleUpgrade(key)}
                    disabled={!!upgrading}
                    className={`w-full py-3 rounded-xl font-semibold text-sm text-white transition-all flex items-center justify-center gap-2 ${
                      isPopular
                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-500/20'
                        : 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500'
                    } ${upgrading === key ? 'opacity-75' : ''}`}
                  >
                    {upgrading === key ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        Upgrade to {plan.name}
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Trust badges */}
      <div className="flex items-center justify-center gap-8 py-6 border-t border-white/5">
        <div className="flex items-center gap-2 text-zinc-500">
          <Shield className="w-4 h-4" />
          <span className="text-xs">256-bit SSL Encryption</span>
        </div>
        <div className="flex items-center gap-2 text-zinc-500">
          <CreditCard className="w-4 h-4" />
          <span className="text-xs">Powered by Stripe</span>
        </div>
        <div className="flex items-center gap-2 text-zinc-500">
          <BarChart3 className="w-4 h-4" />
          <span className="text-xs">Cancel Anytime</span>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
