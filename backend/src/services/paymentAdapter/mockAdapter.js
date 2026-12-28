import { computeHmacSignature, verifyHmacSignature } from '../../utils/encryption.js';
import { generateInvoiceRef } from '../../utils/numberGenerator.js';

/**
 * Payment Adapter Mode Mock (untuk development & pengujian Postman sebelum vendor OQ-09 diputuskan).
 * Mengimplementasikan kontrak yang sama dengan adapter Midtrans / Xendit / Tripay di masa depan.
 */
export const mockPaymentAdapter = {
  provider: 'mock',

  async createCharge({ order, paymentMethod, amountIdr, expiresAt }) {
    const gatewayRef = generateInvoiceRef();
    const isQris = paymentMethod === 'QRIS';
    const bankSuffix = paymentMethod.replace('VA_', '');

    return {
      payment_gateway_ref: gatewayRef,
      payment_url: `https://mock-pay.humind.local/invoices/${gatewayRef}`,
      qr_payload: isQris
        ? `HUMIND-MOCK-QRIS|${order.order_number}|${gatewayRef}|${amountIdr}|${expiresAt}`
        : null,
      virtual_account_number: isQris ? null : `8808${bankSuffix.length}${Date.now().toString().slice(-10)}`,
      raw_response: {
        provider: 'mock',
        simulated: true,
        order_number: order.order_number,
        payment_method: paymentMethod,
        gross_amount_idr: amountIdr,
        created_at: new Date().toISOString(),
      },
    };
  },

  verifyWebhookSignature(rawBody, signature) {
    return verifyHmacSignature(rawBody, signature);
  },

  signMockPayload(rawBody) {
    return computeHmacSignature(rawBody);
  },
};
