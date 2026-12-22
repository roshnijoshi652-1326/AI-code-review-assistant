const jwt = require('jsonwebtoken');
const config = require('../config/env');
const ApiResponse = require('../utils/apiResponse');

/**
 * Extracts and verifies JWT from Authorization header
 * Handles malformed headers, expired tokens, and invalid signatures gracefully.
 */
const extractAndVerifyToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') {
    return { error: 'Authorization header is missing or empty', statusCode: 401 };
  }

  const parts = authHeader.trim().split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return {
      error: 'Invalid Authorization header format. Expected format: "Bearer <token>"',
      statusCode: 401,
    };
  }

  const token = parts[1];
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    return { user: decoded };
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return { error: 'Authentication token has expired. Please log in again.', statusCode: 401 };
    }
    if (err instanceof jwt.JsonWebTokenError) {
      return { error: 'Invalid or forged authentication token.', statusCode: 401 };
    }
    return { error: 'Token verification failed.', statusCode: 401 };
  }
};

/**
 * Strict Authentication Middleware: Blocks request if JWT is missing or invalid
 */
const requireAuth = (req, res, next) => {
  const result = extractAndVerifyToken(req);
  if (result.error) {
    return ApiResponse.error(res, result.error, result.statusCode);
  }
  req.user = result.user;
  next();
};

/**
 * Optional Authentication Middleware: Attaches req.user if valid token exists, otherwise continues
 */
const optionalAuth = (req, res, next) => {
  if (req.headers.authorization) {
    const result = extractAndVerifyToken(req);
    if (result.user) {
      req.user = result.user;
    }
  }
  next();
};

module.exports = {
  requireAuth,
  optionalAuth,
};

