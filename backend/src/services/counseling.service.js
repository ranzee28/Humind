import { AccessToken } from 'livekit-server-sdk';
import { supabaseAdmin } from '../config/supabase.js';
import { env } from '../config/env.js';
import { CRISIS_CARD_MESSAGE } from '../config/constants.js';
import { AppError } from '../middlewares/errorHandler.js';
import { decryptText, encryptText } from '../utils/encryption.js';
import { emitToSession } from '../socket/index.js';

async function loadSessionWithOwner(sessionId) {
  const { data: session, error } = await supabaseAdmin
    .from('counseling_sessions')
    .select('*, counseling_orders!inner ( id, order_number, user_id, total_sessions )')
    .eq('id', sessionId)
    .maybeSingle();

  if (error || !session) {
    throw new AppError(404, 'Sesi konseling tidak ditemukan.');
  }
  return session;
}

async function assertSessionParticipant(user, sessionId) {
  const session = await loadSessionWithOwner(sessionId);
  const isClientOwner = user.role === 'client' && session.counseling_orders.user_id === user.id;
  const isPsychologistOwner =
    user.role === 'psychologist' && user.psychologistId === session.psychologist_id;

  if (!isClientOwner && !isPsychologistOwner) {
    throw new AppError(403, 'Anda bukan peserta pada sesi konseling ini.');
  }
  return { session, isClientOwner, isPsychologistOwner };
}

async function assertPsychologistOwner(user, sessionId) {
  const session = await loadSessionWithOwner(sessionId);
  if (user.role !== 'psychologist' || user.psychologistId !== session.psychologist_id) {
    throw new AppError(403, 'Hanya psikolog penanggung jawab sesi ini yang dapat melakukan aksi tersebut.');
  }
  return session;
}

export async function listMessages(user, sessionId) {
  await assertSessionParticipant(user, sessionId);

  const { data, error } = await supabaseAdmin
    .from('chat_messages')
    .select('id, session_id, sender_id, sender_role, message_body_enc, is_crisis_alert, sent_at')
    .eq('session_id', sessionId)
    .order('sent_at', { ascending: true });

  if (error) {
    throw new AppError(500, 'Gagal memuat riwayat pesan.');
  }

  return (data || []).map((msg) => ({
    id: msg.id,
    session_id: msg.session_id,
    sender_id: msg.sender_id,
    sender_role: msg.sender_role,
    body: decryptText(msg.message_body_enc),
    is_crisis_alert: msg.is_crisis_alert,
    sent_at: msg.sent_at,
  }));
}

export async function sendMessage(user, sessionId, { body }) {
  const { session, isPsychologistOwner } = await assertSessionParticipant(user, sessionId);
  if (!['scheduled', 'ongoing'].includes(session.session_status)) {
    throw new AppError(400, 'Pesan hanya dapat dikirim pada sesi yang terjadwal atau sedang berlangsung.');
  }

  const encrypted = encryptText(body);
  const senderRole = isPsychologistOwner ? 'psychologist' : 'client';

  const { data, error } = await supabaseAdmin
    .from('chat_messages')
    .insert({
      session_id: sessionId,
      sender_id: user.id,
      sender_role: senderRole,
      message_body_enc: encrypted,
      is_crisis_alert: false,
    })
    .select('id, session_id, sender_id, sender_role, is_crisis_alert, sent_at')
    .single();

  if (error) {
    throw new AppError(500, 'Gagal mengirim pesan.');
  }

  const messagePayload = { ...data, body };
  emitToSession(sessionId, 'message:new', messagePayload);
  return messagePayload;
}

export async function triggerCrisisAlert(user, sessionId) {
  await assertPsychologistOwner(user, sessionId);

  await supabaseAdmin
    .from('counseling_sessions')
    .update({ is_crisis_alert: true })
    .eq('id', sessionId);

  const { data: msg, error } = await supabaseAdmin
    .from('chat_messages')
    .insert({
      session_id: sessionId,
      sender_id: user.id,
      sender_role: 'crisis_card',
      message_body_enc: encryptText(CRISIS_CARD_MESSAGE),
      is_crisis_alert: true,
    })
    .select('id, session_id, sender_role, is_crisis_alert, sent_at')
    .single();

  if (error) {
    throw new AppError(500, 'Gagal mengirim kartu rujukan krisis.');
  }

  const crisisPayload = { ...msg, body: CRISIS_CARD_MESSAGE };
  emitToSession(sessionId, 'crisis:alert', crisisPayload);
  emitToSession(sessionId, 'message:new', crisisPayload);
  return crisisPayload;
}

