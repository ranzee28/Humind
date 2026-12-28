import { supabaseAdmin } from '../config/supabase.js';
import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';
import { getPaymentAdapter } from './paymentAdapter/index.js';
import { releaseExpiredSlotLocks } from './catalog.service.js';

function isMidtransWebhookPayload(payload) {
  return Boolean(payload && payload.signature_key && payload.order_id && payload.transaction_status);
}

export async function createPaymentCharge(user, { order_id, payment_method }) {
  await releaseExpiredSlotLocks();

  const { data: order, error: orderErr } = await supabaseAdmin
    .from('counseling_orders')
    .select('*, counseling_packages (*)')
    .eq('id', order_id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (orderErr || !order) {
    throw new AppError(404, 'Order tidak ditemukan.');
  }
  if (order.order_status !== 'pending_payment') {
    throw new AppError(400, `Order berstatus '${order.order_status}' tidak dapat ditagih ulang.`);
  }

  const pkg = order.counseling_packages;
  const amountIdr = Number(pkg.final_price_idr);
  const defaultExpiresAt = new Date(Date.now() + env.SLOT_HOLD_MINUTES * 60 * 1000).toISOString();

  const adapter = getPaymentAdapter();
  const charge = await adapter.createCharge({
    order,
    paymentMethod: payment_method,
    amountIdr,
    expiresAt: defaultExpiresAt,
  });

  const expiresAt = charge.expires_at || defaultExpiresAt;

  // Sinkronkan batas hold slot dengan batas waktu bayar
  await supabaseAdmin
    .from('counseling_sessions')
    .update({ lock_expires_at: expiresAt })
    .eq('order_id', order.id)
    .eq('session_status', 'locked');

  const { data: trx, error: trxErr } = await supabaseAdmin
    .from('transactions')
    .insert({
      order_id: order.id,
      payment_gateway_ref: charge.payment_gateway_ref,
      payment_method,
      original_price_idr: Number(pkg.original_price_idr),
      discount_percentage: Number(pkg.discount_percentage),
      gross_amount_idr: amountIdr,
      payment_status: 'pending',
      payment_url: charge.payment_url,
      qr_payload: charge.qr_payload,
      expires_at: expiresAt,
      raw_response: charge.raw_response,
    })
    .select('*')
    .single();

  if (trxErr) {
    throw new AppError(500, 'Gagal membuat transaksi pembayaran.');
  }

  return {
    ...trx,
    virtual_account_number: charge.virtual_account_number || null,
    provider: adapter.provider,
  };
}

export async function getTransactionById(user, transactionId) {
  const { data: trx, error } = await supabaseAdmin
    .from('transactions')
    .select('*, counseling_orders!inner ( id, order_number, user_id, order_status )')
    .eq('id', transactionId)
    .maybeSingle();

  if (error || !trx) {
    throw new AppError(404, 'Transaksi tidak ditemukan.');
  }

  if (user.role !== 'admin' && trx.counseling_orders.user_id !== user.id) {
    throw new AppError(403, 'Anda tidak memiliki akses ke transaksi ini.');
  }

  return trx;
}

/**
 * Pemrosesan webhook pembayaran terverifikasi (HMAC untuk mock, SHA-512 untuk Midtrans) & idempotent.
 */
export async function processPaymentWebhook({ rawBody, signature, payload }) {
  const useMidtrans = isMidtransWebhookPayload(payload);

  if (useMidtrans) {
    const midtransAdapter = getPaymentAdapter('midtrans');
    if (!midtransAdapter.verifyWebhookSignature(rawBody, signature, payload)) {
      throw new AppError(401, 'Signature key Midtrans tidak valid.');
    }
    payload = {
      ...midtransAdapter.normalizeWebhookPayload(payload),
      raw_midtrans_payload: payload,
    };
  } else {
    if (env.PAYMENT_PROVIDER !== 'mock') {
      throw new AppError(401, 'Format webhook tidak valid untuk provider aktif.');
    }
    const mockAdapter = getPaymentAdapter('mock');
    if (!mockAdapter.verifyWebhookSignature(rawBody, signature)) {
      throw new AppError(401, 'Signature webhook tidak valid.');
    }
  }

  const { data: trx, error: trxErr } = await supabaseAdmin
    .from('transactions')
    .select('*, counseling_orders ( *, counseling_packages (*) )')
    .eq('payment_gateway_ref', payload.payment_gateway_ref)
    .maybeSingle();

  if (trxErr || !trx) {
    throw new AppError(404, 'Referensi transaksi tidak ditemukan.');
  }

  // Idempotency: jika sudah lunas dan webhook 'paid' masuk lagi, abaikan secara aman
  if (trx.payment_status === 'paid' && payload.status === 'paid') {
    return { idempotent: true, transaction_id: trx.id, payment_status: 'paid' };
  }

  if (
    payload.gross_amount_idr !== undefined &&
    Number(payload.gross_amount_idr) !== Number(trx.gross_amount_idr)
  ) {
    throw new AppError(400, 'Nominal pembayaran pada webhook tidak sesuai dengan tagihan.');
  }

  // Abaikan status 'pending' Midtrans agar tidak menurunkan status transaksi final
  if (payload.status === 'pending') {
    return {
      idempotent: true,
      transaction_id: trx.id,
      payment_status: trx.payment_status,
      order_id: trx.order_id,
    };
  }

  const nowIso = payload.paid_at || new Date().toISOString();
  const nextTrxStatus = payload.status;

  await supabaseAdmin
    .from('transactions')
    .update({
      payment_status: nextTrxStatus,
      paid_at: nextTrxStatus === 'paid' ? nowIso : trx.paid_at,
      raw_response: {
        ...(trx.raw_response || {}),
        last_webhook: payload.raw_midtrans_payload || payload,
        received_at: new Date().toISOString(),
      },
    })
    .eq('id', trx.id);

  const order = trx.counseling_orders;
  if (nextTrxStatus === 'paid') {
    await supabaseAdmin
      .from('counseling_orders')
      .update({ order_status: 'paid' })
      .eq('id', order.id);

    const { data: sessions } = await supabaseAdmin
      .from('counseling_sessions')
      .update({ session_status: 'scheduled', lock_expires_at: null })
      .eq('order_id', order.id)
      .eq('session_status', 'locked')
      .select('id, psychologist_id, psychologist_profiles ( provider_type )');

    // Catat hak pendapatan awal praktisi (70/30, pending sampai sesi selesai)
    if (sessions && sessions.length > 0 && order.counseling_packages) {
      const netPerSession = Math.round(
        Number(order.counseling_packages.final_price_idr) / order.total_sessions
      );
      const psyShare = Math.round((netPerSession * env.REVENUE_SHARE_PERCENT) / 100);
      const platformFee = netPerSession - psyShare;

      const earningRows = sessions.map((s) => {
        const providerType = s.psychologist_profiles?.provider_type || 'psychologist';
        const estimatedPph21 =
          providerType === 'psychologist' ? Math.round(psyShare * 0.025) : 0;
        return {
          session_id: s.id,
          psychologist_id: s.psychologist_id,
          net_price_idr: netPerSession,
          share_percentage: env.REVENUE_SHARE_PERCENT,
          psychologist_share_idr: psyShare,
          platform_fee_idr: platformFee,
          estimated_pph21_idr: estimatedPph21,
          status: 'pending',
        };
      });

      await supabaseAdmin
        .from('psychologist_earnings')
        .upsert(earningRows, { onConflict: 'session_id' });
    }
  } else if (nextTrxStatus === 'failed' || nextTrxStatus === 'expired') {
    await supabaseAdmin
      .from('counseling_orders')
      .update({
        order_status: nextTrxStatus === 'expired' ? 'expired' : 'cancelled',
        used_sessions: 0,
        remaining_sessions: order.total_sessions,
      })
      .eq('id', order.id)
      .eq('order_status', 'pending_payment');

    await supabaseAdmin
      .from('counseling_sessions')
      .update({ session_status: 'cancelled' })
      .eq('order_id', order.id)
      .eq('session_status', 'locked');
  }

  return {
    idempotent: false,
    transaction_id: trx.id,
    payment_status: nextTrxStatus,
    order_id: order.id,
  };
}

/**
 * Helper khusus development untuk menyimulasikan callback webhook payment gateway dari Postman.
 * Dinonaktifkan mutlak saat NODE_ENV=production atau provider bukan mock.
 */
export async function simulateMockWebhook(user, { payment_gateway_ref, status }) {
  if (env.PAYMENT_PROVIDER !== 'mock' || env.isProduction) {
    throw new AppError(403, 'Simulasi pembayaran hanya tersedia pada mode mock non-production.');
  }

  const { data: trx } = await supabaseAdmin
    .from('transactions')
    .select('id, gross_amount_idr, counseling_orders!inner ( user_id )')
    .eq('payment_gateway_ref', payment_gateway_ref)
    .maybeSingle();

  if (!trx) {
    throw new AppError(404, 'Transaksi dengan referensi tersebut tidak ditemukan.');
  }

  if (user.role !== 'admin' && trx.counseling_orders.user_id !== user.id) {
    throw new AppError(403, 'Anda tidak memiliki akses untuk menyimulasikan transaksi ini.');
  }

  const payload = {
    payment_gateway_ref,
    status,
    gross_amount_idr: Number(trx.gross_amount_idr),
    paid_at: new Date().toISOString(),
    raw_event_id: `mock-evt-${Date.now()}`,
  };
  const rawBody = JSON.stringify(payload);
  const signature = getPaymentAdapter('mock').signMockPayload(rawBody);

  return processPaymentWebhook({ rawBody, signature, payload });
}
