import mongoose from 'mongoose';

const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['ghats', 'transport', 'parking', 'facilities', 'medical', 'emergency', 'general'],
      default: 'general',
    },
    language: { type: String, default: 'en' },
    keywords: [{ type: String, trim: true }],
    verified: { type: Boolean, default: false },
    isDemoData: { type: Boolean, default: true },
    sourceNote: { type: String, default: 'DEMO DATA' },
  },
  { timestamps: true }
);

export default mongoose.models.FAQ || mongoose.model('FAQ', faqSchema);
