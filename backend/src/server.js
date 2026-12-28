import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

const server = app.listen(env.PORT, () => {
  logger.info(
    { port: env.PORT, env: env.NODE_ENV, paymentProvider: env.PAYMENT_PROVIDER },
    `Humind Backend API berjalan di http://localhost:${env.PORT}/api/v1/health`
  );
});

function gracefulShutdown(signal) {
  logger.info({ signal }, 'Menerima sinyal berhenti, menutup server secara aman...');
  server.close(() => {
    logger.info('Server HTTP berhasil ditutup.');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Batas waktu penutupan habis, menghentikan paksa.');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
