import { env } from '../../config/env.js';
import { mockPaymentAdapter } from './mockAdapter.js';
import { midtransPaymentAdapter } from './midtransAdapter.js';

const ADAPTERS = {
  mock: mockPaymentAdapter,
  midtrans: midtransPaymentAdapter,
};

export function getPaymentAdapter(providerName = env.PAYMENT_PROVIDER) {
  const adapter = ADAPTERS[providerName];
  if (!adapter) {
    throw new Error(`Payment provider '${providerName}' belum dikonfigurasi.`);
  }
  return adapter;
}
