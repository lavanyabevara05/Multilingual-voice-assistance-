import mongoose from 'mongoose';

const helpdeskTicketSchema = new mongoose.Schema(
  {
    ticketCode: { type: String, required: true, unique: true },
    pilgrimName: { type: String, default: 'Anonymous Pilgrim', trim: true },
    contactInfo: { type: String, default: 'Not provided', trim: true },
    language: { type: String, default: 'en' },
    question: { type: String, required: true, trim: true },
    category: { type: String, default: 'general' },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved'],
      default: 'open',
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolutionNotes: { type: String, default: '' },
    channel: {
      type: String,
      enum: ['web', 'voice', 'whatsapp', 'telephony'],
      default: 'web',
    },
  },
  { timestamps: true }
);

export default mongoose.models.HelpdeskTicket ||
  mongoose.model('HelpdeskTicket', helpdeskTicketSchema);
