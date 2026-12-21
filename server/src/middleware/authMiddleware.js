import { getDatabaseStatus } from '../config/db.js';
import { User } from '../models/User.js';
import { extractRequestToken, verifyAccessToken } from '../services/authService.js';
import { getDemoSession } from '../services/demoService.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Requires a valid JWT (from HttpOnly cookie or Bearer header), verifies the
 * user still exists, tokenVersion matches, and email is verified.
 */
export async function requireAuth(req, _res, next) {
  const token = extractRequestToken(req);

  if (!token) {
    return next(
      new ApiError(401, 'Authentication required. Please log in to continue.', null, 'AUTH_REQUIRED')
    );
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(
        new ApiError(401, 'Your session has expired. Please log in again.', null, 'AUTH_TOKEN_EXPIRED')
      );
    }
    return next(new ApiError(401, 'Invalid authentication token.', null, 'AUTH_INVALID_TOKEN'));
  }

  // Reject scoped 2FA challenge tokens or non-access tokens on protected routes
  if (decoded.purpose && decoded.purpose !== 'access') {
    return next(
      new ApiError(401, 'Please complete two-factor verification to continue.', null, 'AUTH_2FA_REQUIRED')
    );
  }

  // Handle isolated Demo Mode sessions without touching MongoDB
  if (decoded.isDemo && decoded.dsid) {
    const demoSession = getDemoSession(decoded.dsid);
    if (!demoSession) {
      return next(
        new ApiError(
          401,
          'Your demo session has expired. Click "Continue with Demo Account" to start a fresh session.',
          null,
          'DEMO_SESSION_EXPIRED'
        )
      );
    }

    req.auth = {
      userId: demoSession.user.id,
      role: 'user',
      isDemo: true,
      demoSessionId: demoSession.sessionId,
    };
    req.user = demoSession.user;
    req.demoSession = demoSession;
    return next();
  }

  if (!getDatabaseStatus().isConnected) {
    return next(
      new ApiError(503, 'Database is unavailable. Please try again shortly.', null, 'DB_UNAVAILABLE')
    );
  }

  try {
    const user = await User.findById(decoded.sub);
    if (!user) {
      return next(
        new ApiError(401, 'Account associated with this session no longer exists.', null, 'AUTH_USER_MISSING')
      );
    }

    if ((decoded.tv ?? 0) !== (user.tokenVersion ?? 0)) {
      return next(
        new ApiError(
          401,
          'This session is no longer valid. Please log in again.',
          null,
          'AUTH_SESSION_REVOKED'
        )
      );
    }

    if (user.accountStatus === 'suspended' || user.accountStatus === 'deactivated') {
      return next(
        new ApiError(
          403,
          'Your account is currently disabled. Please contact support for assistance.',
          null,
          'AUTH_ACCOUNT_DISABLED'
        )
      );
    }

    if (!user.isEmailVerified || user.accountStatus === 'pending_verification') {
      return next(
        new ApiError(
          403,
          'Please verify your email address before accessing this resource.',
          null,
          'AUTH_EMAIL_NOT_VERIFIED'
        )
      );
    }

    req.auth = {
      userId: user._id.toString(),
      role: user.role,
      isDemo: false,
      jti: decoded.jti || null,
    };
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Blocks isolated Demo Mode sessions from accessing real user data or
 * administrative endpoints. Must be placed after `requireAuth`.
 */
export function requireNonDemo(req, _res, next) {
  if (!req.auth) {
    return next(new ApiError(401, 'Authentication required.', null, 'AUTH_REQUIRED'));
  }

  if (req.auth.isDemo) {
    return next(
      new ApiError(
        403,
        'This action is not available in Demo Mode. Please sign in with a regular account.',
        null,
        'DEMO_ACCESS_DENIED'
      )
    );
  }

  return next();
}

/**
 * Restricts route access to users matching one of the allowed roles.
 * Always blocks Demo Mode sessions from privileged roles.
 * Must be placed after `requireAuth`.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.auth) {
      return next(new ApiError(401, 'Authentication required.', null, 'AUTH_REQUIRED'));
    }

    if (req.auth.isDemo && !allowedRoles.includes('demo')) {
      return next(
        new ApiError(
          403,
          'Demo accounts cannot access administrative or restricted resources.',
          null,
          'DEMO_ACCESS_DENIED'
        )
      );
    }

    if (!allowedRoles.includes(req.auth.role)) {
      return next(
        new ApiError(403, 'You do not have permission to perform this action.', null, 'FORBIDDEN')
      );
    }

    return next();
  };
}