export async function getSessionSummary(user, sessionId) {
  const session = await loadSessionWithOwner(sessionId);
  const isAllowed =
    user.role === 'admin' ||
    (user.role === 'client' && session.counseling_orders.user_id === user.id) ||
    (user.role === 'psychologist' && user.psychologistId === session.psychologist_id);

  if (!isAllowed) {
    throw new AppError(403, 'Anda tidak memiliki akses ke rangkuman sesi ini.');
  }

  const { data } = await supabaseAdmin
    .from('session_summaries')
    .select('*')
    .eq('session_id', sessionId)
    .maybeSingle();

  return data || null;
}

export async function saveSessionSummary(user, sessionId, payload) {
  const session = await assertPsychologistOwner(user, sessionId);

  const { data, error } = await supabaseAdmin
    .from('session_summaries')
    .upsert(
      {
        session_id: session.id,
        psychologist_id: user.psychologistId,
        key_takeaways: payload.key_takeaways,
        action_plan: payload.action_plan,
        coping_homework: payload.coping_homework || null,
        recommended_follow_up: payload.recommended_follow_up,
      },
      { onConflict: 'session_id' }
    )
    .select('*')
    .single();

  if (error) {
    throw new AppError(500, 'Gagal menyimpan rangkuman pasca-sesi.');
  }
  return data;
}

// Catatan klinis privat: MUTLAK hanya psikolog penanggung jawab sesi
export async function getPrivateClinicalNote(user, sessionId) {
  await assertPsychologistOwner(user, sessionId);

  const { data } = await supabaseAdmin
    .from('private_clinical_notes')
    .select('*')
    .eq('session_id', sessionId)
    .eq('psychologist_id', user.psychologistId)
    .maybeSingle();

  if (!data) {
    return null;
  }

  return {
    id: data.id,
    session_id: data.session_id,
    risk_level: data.risk_level,
    observation: decryptText(data.observation_enc),
    clinical_hypothesis: decryptText(data.clinical_hypothesis_enc),
    next_session_focus: decryptText(data.next_session_focus_enc),
    updated_at: data.updated_at,
  };
}

export async function savePrivateClinicalNote(user, sessionId, payload) {
  const session = await assertPsychologistOwner(user, sessionId);

  const { data, error } = await supabaseAdmin
    .from('private_clinical_notes')
    .upsert(
      {
        session_id: session.id,
        psychologist_id: user.psychologistId,
        risk_level: payload.risk_level,
        observation_enc: encryptText(payload.observation || ''),
        clinical_hypothesis_enc: encryptText(payload.clinical_hypothesis || ''),
        next_session_focus_enc: encryptText(payload.next_session_focus || ''),
      },
      { onConflict: 'session_id' }
    )
    .select('id, session_id, risk_level, updated_at')
    .single();

  if (error) {
    throw new AppError(500, 'Gagal menyimpan catatan klinis privat.');
  }

  return {
    ...data,
    observation: payload.observation || '',
    clinical_hypothesis: payload.clinical_hypothesis || '',
    next_session_focus: payload.next_session_focus || '',
  };
}

