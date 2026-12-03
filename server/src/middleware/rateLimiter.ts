import rateLimit from 'express-rate-limit';

export function createAIRateLimiter(enabled: boolean = true) {
  if (!enabled) {
    return (_req: unknown, _res: unknown, next: () => void) => next();
  }

  return rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message:
          'Too many AI generation requests in a short window. Please wait a minute and retry.',
      },
    },
  });
}
