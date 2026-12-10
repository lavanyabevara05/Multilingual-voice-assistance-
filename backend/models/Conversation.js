import mongoose from 'mongoose';

const SUPPORTED_LANGUAGES = ['en', 'te', 'hi', 'ta', 'kn', 'mr', 'or'];

const messageSubSchema = new mongoose.Schema(
  {
    sender: { type: String, enum: ['pilgrim', 'assistant', 'system'], required: true },
    text: { type: String, required: true, trim: true },
    translatedText: { type: String, trim: true },
    matchedFaqId: { type: String, default: null },
    faqRef: { type: mongoose.Schema.Types.ObjectId, ref: 'FAQ', default: null },
    confidence: { type: Number, min: 0, max: 1, default: 0 },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, trim: true },
    sessionTokenHash: { type: String, select: false, default: null },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    language: {
      type: String,
      enum: SUPPORTED_LANGUAGES,
      default: 'en',
      lowercase: true,
      trim: true,
    },
    channel: {
      type: String,
      enum: ['web', 'voice', 'whatsapp', 'telephony'],
      default: 'web',
    },
    status: {
      type: String,
      enum: ['active', 'resolved', 'escalated', 'closed'],
      default: 'active',
    },
    messages: [messageSubSchema],
    escalated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

conversationSchema.index({ status: 1, channel: 1, updatedAt: -1 });

export default mongoose.models.Conversation ||
  mongoose.model('Conversation', conversationSchema);
