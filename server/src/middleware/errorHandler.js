/**
 * Fallback 404 middleware for unmatched routes.
 */
export function notFound(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Centralized Express error handler.
 * Normalizes Mongoose validation, duplicate key, and cast errors into clean HTTP responses.
 */
export function errorHandler(err, _req, res, _next) {
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      message: details[0] || 'Validation failed',
      errors: details,
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      message: `A record with that ${field} already exists.`,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      message: `Invalid identifier format for ${err.path || 'resource'}.`,
    });
  }

  const statusCode = err.statusCode || 500;
  const response = {
    message: err.message || 'Internal server error',
  };
  if (err.code) {
    response.code = err.code;
  }

  if (statusCode >= 500 && err.code !== 'AI_NOT_CONFIGURED' && process.env.NODE_ENV !== 'test') {
    console.error(err);
  }

  res.status(statusCode).json(response);
}
