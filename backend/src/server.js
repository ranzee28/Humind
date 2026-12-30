import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { initSocket, closeSocket } from './socket/index.js';

const server = http.createServer(app);
initSocket(server);

server.listen(env.PORT, () => {
  logger.info(
    { port: env.PORT, env: env.NODE_ENV, paymentProvider: env.PAYMENT_PROVIDER },
    `Humind Backend API & Socket.IO berjalan di http://localhost:${env.PORT}/api/v1/health`
  );
});

function gracefulShutdown(signal) {
  logger.info({ signal }, 'Menerima sinyal berhenti, menutup server secara aman...');
  closeSocket();
  server.close(() => {
    logger.info('Server HTTP & Socket.IO berhasil ditutup.');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Batas waktu penutupan habis, menghentikan paksa.');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