export async function updateSessionStatus(user, sessionId, payload) {
  const status = payload.status || payload.session_status;
  const session = await assertPsychologistOwner(user, sessionId);

  if (status === 'ongoing' && session.session_status !== 'scheduled') {
    throw new AppError(400, 'Hanya sesi berstatus scheduled yang dapat dimulai.');
  }
  if (status === 'completed' && !['scheduled', 'ongoing'].includes(session.session_status)) {
    throw new AppError(400, 'Sesi tidak dapat ditandai selesai dari status saat ini.');
  }

  const { data, error } = await supabaseAdmin
    .from('counseling_sessions')
    .update({ session_status: status })
    .eq('id', sessionId)
    .select('*')
    .single();

  if (error) {
    throw new AppError(500, 'Gagal memperbarui status sesi.');
  }

  // Saat sesi selesai, hak bagi hasil berpindah dari 'pending' -> 'available' (siap cair)
  if (status === 'completed') {
    await supabaseAdmin
      .from('psychologist_earnings')
      .update({ status: 'available' })
      .eq('session_id', sessionId)
      .eq('status', 'pending');

    // Jika semua sesi paket sudah terpakai & selesai, tandai order 'completed'
    const order = session.counseling_orders;
    const { count: unfinished } = await supabaseAdmin
      .from('counseling_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('order_id', order.id)
      .in('session_status', ['locked', 'scheduled', 'ongoing']);

    if ((unfinished || 0) === 0) {
      const { data: ordRow } = await supabaseAdmin
        .from('counseling_orders')
        .select('remaining_sessions')
        .eq('id', order.id)
        .single();
      if (ordRow && ordRow.remaining_sessions === 0) {
        await supabaseAdmin
          .from('counseling_orders')
          .update({ order_status: 'completed' })
          .eq('id', order.id);
      }
    }
  }

  emitToSession(sessionId, 'session:status', {
    session_id: sessionId,
    session_status: status,
  });

  return data;
}

export async function markSessionNoShow(user, sessionId, payload) {
  const note = payload.note ?? payload.no_show_note ?? '';
  const session = await assertPsychologistOwner(user, sessionId);
  if (!['scheduled', 'ongoing'].includes(session.session_status)) {
    throw new AppError(400, 'Sesi ini tidak dapat ditandai no-show dari status saat ini.');
  }

  const { data, error } = await supabaseAdmin
    .from('counseling_sessions')
    .update({ session_status: 'no_show', no_show_note: note || null })
    .eq('id', sessionId)
    .select('*')
    .single();

  if (error) {
    throw new AppError(500, 'Gagal menandai sesi no-show.');
  }

  const sysMsg = note
    ? `Sesi ditandai No-Show oleh psikolog: ${note}`
    : 'Sesi ditandai No-Show karena klien tidak hadir melewati batas tunggu.';

  const sysMsgRow = await supabaseAdmin
    .from('chat_messages')
    .insert({
      session_id: sessionId,
      sender_id: user.id,
      sender_role: 'system',
      message_body_enc: encryptText(sysMsg),
      is_crisis_alert: false,
    })
    .select('id, session_id, sender_id, sender_role, is_crisis_alert, sent_at')
    .single();

  if (sysMsgRow.data) {
    emitToSession(sessionId, 'message:new', { ...sysMsgRow.data, body: sysMsg });
  }
  emitToSession(sessionId, 'session:status', {
    session_id: sessionId,
    session_status: 'no_show',
    no_show_note: note || null,
  });

  await supabaseAdmin.from('psychologist_earnings').delete().eq('session_id', sessionId).eq('status', 'pending');

  return data;
}

/**
 * Membuat AccessToken LiveKit resmi untuk peserta sesi 'call' / 'video'.
 * Identitas klien memakai client_display_name (alias bila Mode Anonim aktif).
 */
export async function generateCallToken(user, sessionId) {
  if (!env.LIVEKIT_URL || !env.LIVEKIT_API_KEY || !env.LIVEKIT_API_SECRET) {
    throw new AppError(
      503,
      'Konfigurasi LiveKit belum lengkap. Isi LIVEKIT_URL, LIVEKIT_API_KEY, dan LIVEKIT_API_SECRET di backend/.env.'
    );
  }

  const { data: session, error } = await supabaseAdmin
    .from('counseling_sessions')
    .select(
      `
      id, order_id, psychologist_id, session_status, webrtc_room_id, client_display_name,
      counseling_orders!inner ( id, user_id, counseling_packages ( counseling_method ) ),
      psychologist_profiles ( id, full_name_with_title )
    `
    )
    .eq('id', sessionId)
    .maybeSingle();

  if (error || !session) {
    throw new AppError(404, 'Sesi konseling tidak ditemukan.');
  }

  const isClientOwner = user.role === 'client' && session.counseling_orders.user_id === user.id;
  const isPsychologistOwner =
    user.role === 'psychologist' && user.psychologistId === session.psychologist_id;

  if (!isClientOwner && !isPsychologistOwner) {
    throw new AppError(403, 'Anda bukan peserta pada sesi konseling ini.');
  }

  if (!['scheduled', 'ongoing'].includes(session.session_status)) {
    throw new AppError(400, 'Token panggilan hanya tersedia untuk sesi berstatus scheduled atau ongoing.');
  }

  const method = session.counseling_orders?.counseling_packages?.counseling_method;
  if (method !== 'call' && method !== 'video') {
    throw new AppError(400, 'Token LiveKit hanya berlaku untuk sesi metode call atau video.');
  }

  if (!session.webrtc_room_id) {
    throw new AppError(400, 'Room ID sesi belum tersedia.');
  }

  const participantName = isPsychologistOwner
    ? session.psychologist_profiles?.full_name_with_title || 'Praktisi Humind'
    : session.client_display_name || 'Klien Humind';

  const token = new AccessToken(env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET, {
    identity: user.id,
    name: participantName,
    ttl: '60m',
  });

  token.addGrant({
    roomJoin: true,
    room: session.webrtc_room_id,
    canPublish: true,
    canSubscribe: true,
  });

  const jwt = await token.toJwt();

  return {
    provider: 'livekit',
    server_url: env.LIVEKIT_URL,
    room_id: session.webrtc_room_id,
    audio_only: method === 'call',
    participant_name: participantName,
    expires_in_minutes: 60,
    token: jwt,
  };
}
