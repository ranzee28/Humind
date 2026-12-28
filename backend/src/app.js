import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import { requestLogger } from './middlewares/requestLogger.js';
import { generalLimiter } from './middlewares/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import apiV1Routes from './routes/index.js';

const app = express();

// Percaya 1 proxy hop (misal saat di-deploy di balik Nginx / Render / Railway)
app.set('trust proxy', 1);
app.disable('x-powered-by');

// 1. Security HTTP headers (Helmet)
app.use(helmet());

// 2. CORS dengan whitelist ketat dari .env (tanpa wildcard *)
app.use(
  cors({
    origin(origin, callback) {
      // Izinkan request tanpa Origin header (Postman, curl, aplikasi mobile native)
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS_ORIGIN_NOT_ALLOWED'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Webhook-Signature', 'X-Request-Id'],
    credentials: true,
    maxAge: 600,
  })
);

// 3. Logging terstruktur (pino-http dengan redaction secret)
app.use(requestLogger);

// 4. Pembatasan ukuran body & penyimpanan rawBody khusus verifikasi HMAC webhook
app.use(
  express.json({
    limit: '100kb',
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  })
);
app.use(express.urlencoded({ extended: false, limit: '50kb' }));

// 5. Rate limiter umum
app.use(generalLimiter);

// Root info ringkas
app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'Humind REST API aktif. Gunakan prefix /api/v1 (contoh: /api/v1/health).',
    data: { version: '1.0.0' },
  });
});

// 6. Routing API v1
app.use('/api/v1', apiV1Routes);

// 7. Penanganan 404 & error terpusat tanpa stack trace
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
