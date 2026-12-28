import { supabaseAdmin } from '../config/supabase.js';
import { env } from '../config/env.js';
import { SUPPORT_TICKET_TOPIC_LABELS } from '../config/constants.js';
import { AppError } from '../middlewares/errorHandler.js';
import { encryptText, extractLast4Digits } from '../utils/encryption.js';
import { computeEndTime, validateBufferConstraint } from '../utils/slotHelper.js';
import { generatePayoutNumber, generateTicketNumber } from '../utils/numberGenerator.js';
import { attachCallInfo } from '../utils/callInfo.js';

function requirePsychologistId(user) {
  if (!user.psychologistId) {
    throw new AppError(403, 'Profil praktisi psikolog belum terhubung ke akun Anda.');
  }
  return user.psychologistId;
}

export async function getOwnPsychologistProfile(user) {
  const psyId = requirePsychologistId(user);
  const { data, error } = await supabaseAdmin
    .from('psychologist_profiles')
    .select('*, psychologist_specialties ( specialties ( id, slug, display_name, short_label ) )')
    .eq('id', psyId)
    .single();

  if (error || !data) {
    throw new AppError(404, 'Profil psikolog tidak ditemukan.');
  }

  return {
    ...data,
    specialty_slugs: (data.psychologist_specialties || [])
      .map((ps) => ps.specialties?.slug)
      .filter(Boolean),
  };
}

export async function updateOwnPsychologistProfile(user, payload) {
  const psyId = requirePsychologistId(user);

  // sipp_number, sipp_expires_at, full_name_with_title, verification_status DIKUNCI (khusus admin)
  const updateFields = {};
  for (const key of [
    'approach',
    'approach_slugs',
    'approach_custom',
    'experience_range',
    'specialization_slug',
    'education',
    'scope_summary',
    'languages',
    'years_of_experience',
    'bio_summary',
    'bio_full',
    'avatar_url',
    'supported_methods',
    'is_active',
  ]) {
    if (payload[key] !== undefined) {
      updateFields[key] = payload[key];
    }
  }

  if (Object.keys(updateFields).length > 0) {
    const { error } = await supabaseAdmin
      .from('psychologist_profiles')
      .update(updateFields)
      .eq('id', psyId);
    if (error) {
      throw new AppError(500, 'Gagal memperbarui profil praktisi.');
    }
  }

  if (payload.specialty_slugs) {
    const { data: specs, error: specErr } = await supabaseAdmin
      .from('specialties')
      .select('id, slug')
      .in('slug', payload.specialty_slugs);

    if (specErr || !specs || specs.length === 0) {
      throw new AppError(400, 'Slug spesialisasi tidak valid.');
    }

    await supabaseAdmin.from('psychologist_specialties').delete().eq('psychologist_id', psyId);
    await supabaseAdmin
      .from('psychologist_specialties')
      .insert(specs.map((s) => ({ psychologist_id: psyId, specialty_id: s.id })));
  }

  return getOwnPsychologistProfile(user);
}

export async function listOwnSchedules(user) {
  const psyId = requirePsychologistId(user);
  const { data, error } = await supabaseAdmin
    .from('psychologist_schedules')
    .select('*')
    .eq('psychologist_id', psyId)
    .order('day_of_week', { ascending: true })
    .order('start_time', { ascending: true });

  if (error) throw new AppError(500, 'Gagal memuat jadwal praktik.');
  return data;
}

export async function createScheduleSlot(user, { day_of_week, start_time, is_active }) {
  const psyId = requirePsychologistId(user);
  const existing = await listOwnSchedules(user);

  if (is_active) {
    const bufferError = validateBufferConstraint(existing, day_of_week, start_time);
    if (bufferError) throw new AppError(400, bufferError);
  }

  const end_time = computeEndTime(start_time);
  const { data, error } = await supabaseAdmin
    .from('psychologist_schedules')
    .insert({ psychologist_id: psyId, day_of_week, start_time, end_time, is_active })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new AppError(409, 'Slot di hari dan jam tersebut sudah ada.');
    }
    throw new AppError(500, 'Gagal menambahkan slot jadwal.');
  }
  return data;
}

export async function replaceSchedules(user, { slots }) {
  const psyId = requirePsychologistId(user);
  const built = [];

  for (const slot of slots) {
    if (slot.is_active) {
      const err = validateBufferConstraint(built, slot.day_of_week, slot.start_time);
      if (err) {
        throw new AppError(400, `Hari ${slot.day_of_week} jam ${slot.start_time}: ${err}`);
      }
    }
    built.push({
      psychologist_id: psyId,
      day_of_week: slot.day_of_week,
      start_time: slot.start_time,
      end_time: computeEndTime(slot.start_time),
      is_active: slot.is_active,
    });
  }

  await supabaseAdmin.from('psychologist_schedules').delete().eq('psychologist_id', psyId);
  if (built.length === 0) return [];

  const { data, error } = await supabaseAdmin
    .from('psychologist_schedules')
    .insert(built)
    .select('*')
    .order('day_of_week', { ascending: true })
    .order('start_time', { ascending: true });

  if (error) {
    if (error.code === '23505') {
      throw new AppError(409, 'Terdapat duplikasi slot hari dan jam yang sama.');
    }
    throw new AppError(500, 'Gagal menyimpan jadwal praktik mingguan.');
  }
  return data;
}

