import rateLimit from 'express-rate-limit';

/**
 * Factory for creating consistent JSON rate limiters.
 * Disabled only when explicitly requested via env? No—keep active and testable!
 */
function buildLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        code: 'RATE_LIMIT_EXCEEDED',
        message,
      });
    },
  });
}

export const generalApiLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: 'Too many requests from this IP. Please try again in a few minutes.',
});

export const aiExtractionLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 15,
  message: 'AI extraction limit reached for this hour. You can continue using manual workload entry.',
});

export const leadAndReportLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: 'Too many report or email submissions from this IP. Please wait before trying again.',
});
