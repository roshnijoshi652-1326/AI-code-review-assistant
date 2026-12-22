const ApiResponse = require('../utils/apiResponse');
const config = require('../config/env');

/**
 * Centralized Global Error Handler Middleware
 * Gracefully handles syntax errors, body parser errors, and unhandled exceptions.
 */
const errorHandler = (err, req, res, next) => {
  // Edge Case: Client sent malformed JSON in request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return ApiResponse.error(
      res,
      'Malformed JSON payload: please check your request body syntax.',
      400,
      { details: err.message }
    );
  }

  // Edge Case: Request payload exceeded express body size limit
  if (err.type === 'entity.too.large') {
    return ApiResponse.error(
      res,
      'Request payload exceeds maximum allowed limit (2MB).',
      413
    );
  }

  const statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  const message = err.message || 'Internal Server Error';

  console.error(`[Error] ${req.method} ${req.originalUrl}:`, err.stack || err);

  const errorPayload = {
    message,
    ...(config.nodeEnv === 'development' && { stack: err.stack }),
  };

  return ApiResponse.error(res, message, statusCode, errorPayload);
};

module.exports = errorHandler;
