import { supabaseAdmin } from '../config/supabase.js';
import { env } from '../config/env.js';
import { CLIENT_CANCEL_MIN_HOURS } from '../config/constants.js';
import { AppError } from '../middlewares/errorHandler.js';
import {
  computeEndTime,
  getIsoDayOfWeek,
  isSlotWithinLeadTime,
  normalizeTimeHHMM,
  wibDateTimeToDate,
} from '../utils/slotHelper.js';
import { generateOrderNumber, generateWebrtcRoomId } from '../utils/numberGenerator.js';
import { attachCallInfo } from '../utils/callInfo.js';
import { getPublicPsychologistById, releaseExpiredSlotLocks } from './catalog.service.js';

async function validatePsychologistSlotOpen(psychologistId, scheduledDate, startTime) {
  const dayOfWeek = getIsoDayOfWeek(scheduledDate);
  const startHHMM = normalizeTimeHHMM(startTime);

  const { data: scheduleRow } = await supabaseAdmin
    .from('psychologist_schedules')
    .select('id, start_time, end_time, is_active')
    .eq('psychologist_id', psychologistId)
    .eq('day_of_week', dayOfWeek)
    .eq('start_time', `${startHHMM}:00`)
    .eq('is_active', true)
    .maybeSingle();

  if (!scheduleRow) {
    throw new AppError(400, 'Slot jam yang dipilih tidak tersedia pada jadwal praktik psikolog.');
  }

  if (isSlotWithinLeadTime(scheduledDate, startHHMM)) {
    throw new AppError(
      400,
      `Pemesanan sesi minimal ${env.MIN_LEAD_TIME_HOURS} jam sebelum jadwal dimulai.`
    );
  }

  return {
    startHHMM,
    endHHMM: computeEndTime(startHHMM),
  };
}

export async function createOrder(user, payload) {
  await releaseExpiredSlotLocks();

  const { data: pkg, error: pkgErr } = await supabaseAdmin
    .from('counseling_packages')
    .select('*')
    .eq('id', payload.package_id)
    .eq('is_active', true)
    .maybeSingle();

  if (pkgErr || !pkg) {
    throw new AppError(404, 'Paket konseling tidak ditemukan atau sedang nonaktif.');
  }

  const psychologist = await getPublicPsychologistById(payload.psychologist_id);
  if (!psychologist.methods.includes(pkg.counseling_method)) {
    throw new AppError(
      400,
      `Psikolog ini belum membuka metode konseling ${pkg.counseling_method}.`
    );
  }

  const { startHHMM, endHHMM } = await validatePsychologistSlotOpen(
    payload.psychologist_id,
    payload.scheduled_date,
    payload.start_time
  );

  const displayName =
    payload.identity_mode === 'anonymous'
      ? (payload.alias_name || user.alias_name || 'Kawan Biru').trim()
      : user.legal_full_name;

  const orderNumber = generateOrderNumber();
  const lockExpiresAt = new Date(Date.now() + env.SLOT_HOLD_MINUTES * 60 * 1000).toISOString();

  const { data: order, error: orderErr } = await supabaseAdmin
    .from('counseling_orders')
    .insert({
      order_number: orderNumber,
      user_id: user.id,
      package_id: pkg.id,
      total_sessions: pkg.session_count,
      used_sessions: 1,
      remaining_sessions: pkg.session_count - 1,
      order_status: 'pending_payment',
    })
    .select('*')
    .single();

  if (orderErr || !order) {
    throw new AppError(500, 'Gagal membuat pesanan konseling.');
  }

  const { data: session, error: sessionErr } = await supabaseAdmin
    .from('counseling_sessions')
    .insert({
      order_id: order.id,
      psychologist_id: psychologist.id,
      session_number: 1,
      scheduled_date: payload.scheduled_date,
      start_time: startHHMM,
      end_time: endHHMM,
      identity_mode: payload.identity_mode,
      client_display_name: displayName,
      informed_consent_accepted_at: new Date().toISOString(),
      session_status: 'locked',
      lock_expires_at: lockExpiresAt,
      webrtc_room_id: generateWebrtcRoomId(),
    })
    .select('*')
    .single();

  if (sessionErr) {
    // Rollback order agar tidak meninggalkan order yatim saat slot bentrok
    await supabaseAdmin.from('counseling_orders').delete().eq('id', order.id);

    if (sessionErr.code === '23505') {
      throw new AppError(409, 'Maaf, slot jadwal tersebut baru saja dipilih pengguna lain. Silakan pilih slot lain.');
    }
    throw new AppError(500, 'Gagal mengunci slot sesi konseling.');
  }

  return {
    order: {
      ...order,
      package: {
        id: pkg.id,
        counseling_method: pkg.counseling_method,
        session_count: pkg.session_count,
        duration_minutes: pkg.duration_minutes,
        original_price_idr: Number(pkg.original_price_idr),
        discount_percentage: Number(pkg.discount_percentage),
        final_price_idr: Number(pkg.final_price_idr),
      },
    },
    session,
    lock_expires_at: lockExpiresAt,
  };
}

