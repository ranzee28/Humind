import pino from 'pino';
import { env } from './env.js';

// Hapus otomatis seluruh field sensitif agar tidak pernah tercatat di log
const REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-webhook-signature"]',
  'req.body.password',
  'req.body.currentPassword',
  'req.body.newPassword',
  'req.body.refresh_token',
  'req.body.access_token',
  'req.body.account_number',
  'req.body.message',
  'req.body.observation',
  'req.body.clinical_hypothesis',
  'req.body.next_session_focus',
  'password',
  'token',
  'accessToken',
  'refreshToken',
  'secret',
  'apiKey',
  '*.password',
  '*.token',
  '*.authorization',
  '*.account_number',
  '*.account_number_enc',
];

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: REDACT_PATHS,
    censor: '[REDACTED]',
  },
  ...(env.NODE_ENV === 'development'
    ? {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:yyyy-mm-dd HH:MM:ss',
            ignore: 'pid,hostname',
          },
        },
      }
    : {}),
});
