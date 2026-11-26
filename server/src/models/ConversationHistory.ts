import mongoose, { Schema, Document } from 'mongoose';

export interface IMessage {
  role: 'user' | 'assistant' | 'system' | 'function';
  content: string;
  functionCall?: {
    name: string;
    arguments: string;
    result: string;
  };
  timestamp: Date;
}

export interface IConversationHistory extends Document {
  userId: mongoose.Types.ObjectId;
  messages: IMessage[];
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>({
  role: { type: String, enum: ['user', 'assistant', 'system', 'function'], required: true },
  content: { type: String, required: true },
  functionCall: {
    name: String,
    arguments: String,
    result: String,
  },
  timestamp: { type: Date, default: Date.now },
});

const conversationHistorySchema = new Schema<IConversationHistory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    messages: [messageSchema],
    title: { type: String, default: 'New Conversation' },
  },
  { timestamps: true }
);

// Auto-delete conversations after 30 days
conversationHistorySchema.index({ updatedAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });
conversationHistorySchema.index({ userId: 1, updatedAt: -1 });

export default mongoose.model<IConversationHistory>('ConversationHistory', conversationHistorySchema);
