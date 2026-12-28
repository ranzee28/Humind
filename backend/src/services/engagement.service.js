import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../middlewares/errorHandler.js';
import { computeDass21Scores, extractClientInitial } from '../utils/dass21.js';

async function loadSessionForEngagement(sessionId) {
  const { data, error } = await supabaseAdmin
    .from('counseling_sessions')
    .select(
      `
      id, order_id, psychologist_id, session_status, client_display_name,
      counseling_orders!inner ( id, user_id, counseling_packages ( counseling_method ) ),
      psychologist_profiles ( id, provider_type )
    `
    )
    .eq('id', sessionId)
    .maybeSingle();

  if (error || !data) {
    throw new AppError(404, 'Sesi konseling tidak ditemukan.');
  }
  return data;
}

/**
 * Klien mengirim jawaban DASS-21 pra-sesi (khusus sesi Psikolog).
 * KEAMANAN MUTLAK: response TIDAK BOLEH mengembalikan angka skor atau kategori keparahan.
 */
export async function submitDass21(user, sessionId, { answers }) {
  const session = await loadSessionForEngagement(sessionId);

  if (session.counseling_orders.user_id !== user.id) {
    throw new AppError(403, 'Anda tidak memiliki akses ke sesi ini.');
  }

  if (session.psychologist_profiles?.provider_type !== 'psychologist') {
    throw new AppError(400, 'Inventori DASS-21 hanya berlaku untuk sesi bersama Psikolog.');
  }

  const scores = computeDass21Scores(answers);

  const { data, error } = await supabaseAdmin
    .from('dass21_submissions')
    .upsert(
      {
        session_id: session.id,
        user_id: user.id,
        answers,
        ...scores,
        submitted_at: new Date().toISOString(),
      },
      { onConflict: 'session_id' }
    )
    .select('submitted_at')
    .single();

  if (error) {
    throw new AppError(500, 'Gagal menyimpan jawaban DASS-21.');
  }

  return {
    submitted: true,
    submitted_at: data.submitted_at,
  };
}

/**
 * Cek status pengisian DASS-21 untuk klien (TANPA skor maupun kategori keparahan).
 */
export async function getDass21Status(user, sessionId) {
  const session = await loadSessionForEngagement(sessionId);

  const isClientOwner = session.counseling_orders.user_id === user.id;
  const isPsychologistOwner =
    user.role === 'psychologist' && user.psychologistId === session.psychologist_id;

  if (!isClientOwner && !isPsychologistOwner) {
    throw new AppError(403, 'Anda tidak memiliki akses ke status DASS-21 sesi ini.');
  }

  const { data } = await supabaseAdmin
    .from('dass21_submissions')
    .select('submitted_at')
    .eq('session_id', session.id)
    .maybeSingle();

  return {
    submitted: Boolean(data),
    submitted_at: data?.submitted_at || null,
  };
}

/**
 * Ambil hasil lengkap DASS-21 (skor x 2, kategori keparahan, jawaban).
 * MUTLAK hanya boleh diakses oleh Psikolog pemilik sesi terkait.
 */
export async function getDass21ResultForPsychologist(user, sessionId) {
  const session = await loadSessionForEngagement(sessionId);

  if (user.role !== 'psychologist' || user.psychologistId !== session.psychologist_id) {
    throw new AppError(403, 'Hanya Psikolog penanggung jawab sesi ini yang dapat membaca hasil DASS-21.');
  }

  const { data } = await supabaseAdmin
    .from('dass21_submissions')
    .select(
      `
      id, session_id, answers,
      depression_raw, anxiety_raw, stress_raw,
      depression_score, anxiety_score, stress_score,
      depression_severity, anxiety_severity, stress_severity,
      submitted_at
    `
    )
    .eq('session_id', session.id)
    .maybeSingle();

  return data || null;
}

/**
 * Klien menulis atau mengedit ulasan pasca-sesi (inisial saja yang ditampilkan ke publik).
 */
export async function upsertSessionReview(user, sessionId, { rating, comment }) {
  const session = await loadSessionForEngagement(sessionId);

  if (session.counseling_orders.user_id !== user.id) {
    throw new AppError(403, 'Anda tidak memiliki akses untuk mengulas sesi ini.');
  }

  if (session.session_status !== 'completed') {
    throw new AppError(400, 'Ulasan hanya dapat ditulis setelah sesi selesai (completed).');
  }

  const method = session.counseling_orders.counseling_packages?.counseling_method || 'chat';
  const clientInitial = extractClientInitial(session.client_display_name);

  const { data, error } = await supabaseAdmin
    .from('practitioner_reviews')
    .upsert(
      {
        session_id: session.id,
        practitioner_id: session.psychologist_id,
        user_id: user.id,
        client_initial: clientInitial,
        session_method: method,
        rating,
        comment,
        is_visible: true,
      },
      { onConflict: 'session_id' }
    )
    .select('id, session_id, practitioner_id, client_initial, session_method, rating, comment, is_visible, created_at, updated_at')
    .single();

  if (error) {
    throw new AppError(500, 'Gagal menyimpan ulasan sesi.');
  }

  return data;
}
