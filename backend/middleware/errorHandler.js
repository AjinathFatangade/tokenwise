import { ZodError } from 'zod';

/**
 * 404 handler for unknown API routes.
 */
export function notFoundHandler(_req, res) {
  res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: 'Route not found',
  });
}

/**
 * Centralized Express error handler.
 * Never leaks stack traces, SQL queries, or secrets in responses.
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: 'Please fix the validation errors and try again.',
      errors: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  // Handle malformed JSON request body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      code: 'INVALID_JSON',
      message: 'Malformed JSON request body.',
    });
  }

  // Handle oversized request body
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Request payload exceeds the maximum allowed size (100KB).',
    });
  }

  const status = Number.isInteger(err.status) ? err.status : 500;
  const isProd = process.env.NODE_ENV === 'production';

  if (status >= 500) {
    console.error(`[API Error ${status}]`, err.code || 'INTERNAL', err.message);
  }

  return res.status(status).json({
    success: false,
    code: err.code || (status === 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'),
    message:
      isProd && status === 500
        ? 'An unexpected server error occurred. Please try again later.'
        : err.message || 'Internal server error',
    ...(err.fallbackToManual ? { fallbackToManual: true } : {}),
  });
}
