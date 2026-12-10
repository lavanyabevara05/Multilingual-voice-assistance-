import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { isDatabaseConnected } from '../config/database.js';

const JWT_ALGORITHM = 'HS256';
const JWT_ISSUER = 'pushkara-mitra-api';
const DEFAULT_JWT_EXPIRES_IN = '2h';
const INSECURE_PLACEHOLDER_SECRET = 'replace-with-local-dev-secret';
const MIN_SECRET_LENGTH = 32;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret === INSECURE_PLACEHOLDER_SECRET || secret.length < MIN_SECRET_LENGTH) {
    return null;
  }
  return secret;
}

export function signAuthToken(user, options = {}) {
  const secret = getJwtSecret();
  if (!secret) {
    throw new Error('JWT_SECRET is not securely configured.');
  }

  const userId = user?._id || user?.id;
  if (!userId || !user?.role) {
    throw new Error('User id and role are required to sign JWT.');
  }

  return jwt.sign(
    {
      sub: String(userId),
      role: String(user.role),
    },
    secret,
    {
      algorithm: JWT_ALGORITHM,
      expiresIn: options.expiresIn || process.env.JWT_EXPIRES_IN || DEFAULT_JWT_EXPIRES_IN,
      issuer: JWT_ISSUER,
    }
  );
}

function extractBearerToken(authHeader) {
  if (typeof authHeader !== 'string') return null;
  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    return null;
  }
  return parts[1];
}

export function createAuthenticateMiddleware(deps = {}) {
  const UserModel = deps.User || User;
  const isDbConnectedFn = deps.isDatabaseConnected || isDatabaseConnected;

  return async function authenticateJwtMiddleware(req, res, next) {
    const authHeader = req.headers?.authorization || req.headers?.Authorization;
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required.',
      });
    }

    const token = extractBearerToken(authHeader);
    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Malformed authorization header.',
      });
    }

    const secret = getJwtSecret();
    if (!secret) {
      return res.status(503).json({
        success: false,
        error: 'Authentication service is not configured.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, secret, {
        algorithms: [JWT_ALGORITHM],
        issuer: JWT_ISSUER,
      });
    } catch (err) {
      const message =
        err?.name === 'TokenExpiredError'
          ? 'Authentication token expired.'
          : 'Invalid authentication token.';
      return res.status(401).json({
        success: false,
        error: message,
      });
    }

    const subjectId = decoded?.sub ? String(decoded.sub) : '';
    if (!subjectId || !mongoose.Types.ObjectId.isValid(subjectId)) {
      return res.status(401).json({
        success: false,
        error: 'Invalid authentication token.',
      });
    }

    if (!isDbConnectedFn()) {
      return res.status(503).json({
        success: false,
        error: 'Authentication database is currently unavailable.',
      });
    }

    try {
      const user = await UserModel.findById(subjectId)
        .select('_id role preferredLanguage isActive')
        .lean();

      if (!user || user.isActive !== true) {
        return res.status(401).json({
          success: false,
          error: 'Account is inactive or no longer exists.',
        });
      }

      req.user = {
        id: String(user._id),
        role: user.role,
        preferredLanguage: user.preferredLanguage || 'en',
        authenticated: true,
      };
      return next();
    } catch {
      return res.status(503).json({
        success: false,
        error: 'Unable to verify authentication state.',
      });
    }
  };
}

export const authenticateJwt = createAuthenticateMiddleware();

export function createOptionalAuthMiddleware(deps = {}) {
  const authMiddleware = createAuthenticateMiddleware(deps);
  return function optionalAuthMiddleware(req, res, next) {
    const authHeader = req.headers?.authorization || req.headers?.Authorization;
    if (!authHeader) {
      req.user = null;
      return next();
    }
    return authMiddleware(req, res, next);
  };
}

export const optionalAuth = createOptionalAuthMiddleware();

export function requireRole(...allowedRoles) {
  const allowedSet = new Set(allowedRoles);
  return function roleAuthorizationMiddleware(req, res, next) {
    if (!req.user || req.user.authenticated !== true) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required.',
      });
    }

    if (!allowedSet.has(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions for this resource.',
      });
    }

    return next();
  };
}

/**
 * Backward-compatible middleware export used by protected helpdesk routes.
 * Enforces real JWT verification and staff/operator/admin authorization.
 */
export function requireAuthPlaceholder(req, res, next) {
  return authenticateJwt(req, res, (err) => {
    if (err) return next(err);
    return requireRole('admin', 'operator', 'volunteer')(req, res, next);
  });
}
