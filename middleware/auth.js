const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Extract Bearer token from Authorization header if present.
 */
function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}

/**
 * Verify a JWT and resolve the corresponding User document from MongoDB.
 */
async function resolveUserFromToken(token) {
  if (!process.env.JWT_SECRET) {
    return { status: 500, message: 'Server authentication configuration error.' };
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (jwtError) {
    const message =
      jwtError.name === 'TokenExpiredError'
        ? 'Session expired. Please log in again.'
        : 'Not authorized. Invalid token.';
    return { status: 401, message };
  }

  const userId = decoded && (decoded.id || decoded.userId || decoded._id);
  if (!userId) {
    return { status: 401, message: 'Not authorized. Invalid token payload.' };
  }

  const user = await User.findById(userId);
  if (!user) {
    return { status: 401, message: 'Not authorized. User no longer exists.' };
  }
  if (user.isActive === false) {
    return { status: 401, message: 'Not authorized. Account is disabled.' };
  }

  return { user };
}

/**
 * Protect private routes by verifying the Bearer JWT and attaching req.user.
 */
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Missing Bearer token.'
      });
    }

    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Token is empty.'
      });
    }

    const result = await resolveUserFromToken(token);
    if (!result.user) {
      if (result.status === 500) {
        console.error('Auth middleware error: JWT_SECRET is not configured.');
      }
      return res.status(result.status).json({
        success: false,
        message: result.message
      });
    }

    req.user = result.user;
    return next();
  } catch (error) {
    console.error('Unexpected error in protect middleware:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error during authentication.'
    });
  }
}

/**
 * Attach req.user when a valid Bearer JWT is supplied, otherwise continue as guest.
 */
async function optionalAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }

    const result = await resolveUserFromToken(token);
    req.user = result.user || null;
    return next();
  } catch (error) {
    req.user = null;
    return next();
  }
}

module.exports = { protect, optionalAuth };
