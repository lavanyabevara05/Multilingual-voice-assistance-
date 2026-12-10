import mongoose from 'mongoose';

const SUPPORTED_LANGUAGES = ['en', 'te', 'hi', 'ta', 'kn', 'mr', 'or'];

const helpdeskTicketSchema = new mongoose.Schema(
  {
    ticketCode: { type: String, required: true, unique: true, trim: true },
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', default: null },
    pilgrimName: { type: String, default: 'Anonymous Pilgrim', trim: true },
    contactInfo: { type: String, default: 'Not provided', trim: true },
    language: {
      type: String,
      enum: SUPPORTED_LANGUAGES,
      default: 'en',
      lowercase: true,
      trim: true,
    },
    question: { type: String, required: true, trim: true },
    category: { type: String, trim: true, default: 'general' },
    escalationReason: { type: String, trim: true, default: '' },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved'],
      default: 'open',
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolutionNotes: { type: String, trim: true, default: '' },
    channel: {
      type: String,
      enum: ['web', 'voice', 'whatsapp', 'telephony'],
      default: 'web',
    },
  },
  { timestamps: true }
);

helpdeskTicketSchema.index({ status: 1, priority: 1, createdAt: -1 });
helpdeskTicketSchema.index({ conversation: 1 });

export default mongoose.models.HelpdeskTicket ||
  mongoose.model('HelpdeskTicket', helpdeskTicketSchema);