export async function toggleScheduleSlot(user, slotId, { is_active }) {
  const psyId = requirePsychologistId(user);
  const existing = await listOwnSchedules(user);
  const target = existing.find((s) => s.id === slotId);
  if (!target) throw new AppError(404, 'Slot jadwal tidak ditemukan.');

  if (is_active) {
    const bufferError = validateBufferConstraint(
      existing,
      target.day_of_week,
      target.start_time,
      target.id
    );
    if (bufferError) throw new AppError(400, bufferError);
  }

  const { data, error } = await supabaseAdmin
    .from('psychologist_schedules')
    .update({ is_active })
    .eq('id', slotId)
    .eq('psychologist_id', psyId)
    .select('*')
    .single();

  if (error) throw new AppError(500, 'Gagal mengubah status slot.');
  return data;
}

export async function deleteScheduleSlot(user, slotId) {
  const psyId = requirePsychologistId(user);
  const { error, count } = await supabaseAdmin
    .from('psychologist_schedules')
    .delete({ count: 'exact' })
    .eq('id', slotId)
    .eq('psychologist_id', psyId);

  if (error) throw new AppError(500, 'Gagal menghapus slot jadwal.');
  if (!count) throw new AppError(404, 'Slot jadwal tidak ditemukan.');
  return { deleted: true };
}

export async function listOwnSessions(user) {
  const psyId = requirePsychologistId(user);
  // KEAMANAN: Jangan pernah meng-select profiles.legal_full_name / email klien di sini!
  // Psikolog hanya melihat snapshot client_display_name (alias jika anonim).
  const { data, error } = await supabaseAdmin
    .from('counseling_sessions')
    .select(
      `
      id, order_id, session_number, scheduled_date, start_time, end_time,
      identity_mode, client_display_name, informed_consent_accepted_at,
      session_status, is_crisis_alert, no_show_note, webrtc_room_id, created_at,
      counseling_orders ( order_number, total_sessions, counseling_packages ( counseling_method, duration_minutes ) ),
      session_summaries ( id, key_takeaways, action_plan, coping_homework, recommended_follow_up, updated_at )
    `
    )
    .eq('psychologist_id', psyId)
    .neq('session_status', 'locked')
    .order('scheduled_date', { ascending: false })
    .order('start_time', { ascending: false });

  if (error) throw new AppError(500, 'Gagal memuat daftar sesi praktisi.');
  return (data || []).map(attachCallInfo);
}

export async function listOwnSupportTickets(user) {
  const psyId = requirePsychologistId(user);
  const { data, error } = await supabaseAdmin
    .from('psychologist_support_tickets')
    .select('*')
    .eq('psychologist_id', psyId)
    .order('created_at', { ascending: false });

  if (error) throw new AppError(500, 'Gagal memuat tiket koordinasi.');
  return (data || []).map((t) => ({
    ...t,
    topic_label: SUPPORT_TICKET_TOPIC_LABELS[t.topic] || 'Lainnya',
  }));
}

