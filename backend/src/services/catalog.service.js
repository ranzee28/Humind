import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../middlewares/errorHandler.js';
import {
  addDaysToIsoDate,
  getIsoDayOfWeek,
  getTodayWibIsoDate,
  isSlotWithinLeadTime,
  normalizeTimeHHMM,
} from '../utils/slotHelper.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function listSpecialties() {
  const { data, error } = await supabaseAdmin
    .from('specialties')
    .select('id, slug, tag, display_name, short_label, description')
    .order('tag', { ascending: true });

  if (error) {
    throw new AppError(500, 'Gagal memuat daftar spesialisasi.');
  }
  return data;
}

export async function listCounselingPackages() {
  const { data, error } = await supabaseAdmin
    .from('counseling_packages')
    .select('*')
    .eq('is_active', true)
    .order('original_price_idr', { ascending: true });

  if (error) {
    throw new AppError(500, 'Gagal memuat daftar paket konseling.');
  }

  return data.map((pkg) => {
    const original = Number(pkg.original_price_idr);
    const finalPrice = Number(pkg.final_price_idr);
    return {
      id: pkg.id,
      pricing_tier: pkg.pricing_tier || 'psychologist',
      provider_type: pkg.provider_type || 'psychologist',
      experience_range: pkg.experience_range || null,
      counseling_method: pkg.counseling_method,
      session_count: pkg.session_count,
      duration_minutes: pkg.duration_minutes,
      original_price_idr: original,
      discount_percentage: Number(pkg.discount_percentage),
      discount_amount_idr: original - finalPrice,
      final_price_idr: finalPrice,
      price_per_session_idr: Math.round(finalPrice / pkg.session_count),
      is_active: pkg.is_active,
    };
  });
}

function formatPublicPsychologist(row) {
  const specialtySlugs = (row.psychologist_specialties || [])
    .map((ps) => ps.specialties?.slug)
    .filter(Boolean);

  const isCounselor = row.provider_type === 'counselor';

  return {
    id: row.id,
    slug: row.slug || null,
    provider_type: row.provider_type || 'psychologist',
    experience_range: isCounselor ? null : row.experience_range || null,
    full_name_with_title: row.full_name_with_title,
    clinical_role: row.clinical_role,
    license_type: isCounselor ? null : row.license_type || null,
    sipp_number: isCounselor ? null : row.sipp_number || null,
    str_number: isCounselor ? null : row.str_number || null,
    specialization_slug: row.specialization_slug || null,
    education: row.education || null,
    education_history: Array.isArray(row.education_history) ? row.education_history : [],
    scope_summary: row.scope_summary || null,
    approach: row.approach,
    approach_slugs: Array.isArray(row.approach_slugs) ? row.approach_slugs : [],
    approach_custom: row.approach_custom || '',
    languages: row.languages,
    bio_summary: row.bio_summary,
    bio_full: row.bio_full || null,
    avatar_url: row.avatar_url,
    years_of_experience: isCounselor ? null : row.years_of_experience,
    is_active: row.is_active,
    specialty_slugs: specialtySlugs,
    methods: Array.isArray(row.supported_methods) ? row.supported_methods : [],
  };
}

const PUBLIC_PRACTITIONER_SELECT = `
  id, slug, provider_type, experience_range, full_name_with_title, clinical_role,
  license_type, sipp_number, str_number, sipp_expires_at,
  specialization_slug, education, education_history, scope_summary,
  approach, approach_slugs, approach_custom, languages, supported_methods,
  bio_summary, bio_full, avatar_url, years_of_experience, is_active, verification_status,
  psychologist_specialties ( specialties ( slug, display_name ) )
`;

export async function listPublicPsychologists({ provider_type, specialty, method, search } = {}) {
  const todayIso = getTodayWibIsoDate();
  let query = supabaseAdmin
    .from('psychologist_profiles')
    .select(PUBLIC_PRACTITIONER_SELECT)
    .eq('verification_status', 'verified')
    .eq('is_active', true)
    .order('full_name_with_title', { ascending: true });

  if (provider_type) {
    query = query.eq('provider_type', provider_type);
  }

  const { data, error } = await query;

  if (error) {
    throw new AppError(500, 'Gagal memuat direktori praktisi.');
  }

  let result = data
    .filter((row) => row.provider_type === 'counselor' || !row.sipp_expires_at || row.sipp_expires_at >= todayIso)
    .map(formatPublicPsychologist);

  if (specialty && specialty !== 'all') {
    result = result.filter((p) => p.specialty_slugs.includes(specialty));
  }
  if (method) {
    result = result.filter((p) => p.methods.includes(method));
  }
  if (search) {
    const q = search.toLowerCase();
    result = result.filter(
      (p) =>
        p.full_name_with_title.toLowerCase().includes(q) ||
        (p.approach || '').toLowerCase().includes(q) ||
        (p.bio_summary || '').toLowerCase().includes(q)
    );
  }

  return result;
}

export async function getPublicPsychologistById(id) {
  const todayIso = getTodayWibIsoDate();
  const { data, error } = await supabaseAdmin
    .from('psychologist_profiles')
    .select(PUBLIC_PRACTITIONER_SELECT)
    .eq('id', id)
    .eq('verification_status', 'verified')
    .eq('is_active', true)
    .maybeSingle();

  if (
    error ||
    !data ||
    (data.provider_type !== 'counselor' && data.sipp_expires_at && data.sipp_expires_at < todayIso)
  ) {
    throw new AppError(404, 'Praktisi tidak ditemukan atau sedang tidak menerima klien.');
  }

  return formatPublicPsychologist(data);
}

