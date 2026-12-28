import * as bookingService from '../services/booking.service.js';
import * as paymentService from '../services/payment.service.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createOrder = asyncHandler(async (req, res) => {
  const data = await bookingService.createOrder(req.user, req.body);
  return sendCreated(res, {
    message: 'Order dibuat dan slot dikunci sementara selama 15 menit.',
    data,
  });
});

export const scheduleNext = asyncHandler(async (req, res) => {
  const data = await bookingService.scheduleNextSession(req.user, req.body);
  return sendCreated(res, { message: 'Sesi lanjutan berhasil dijadwalkan.', data });
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const data = await bookingService.listMyOrders(req.user.id);
  return sendSuccess(res, { message: 'Daftar order dimuat.', data });
});

export const listMySessions = asyncHandler(async (req, res) => {
  const data = await bookingService.listMySessions(req.user.id);
  return sendSuccess(res, { message: 'Daftar sesi saya dimuat.', data });
});

export const cancelSession = asyncHandler(async (req, res) => {
  const data = await bookingService.cancelSessionByClient(req.user.id, req.params.id);
  return sendSuccess(res, { message: 'Sesi berhasil dibatalkan.', data });
});

export const chargePayment = asyncHandler(async (req, res) => {
  const data = await paymentService.createPaymentCharge(req.user, req.body);
  return sendCreated(res, { message: 'Tagihan pembayaran berhasil dibuat.', data });
});

export const getTransaction = asyncHandler(async (req, res) => {
  const data = await paymentService.getTransactionById(req.user, req.params.id);
  return sendSuccess(res, { message: 'Detail transaksi dimuat.', data });
});

export const handleWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-webhook-signature'] || '';
  const data = await paymentService.processPaymentWebhook({
    rawBody: req.rawBody || JSON.stringify(req.body),
    signature: String(signature),
    payload: req.body,
  });
  return sendSuccess(res, { message: 'Webhook pembayaran berhasil diproses.', data });
});

export const simulateMockPayment = asyncHandler(async (req, res) => {
  const data = await paymentService.simulateMockWebhook(req.user, req.body);
  return sendSuccess(res, { message: 'Simulasi webhook pembayaran selesai.', data });
});
