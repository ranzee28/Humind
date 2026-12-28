import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

function createLimitHandler(message) {
  return (_req, res) => {
    res.status(429).json({
      success: false,
      message,
      errors: [],
    });
  };
}

export const generalLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: createLimitHandler('Terlalu banyak permintaan. Silakan tunggu beberapa menit.'),
});

// Lebih ketat khusus endpoint autentikasi untuk mencegah brute-force
export const authLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: createLimitHandler(
    'Terlalu banyak percobaan masuk/daftar dari perangkat ini. Silakan coba lagi nanti.'
  ),
});

export const webhookLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: createLimitHandler('Batas permintaan webhook terlampaui.'),
});
