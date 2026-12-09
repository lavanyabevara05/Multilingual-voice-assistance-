import mongoose from 'mongoose';

const messageSubSchema = new mongoose.Schema(
  {
    sender: { type: String, enum: ['pilgrim', 'assistant', 'system'], required: true },
    text: { type: String, required: true },
    translatedText: { type: String },
    matchedFaqId: { type: String },
    confidence: { type: Number, default: 0 },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, index: true },
    language: { type: String, default: 'en' },
    channel: {
      type: String,
      enum: ['web', 'voice', 'whatsapp', 'telephony'],
      default: 'web',
    },
    messages: [messageSubSchema],
    escalated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.Conversation ||
  mongoose.model('Conversation', conversationSchema);
