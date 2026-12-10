import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const SUPPORTED_LANGUAGES = ['en', 'te', 'hi', 'ta', 'kn', 'mr', 'or'];
const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$.{53}$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72;

function getBcryptRounds() {
  const parsed = Number(process.env.BCRYPT_SALT_ROUNDS);
  if (Number.isInteger(parsed) && parsed >= 10 && parsed <= 14) {
    return parsed;
  }
  return 12;
}

export function validateRawPassword(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    const err = new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
    err.statusCode = 400;
    throw err;
  }
  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    const err = new Error(`Password must not exceed ${MAX_PASSWORD_BYTES} bytes.`);
    err.statusCode = 400;
    throw err;
  }
}

export async function hashPassword(plainPassword) {
  validateRawPassword(plainPassword);
  return bcrypt.hash(plainPassword, getBcryptRounds());
}

export async function verifyPassword(plainPassword, passwordHash) {
  if (typeof plainPassword !== 'string' || typeof passwordHash !== 'string' || !passwordHash) {
    return false;
  }
  if (Buffer.byteLength(plainPassword, 'utf8') > MAX_PASSWORD_BYTES) {
    return false;
  }
  return bcrypt.compare(plainPassword, passwordHash);
}

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      match: [/^\+?[0-9\s-]{7,15}$/, 'Please provide a valid phone number'],
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['admin', 'volunteer', 'operator', 'pilgrim'],
      default: 'pilgrim',
    },
    preferredLanguage: {
      type: String,
      enum: SUPPORTED_LANGUAGES,
      default: 'en',
      lowercase: true,
      trim: true,
    },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function hashModifiedPassword() {
  if (!this.isModified('passwordHash') || !this.passwordHash) {
    return;
  }
  if (BCRYPT_HASH_PATTERN.test(this.passwordHash)) {
    return;
  }
  if (Buffer.byteLength(this.passwordHash, 'utf8') > MAX_PASSWORD_BYTES) {
    throw new Error(`Password must not exceed ${MAX_PASSWORD_BYTES} bytes.`);
  }
  this.passwordHash = await bcrypt.hash(this.passwordHash, getBcryptRounds());
});

userSchema.methods.comparePassword = function comparePassword(plainPassword) {
  return verifyPassword(plainPassword, this.passwordHash);
};

userSchema.index({ role: 1, isActive: 1 });

export default mongoose.models.User || mongoose.model('User', userSchema);
