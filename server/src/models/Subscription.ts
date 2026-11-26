import mongoose, { Schema, Document } from 'mongoose';

export interface ISubscription extends Document {
  userId: mongoose.Types.ObjectId;
  tier: 'free' | 'pro' | 'enterprise';
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  status: 'active' | 'cancelled' | 'past_due' | 'trialing';
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
  cancelAtPeriodEnd: boolean;
  features: {
    maxBots: number;
    maxAlerts: number;
    aiChatDailyLimit: number;
    advancedIndicators: boolean;
    backtesting: boolean;
    prioritySupport: boolean;
    apiAccess: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const TIER_FEATURES = {
  free: { maxBots: 2, maxAlerts: 5, aiChatDailyLimit: 10, advancedIndicators: false, backtesting: false, prioritySupport: false, apiAccess: false },
  pro: { maxBots: 10, maxAlerts: 50, aiChatDailyLimit: 100, advancedIndicators: true, backtesting: true, prioritySupport: false, apiAccess: true },
  enterprise: { maxBots: -1, maxAlerts: -1, aiChatDailyLimit: -1, advancedIndicators: true, backtesting: true, prioritySupport: true, apiAccess: true },
};

const subscriptionSchema = new Schema<ISubscription>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    tier: { type: String, enum: ['free', 'pro', 'enterprise'], default: 'free' },
    stripeCustomerId: { type: String, sparse: true, unique: true },
    stripeSubscriptionId: { type: String },
    status: { type: String, enum: ['active', 'cancelled', 'past_due', 'trialing'], default: 'active' },
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    cancelAtPeriodEnd: { type: Boolean, default: false },
    features: {
      maxBots: { type: Number, default: 2 },
      maxAlerts: { type: Number, default: 5 },
      aiChatDailyLimit: { type: Number, default: 10 },
      advancedIndicators: { type: Boolean, default: false },
      backtesting: { type: Boolean, default: false },
      prioritySupport: { type: Boolean, default: false },
      apiAccess: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

subscriptionSchema.pre('save', function (next) {
  if (this.isModified('tier')) {
    const tierFeatures = TIER_FEATURES[this.tier];
    this.features = { ...tierFeatures };
  }
  next();
});

export { TIER_FEATURES };
export default mongoose.model<ISubscription>('Subscription', subscriptionSchema);