export async function getPublicPractitionerBySlugOrId(identifier) {
  const clean = String(identifier || '').trim();
  if (UUID_REGEX.test(clean)) {
    return getPublicPsychologistById(clean);
  }

  const todayIso = getTodayWibIsoDate();
  const { data, error } = await supabaseAdmin
    .from('psychologist_profiles')
    .select(PUBLIC_PRACTITIONER_SELECT)
    .eq('slug', clean.toLowerCase())
    .eq('verification_status', 'verified')
    .eq('is_active', true)
    .maybeSingle();

  if (
    error ||
    !data ||
    (data.provider_type !== 'counselor' && data.sipp_expires_at && data.sipp_expires_at < todayIso)
  ) {
    throw new AppError(404, 'Praktisi tidak ditemukan atau sedang tidak menerima klien.');
  }

  return formatPublicPsychologist(data);
}

export async function listPublicPractitionerReviews(practitionerId) {
  // Memastikan praktisi valid/aktif sebelum mengambil ulasan publik
  await getPublicPsychologistById(practitionerId);

  const { data, error } = await supabaseAdmin
    .from('public_practitioner_reviews')
    .select('id, practitioner_id, client_initial, session_method, rating, comment, created_at, updated_at')
    .eq('practitioner_id', practitionerId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError(500, 'Gagal memuat ulasan praktisi.');
  }

  return data || [];
}

/**
 * Membersihkan hold slot 15 menit yang sudah kedaluwarsa secara otomatis (lazy cleanup).
 */
export async function releaseExpiredSlotLocks() {
  const nowIso = new Date().toISOString();

  const { data: expiredSessions } = await supabaseAdmin
    .from('counseling_sessions')
    .select('id, order_id')
    .eq('session_status', 'locked')
    .lt('lock_expires_at', nowIso);

  if (!expiredSessions || expiredSessions.length === 0) return 0;

  const sessionIds = expiredSessions.map((s) => s.id);
  const orderIds = [...new Set(expiredSessions.map((s) => s.order_id))];

  await supabaseAdmin
    .from('counseling_sessions')
    .update({ session_status: 'cancelled' })
    .in('id', sessionIds);

  await supabaseAdmin
    .from('transactions')
    .update({ payment_status: 'expired' })
    .in('order_id', orderIds)
    .eq('payment_status', 'pending');

  for (const orderId of orderIds) {
    const { data: order } = await supabaseAdmin
      .from('counseling_orders')
      .select('id, total_sessions, order_status')
      .eq('id', orderId)
      .maybeSingle();
    if (order && order.order_status === 'pending_payment') {
      await supabaseAdmin
        .from('counseling_orders')
        .update({
          order_status: 'expired',
          used_sessions: 0,
          remaining_sessions: order.total_sessions,
        })
        .eq('id', orderId);
    }
  }

  return expiredSessions.length;
}

export async function getPsychologistSlots(psychologistId, { date, days = 7 } = {}) {
  await getPublicPsychologistById(psychologistId);
  await releaseExpiredSlotLocks();

  const startDate = date || getTodayWibIsoDate();
  const count = date ? 1 : days;
  const dateList = Array.from({ length: count }, (_, idx) => addDaysToIsoDate(startDate, idx));
  const endDate = dateList[dateList.length - 1];

  const [{ data: templates, error: tplErr }, { data: bookedRows, error: bookErr }] = await Promise.all([
    supabaseAdmin
      .from('psychologist_schedules')
      .select('id, day_of_week, start_time, end_time, is_active')
      .eq('psychologist_id', psychologistId)
      .eq('is_active', true)
      .order('start_time', { ascending: true }),
    supabaseAdmin
      .from('counseling_sessions')
      .select('scheduled_date, start_time, session_status')
      .eq('psychologist_id', psychologistId)
      .gte('scheduled_date', startDate)
      .lte('scheduled_date', endDate)
      .neq('session_status', 'cancelled'),
  ]);

  if (tplErr || bookErr) {
    throw new AppError(500, 'Gagal memuat ketersediaan jadwal praktisi.');
  }

  const bookedSet = new Set(
    (bookedRows || []).map((row) => `${row.scheduled_date}|${normalizeTimeHHMM(row.start_time)}`)
  );
  const now = new Date();

  const daysOutput = dateList.map((isoDate) => {
    const dayOfWeek = getIsoDayOfWeek(isoDate);
    const slots = (templates || [])
      .filter((t) => t.day_of_week === dayOfWeek)
      .map((t) => {
        const startHHMM = normalizeTimeHHMM(t.start_time);
        const endHHMM = normalizeTimeHHMM(t.end_time);
        const isBooked = bookedSet.has(`${isoDate}|${startHHMM}`);
        const isTooSoon = isSlotWithinLeadTime(isoDate, startHHMM, now);

        let status = 'available';
        if (isBooked) status = 'booked';
        else if (isTooSoon) status = 'lead_time';

        return {
          schedule_id: t.id,
          day_of_week: t.day_of_week,
          start_time: startHHMM,
          end_time: endHHMM,
          range_label: `${startHHMM.replace(':', '.')} - ${endHHMM.replace(':', '.')}`,
          status,
        };
      });

    return {
      date: isoDate,
      day_of_week: dayOfWeek,
      available_count: slots.filter((s) => s.status === 'available').length,
      slots,
    };
  });

  return {
    psychologist_id: psychologistId,
    dates: daysOutput,
  };
}
