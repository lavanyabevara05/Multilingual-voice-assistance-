import mongoose from 'mongoose';
import User, { verifyPassword } from '../models/User.js';
import { isDatabaseConnected } from '../config/database.js';
import { signAuthToken } from '../middleware/authMiddleware.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const MAX_EMAIL_LENGTH = 160;
const MAX_PASSWORD_BYTES = 72;

function buildError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function toSafeUserProfile(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    preferredLanguage: user.preferredLanguage || 'en',
    isActive: Boolean(user.isActive),
    createdAt: user.createdAt || null,
    updatedAt: user.updatedAt || null,
  };
}

function validateLoginPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw buildError('Request body must be a JSON object.', 400);
  }

  const { email, password } = body;

  if (email === undefined || email === null || password === undefined || password === null) {
    throw buildError('Email and password are required.', 400);
  }
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw buildError('Email and password must be strings.', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw buildError('Email and password are required.', 400);
  }
  if (normalizedEmail.length > MAX_EMAIL_LENGTH || !EMAIL_REGEX.test(normalizedEmail)) {
    throw buildError('Please provide a valid email address.', 400);
  }

  return {
    email: normalizedEmail,
    password,
  };
}

export function createAuthController(deps = {}) {
  const UserModel = deps.User || User;
  const verifyPasswordFn = deps.verifyPassword || verifyPassword;
  const signTokenFn = deps.signAuthToken || signAuthToken;
  const isDbConnectedFn = deps.isDatabaseConnected || isDatabaseConnected;

  async function handleLogin(req, res, next) {
    try {
      const { email, password } = validateLoginPayload(req.body);

      if (!isDbConnectedFn()) {
        return res.status(503).json({
          success: false,
          error: 'Authentication database is currently unavailable.',
        });
      }

      if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
        return res.status(401).json({
          success: false,
          error: 'Invalid email or password.',
        });
      }

      const user = await UserModel.findOne({ email })
        .select('_id name email passwordHash role preferredLanguage isActive createdAt updatedAt')
        .lean();

      if (!user || !user.passwordHash) {
        return res.status(401).json({
          success: false,
          error: 'Invalid email or password.',
        });
      }

      const passwordMatches = await verifyPasswordFn(password, user.passwordHash);
      if (!passwordMatches || user.isActive !== true) {
        return res.status(401).json({
          success: false,
          error: 'Invalid email or password.',
        });
      }

      const token = signTokenFn(user);

      return res.json({
        success: true,
        data: {
          token,
          tokenType: 'Bearer',
          expiresIn: process.env.JWT_EXPIRES_IN || '2h',
          user: toSafeUserProfile(user),
        },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function handleGetMe(req, res, next) {
    try {
      if (!req.user || req.user.authenticated !== true || !req.user.id) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required.',
        });
      }

      const userId = String(req.user.id);
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(401).json({
          success: false,
          error: 'Invalid authentication state.',
        });
      }

      if (!isDbConnectedFn()) {
        return res.status(503).json({
          success: false,
          error: 'Authentication database is currently unavailable.',
        });
      }

      const user = await UserModel.findById(userId)
        .select('_id name email role preferredLanguage isActive createdAt updatedAt')
        .lean();

      if (!user || user.isActive !== true) {
        return res.status(401).json({
          success: false,
          error: 'Account is inactive or no longer exists.',
        });
      }

      return res.json({
        success: true,
        data: {
          user: toSafeUserProfile(user),
        },
      });
    } catch (error) {
      return next(error);
    }
  }

  return { handleLogin, handleGetMe };
}

const defaultAuthController = createAuthController();
export const handleLogin = defaultAuthController.handleLogin;
export const handleGetMe = defaultAuthController.handleGetMe;
