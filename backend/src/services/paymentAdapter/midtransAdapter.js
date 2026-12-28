import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { generateInvoiceRef } from '../../utils/numberGenerator.js';

function getMidtransBaseUrl() {
  return env.MIDTRANS_IS_PRODUCTION
    ? 'https://api.midtrans.com'
    : 'https://api.sandbox.midtrans.com';
}

function getAuthHeader() {
  const token = Buffer.from(`${env.MIDTRANS_SERVER_KEY}:`).toString('base64');
  return `Basic ${token}`;
}

function mapMidtransStatus(transactionStatus, fraudStatus) {
  const status = String(transactionStatus || '').toLowerCase();
  const fraud = String(fraudStatus || '').toLowerCase();

  if (status === 'settlement') return 'paid';
  if (status === 'capture') return fraud === 'challenge' ? 'pending' : 'paid';
  if (status === 'expire') return 'expired';
  if (status === 'cancel' || status === 'deny' || status === 'failure') return 'failed';
  if (status === 'refund' || status === 'partial_refund') return 'refunded';
  return 'pending';
}

/**
 * Payment Adapter Midtrans Core API (QRIS).
 * Menggunakan fetch bawaan Node.js 20+ tanpa dependency eksternal tambahan.
 */
export const midtransPaymentAdapter = {
  provider: 'midtrans',

  async createCharge({ order, paymentMethod, amountIdr, expiresAt }) {
    if (paymentMethod !== 'QRIS') {
      throw new AppError(
        400,
        'Saat ini Midtrans Core API hanya mengaktifkan metode QRIS. Silakan pilih QRIS.'
      );
    }
    if (!env.MIDTRANS_SERVER_KEY) {
      throw new AppError(500, 'MIDTRANS_SERVER_KEY belum dikonfigurasi di server.');
    }

    const gatewayRef = generateInvoiceRef();
    const grossAmount = Math.round(Number(amountIdr));

    const body = {
      payment_type: 'qris',
      transaction_details: {
        order_id: gatewayRef,
        gross_amount: grossAmount,
      },
      qris: {
        acquirer: 'gopay',
      },
      custom_expiry: {
        expiry_duration: env.SLOT_HOLD_MINUTES,
        unit: 'minute',
      },
      custom_field1: order.order_number,
    };

    let response;
    let data;
    try {
      response = await fetch(`${getMidtransBaseUrl()}/v2/charge`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: getAuthHeader(),
        },
        body: JSON.stringify(body),
      });
      data = await response.json();
    } catch {
      throw new AppError(502, 'Gagal terhubung ke server Midtrans. Silakan coba lagi.');
    }

    const midtransCode = Number(data?.status_code || response.status);
    if (!response.ok || midtransCode >= 400) {
      throw new AppError(
        502,
        data?.status_message || 'Midtrans menolak pembuatan tagihan QRIS.'
      );
    }

    const qrAction = Array.isArray(data?.actions)
      ? data.actions.find((a) => a.name === 'generate-qr-code')
      : null;

    return {
      payment_gateway_ref: data.order_id || gatewayRef,
      payment_url: qrAction?.url || null,
      qr_payload: data.qr_string || qrAction?.url || null,
      virtual_account_number: null,
      expires_at: data.expiry_time ? new Date(data.expiry_time).toISOString() : expiresAt,
      raw_response: {
        provider: 'midtrans',
        simulated: false,
        order_number: order.order_number,
        transaction_id: data.transaction_id || null,
        status_code: data.status_code || null,
        transaction_status: data.transaction_status || 'pending',
        payment_type: data.payment_type || 'qris',
        gross_amount: data.gross_amount || String(grossAmount),
        created_at: new Date().toISOString(),
      },
    };
  },

  /**
   * Verifikasi signature_key SHA-512 resmi Midtrans:
   * SHA512(order_id + status_code + gross_amount + serverKey)
   */
  verifyWebhookSignature(_rawBody, _signatureHeader, payload = {}) {
    if (!env.MIDTRANS_SERVER_KEY) return false;
    const { order_id, status_code, gross_amount, signature_key } = payload;
    if (!order_id || !status_code || !gross_amount || !signature_key) {
      return false;
    }

    const expectedHex = crypto
      .createHash('sha512')
      .update(`${order_id}${status_code}${gross_amount}${env.MIDTRANS_SERVER_KEY}`)
      .digest('hex');

    const receivedHex = String(signature_key).trim().toLowerCase();
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    let receivedBuf;
    try {
      receivedBuf = Buffer.from(receivedHex, 'hex');
    } catch {
      return false;
    }
    if (expectedBuf.length !== receivedBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, receivedBuf);
  },

  normalizeWebhookPayload(payload) {
    const mappedStatus = mapMidtransStatus(payload.transaction_status, payload.fraud_status);
    return {
      payment_gateway_ref: payload.order_id,
      status: mappedStatus,
      gross_amount_idr:
        payload.gross_amount !== undefined ? Number(payload.gross_amount) : undefined,
      paid_at:
        mappedStatus === 'paid' && payload.settlement_time
          ? new Date(payload.settlement_time).toISOString()
          : undefined,
      raw_event_id: payload.transaction_id || undefined,
    };
  },
};