export async function createSupportTicket(user, payload) {
  const psyId = requirePsychologistId(user);
  const { data, error } = await supabaseAdmin
    .from('psychologist_support_tickets')
    .insert({
      ticket_number: generateTicketNumber(),
      psychologist_id: psyId,
      topic: payload.topic,
      subject: payload.subject,
      message: payload.message,
      reference_number: payload.reference_number || null,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) throw new AppError(500, 'Gagal mengirim tiket ke tim admin.');
  return {
    ...data,
    topic_label: SUPPORT_TICKET_TOPIC_LABELS[data.topic] || 'Lainnya',
  };
}

export async function getOwnPayoutAccount(user) {
  const psyId = requirePsychologistId(user);
  const { data } = await supabaseAdmin
    .from('psychologist_payout_accounts')
    .select('id, bank_name, account_number_last4, account_holder_name, verified, updated_at')
    .eq('psychologist_id', psyId)
    .maybeSingle();
  return data || null;
}

export async function upsertOwnPayoutAccount(user, { bank_name, account_number, account_holder_name }) {
  const psyId = requirePsychologistId(user);
  const last4 = extractLast4Digits(account_number);

  const { data, error } = await supabaseAdmin
    .from('psychologist_payout_accounts')
    .upsert(
      {
        psychologist_id: psyId,
        bank_name,
        account_number_enc: encryptText(account_number),
        account_number_last4: last4,
        account_holder_name,
        verified: false, // Wajib verifikasi ulang admin setiap perubahan rekening
      },
      { onConflict: 'psychologist_id' }
    )
    .select('id, bank_name, account_number_last4, account_holder_name, verified, updated_at')
    .single();

  if (error) throw new AppError(500, 'Gagal menyimpan rekening pencairan.');
  return data;
}

export async function getOwnEarnings(user) {
  const psyId = requirePsychologistId(user);
  const { data: ledger, error } = await supabaseAdmin
    .from('psychologist_earnings')
    .select(
      `
      id, session_id, payout_id, net_price_idr, share_percentage,
      psychologist_share_idr, platform_fee_idr, estimated_pph21_idr, status, created_at,
      counseling_sessions ( session_number, scheduled_date, start_time, client_display_name, counseling_orders ( order_number, total_sessions, counseling_packages ( counseling_method ) ) )
    `
    )
    .eq('psychologist_id', psyId)
    .order('created_at', { ascending: false });

  if (error) throw new AppError(500, 'Gagal memuat rincian pendapatan.');

  const rows = ledger || [];
  const sumBy = (statuses) =>
    rows
      .filter((r) => statuses.includes(r.status))
      .reduce((acc, r) => acc + Number(r.psychologist_share_idr), 0);

  return {
    revenue_share_percent: env.REVENUE_SHARE_PERCENT,
    min_payout_idr: env.MIN_PAYOUT_IDR,
    summary: {
      available_balance_idr: sumBy(['available']),
      pending_sessions_value_idr: sumBy(['pending', 'holding']),
      requested_payout_idr: sumBy(['requested', 'processing']),
      total_paid_out_idr: sumBy(['paid_out']),
    },
    ledger: rows,
  };
}

export async function listOwnPayouts(user) {
  const psyId = requirePsychologistId(user);
  const { data, error } = await supabaseAdmin
    .from('psychologist_payouts')
    .select('*')
    .eq('psychologist_id', psyId)
    .order('requested_at', { ascending: false });

  if (error) throw new AppError(500, 'Gagal memuat riwayat pencairan.');
  return data;
}

export async function requestOwnPayout(user, { amount_idr }) {
  const psyId = requirePsychologistId(user);

  const account = await getOwnPayoutAccount(user);
  if (!account) {
    throw new AppError(400, 'Silakan daftarkan rekening bank tujuan terlebih dahulu.');
  }
  if (!account.verified) {
    throw new AppError(400, 'Rekening bank Anda sedang menunggu verifikasi tim admin sebelum pencairan.');
  }

  const { data: availableRows, error } = await supabaseAdmin
    .from('psychologist_earnings')
    .select('id, session_id, psychologist_share_idr')
    .eq('psychologist_id', psyId)
    .eq('status', 'available')
    .is('payout_id', null)
    .order('created_at', { ascending: true });

  if (error) throw new AppError(500, 'Gagal memeriksa saldo siap cair.');

  const totalAvailable = (availableRows || []).reduce(
    (sum, r) => sum + Number(r.psychologist_share_idr),
    0
  );

  if (totalAvailable < env.MIN_PAYOUT_IDR) {
    throw new AppError(
      400,
      `Saldo siap cair minimal Rp${env.MIN_PAYOUT_IDR.toLocaleString('id-ID')} untuk mengajukan pencairan.`
    );
  }

  const targetAmount = amount_idr || totalAvailable;
  if (targetAmount < env.MIN_PAYOUT_IDR) {
    throw new AppError(
      400,
      `Nominal pencairan minimal Rp${env.MIN_PAYOUT_IDR.toLocaleString('id-ID')}.`
    );
  }
  if (targetAmount > totalAvailable) {
    throw new AppError(400, 'Nominal melebihi saldo siap cair Anda saat ini.');
  }

  // Ambil baris earning yang menutupi nominal pengajuan
  let covered = 0;
  const chosenIds = [];
  for (const row of availableRows) {
    if (covered >= targetAmount) break;
    chosenIds.push(row.id);
    covered += Number(row.psychologist_share_idr);
  }

  const { data: payout, error: payErr } = await supabaseAdmin
    .from('psychologist_payouts')
    .insert({
      payout_number: generatePayoutNumber(),
      psychologist_id: psyId,
      amount_idr: covered,
      bank_name: account.bank_name,
      account_holder_name: account.account_holder_name,
      account_number_last4: account.account_number_last4,
      status: 'requested',
      admin_note: 'Menunggu verifikasi & transfer manual oleh tim finance Humind (maks. 1–2 hari kerja).',
    })
    .select('*')
    .single();

  if (payErr) throw new AppError(500, 'Gagal mengajukan pencairan dana.');

  await supabaseAdmin
    .from('psychologist_earnings')
    .update({ status: 'requested', payout_id: payout.id })
    .in('id', chosenIds);

  return payout;
}
