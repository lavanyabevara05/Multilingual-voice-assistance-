import mongoose from 'mongoose';

const SUPPORTED_LANGUAGES = ['en', 'te', 'hi', 'ta', 'kn', 'mr', 'or'];

const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['ghats', 'transport', 'parking', 'facilities', 'medical', 'emergency', 'general'],
      default: 'general',
    },
    language: {
      type: String,
      enum: SUPPORTED_LANGUAGES,
      default: 'en',
      lowercase: true,
      trim: true,
    },
    keywords: [{ type: String, trim: true, lowercase: true }],
    sourceName: { type: String, trim: true, default: '' },
    sourceUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator(value) {
          if (!value) return true;
          return /^https?:\/\/\S+$/i.test(value);
        },
        message: 'sourceUrl must be a valid HTTP or HTTPS URL',
      },
    },
    verified: { type: Boolean, default: false },
    verifiedAt: { type: Date, default: null },
    isDemoData: { type: Boolean, default: true },
    sourceNote: { type: String, trim: true, default: 'DEMO DATA' },
  },
  { timestamps: true }
);

faqSchema.index({ language: 1, category: 1, verified: 1 });
faqSchema.index({ keywords: 1 });

export default mongoose.models.FAQ || mongoose.model('FAQ', faqSchema);