export async function scheduleNextSession(user, payload) {
  await releaseExpiredSlotLocks();

  const { data: order, error: orderErr } = await supabaseAdmin
    .from('counseling_orders')
    .select('*, counseling_packages (*)')
    .eq('id', payload.order_id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (orderErr || !order) {
    throw new AppError(404, 'Order tidak ditemukan.');
  }

  if (order.order_status !== 'paid') {
    throw new AppError(400, 'Kuota hanya bisa dijadwalkan untuk order yang sudah lunas.');
  }

  if (order.remaining_sessions <= 0) {
    throw new AppError(400, 'Seluruh kuota sesi pada order ini sudah terjadwal.');
  }

  const psychologist = await getPublicPsychologistById(payload.psychologist_id);
  const pkg = order.counseling_packages;
  if (!psychologist.methods.includes(pkg.counseling_method)) {
    throw new AppError(400, `Psikolog ini belum membuka metode ${pkg.counseling_method}.`);
  }

  const { startHHMM, endHHMM } = await validatePsychologistSlotOpen(
    payload.psychologist_id,
    payload.scheduled_date,
    payload.start_time
  );

  const displayName =
    payload.identity_mode === 'anonymous'
      ? (payload.alias_name || user.alias_name || 'Kawan Biru').trim()
      : user.legal_full_name;

  const nextNumber = order.used_sessions + 1;

  const { data: session, error: sessionErr } = await supabaseAdmin
    .from('counseling_sessions')
    .insert({
      order_id: order.id,
      psychologist_id: psychologist.id,
      session_number: nextNumber,
      scheduled_date: payload.scheduled_date,
      start_time: startHHMM,
      end_time: endHHMM,
      identity_mode: payload.identity_mode,
      client_display_name: displayName,
      informed_consent_accepted_at: new Date().toISOString(),
      session_status: 'scheduled',
      webrtc_room_id: generateWebrtcRoomId(),
    })
    .select('*')
    .single();

  if (sessionErr) {
    if (sessionErr.code === '23505') {
      throw new AppError(409, 'Slot jadwal tersebut sudah terisi. Silakan pilih slot lain.');
    }
    throw new AppError(500, 'Gagal menjadwalkan sesi lanjutan.');
  }

  await supabaseAdmin
    .from('counseling_orders')
    .update({
      used_sessions: nextNumber,
      remaining_sessions: order.total_sessions - nextNumber,
    })
    .eq('id', order.id);

  // Catat estimasi earning (pending) untuk sesi lanjutan (70/30 + estimasi PPh 21 2,5% untuk psikolog)
  const netPerSession = Math.round(Number(pkg.final_price_idr) / order.total_sessions);
  const psyShare = Math.round((netPerSession * env.REVENUE_SHARE_PERCENT) / 100);
  const estimatedPph21 =
    psychologist.provider_type === 'psychologist' ? Math.round(psyShare * 0.025) : 0;
  await supabaseAdmin.from('psychologist_earnings').upsert(
    {
      session_id: session.id,
      psychologist_id: psychologist.id,
      net_price_idr: netPerSession,
      share_percentage: env.REVENUE_SHARE_PERCENT,
      psychologist_share_idr: psyShare,
      platform_fee_idr: netPerSession - psyShare,
      estimated_pph21_idr: estimatedPph21,
      status: 'pending',
    },
    { onConflict: 'session_id' }
  );

  return attachCallInfo({
    ...session,
    counseling_method: pkg.counseling_method,
  });
}

export async function listMyOrders(userId) {
  await releaseExpiredSlotLocks();

  const { data, error } = await supabaseAdmin
    .from('counseling_orders')
    .select(
      `
      id, order_number, user_id, package_id, total_sessions, used_sessions,
      remaining_sessions, order_status, created_at, updated_at,
      counseling_packages ( counseling_method, session_count, duration_minutes, original_price_idr, discount_percentage, final_price_idr ),
      transactions ( id, payment_gateway_ref, payment_method, original_price_idr, discount_percentage, gross_amount_idr, payment_status, payment_url, qr_payload, expires_at, paid_at ),
      counseling_sessions ( id, session_number, scheduled_date, start_time, end_time, identity_mode, client_display_name, session_status, psychologist_profiles ( id, full_name_with_title, sipp_number ) )
    `
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError(500, 'Gagal memuat riwayat order.');
  }
  return data;
}

export async function listMySessions(userId) {
  await releaseExpiredSlotLocks();

  const { data, error } = await supabaseAdmin
    .from('counseling_sessions')
    .select(
      `
      id, order_id, session_number, scheduled_date, start_time, end_time,
      identity_mode, client_display_name, session_status, is_crisis_alert,
      lock_expires_at, webrtc_room_id, created_at,
      counseling_orders!inner ( id, order_number, user_id, total_sessions, counseling_packages ( counseling_method, duration_minutes ) ),
      psychologist_profiles ( id, full_name_with_title, sipp_number, clinical_role, avatar_url ),
      session_summaries ( id, key_takeaways, action_plan, coping_homework, recommended_follow_up, updated_at )
    `
    )
    .eq('counseling_orders.user_id', userId)
    .order('scheduled_date', { ascending: false })
    .order('start_time', { ascending: false });

  if (error) {
    throw new AppError(500, 'Gagal memuat daftar sesi konseling.');
  }
  return (data || []).map(attachCallInfo);
}

export async function cancelSessionByClient(userId, sessionId) {
  const { data: session, error } = await supabaseAdmin
    .from('counseling_sessions')
    .select('*, counseling_orders!inner ( id, user_id, total_sessions, used_sessions, remaining_sessions, order_status )')
    .eq('id', sessionId)
    .eq('counseling_orders.user_id', userId)
    .maybeSingle();

  if (error || !session) {
    throw new AppError(404, 'Sesi tidak ditemukan.');
  }

  if (!['locked', 'scheduled'].includes(session.session_status)) {
    throw new AppError(400, 'Hanya sesi yang belum dimulai yang dapat dibatalkan.');
  }

  if (session.session_status === 'scheduled') {
    const startDt = wibDateTimeToDate(session.scheduled_date, session.start_time);
    const hoursDiff = (startDt.getTime() - Date.now()) / (1000 * 60 * 60);
    if (hoursDiff < CLIENT_CANCEL_MIN_HOURS) {
      throw new AppError(
        400,
        `Pembatalan sesi oleh klien maksimal ${CLIENT_CANCEL_MIN_HOURS} jam sebelum jadwal dimulai.`
      );
    }
  }

  await supabaseAdmin
    .from('counseling_sessions')
    .update({ session_status: 'cancelled' })
    .eq('id', sessionId);

  await supabaseAdmin.from('psychologist_earnings').delete().eq('session_id', sessionId).eq('status', 'pending');

  const ord = session.counseling_orders;
  if (ord.order_status === 'paid' && ord.used_sessions > 0) {
    await supabaseAdmin
      .from('counseling_orders')
      .update({
        used_sessions: ord.used_sessions - 1,
        remaining_sessions: ord.remaining_sessions + 1,
      })
      .eq('id', ord.id);
  } else if (ord.order_status === 'pending_payment') {
    await supabaseAdmin
      .from('counseling_orders')
      .update({ order_status: 'cancelled', used_sessions: 0, remaining_sessions: ord.total_sessions })
      .eq('id', ord.id);
    await supabaseAdmin
      .from('transactions')
      .update({ payment_status: 'expired' })
      .eq('order_id', ord.id)
      .eq('payment_status', 'pending');
  }

  return { cancelled: true, session_id: sessionId };
}
