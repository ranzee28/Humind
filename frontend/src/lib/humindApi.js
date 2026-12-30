/**
 * Kumpulan pemanggilan endpoint & normalizer data antara Frontend Humind dan REST API Backend (/api/v1).
 */
import { api } from './apiClient';
import {
  formatApproachesLabel,
  PRACTICE_SPECIALIZATIONS,
  getExperienceTier,
} from '../data/specialties';

const SPECIALIZATION_LABEL_MAP = Object.fromEntries(
  PRACTICE_SPECIALIZATIONS.map((s) => [s.slug, s.label])
);

function buildInitials(name = '') {
  const clean = String(name || '')
    .replace(/,.*$/, '')
    .trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function mapBackendUser(raw) {
  if (!raw) return null;
  const psyProfile = raw.psychologist_profile || null;
  const rawEmergency = raw.emergency_contact || {};
  const role = raw.role || 'client';
  const providerType =
    psyProfile?.provider_type || raw.provider_type || (role === 'psychologist' ? 'psychologist' : null);

  return {
    id: raw.id,
    email: raw.email,
    role,
    pathway: raw.pathway || 'mandiri',
    fullName: raw.legal_full_name || raw.full_name || raw.email || '',
    legalFullName: raw.legal_full_name || raw.full_name || '',
    isAnonymous: Boolean(raw.is_anonymous),
    alias: raw.alias_name || 'Kawan Biru',
    phoneNumber: raw.phone_number || '',
    emergencyContact: {
      name: rawEmergency.name || raw.emergency_contact_name || '',
      relation: rawEmergency.relation || raw.emergency_contact_relation || '',
      phone: rawEmergency.phone || raw.emergency_contact_phone || '',
    },
    isSuspended: Boolean(raw.is_suspended),
    psychologistId: raw.psychologist_id || psyProfile?.id || null,
    providerType,
    sippNumber: psyProfile?.sipp_number || '',
    avatarUrl: psyProfile?.avatar_url || raw.avatar_url || '',
    psychologistProfile: psyProfile,
    createdAt: raw.created_at || null,
    updatedAt: raw.updated_at || null,
  };
}

export function mapBackendPractitioner(row) {
  if (!row) return null;
  const isCounselor = row.provider_type === 'counselor';
  const approachSlugs = Array.isArray(row.approach_slugs) ? row.approach_slugs : [];
  const approachCustom = row.approach_custom || '';
  const formattedApproach = formatApproachesLabel(
    approachSlugs,
    approachCustom,
    row.approach || ''
  );

  const licenseParts = [];
  if (!isCounselor && row.sipp_number) {
    const prefix = row.license_type || 'SIPP';
    const hasPrefix = /^(SIPPK|SILP|SIPP)/i.test(row.sipp_number);
    licenseParts.push(hasPrefix ? row.sipp_number : `${prefix}: ${row.sipp_number}`);
  }
  if (!isCounselor && row.str_number) {
    const hasPrefix = /^STR/i.test(row.str_number);
    licenseParts.push(hasPrefix ? row.str_number : `STR: ${row.str_number}`);
  }

  const fullName = row.full_name_with_title || '';
  const shortName = fullName.replace(/,.*$/, '').trim().split(/\s+/)[0] || fullName;

  const normalized = {
    ...row,
    id: row.id,
    slug: row.slug || row.id,
    short_name: shortName,
    provider_type: row.provider_type || 'psychologist',
    is_clinical: !isCounselor,
    full_name_with_title: fullName,
    clinical_role: row.clinical_role || (isCounselor ? 'Konselor Sebaya' : 'Psikolog'),
    organization: isCounselor ? 'Konselor Sebaya' : 'Psikolog',
    license_type: isCounselor ? null : row.license_type || null,
    license_number: isCounselor ? null : row.sipp_number || null,
    sipp_number: isCounselor ? null : row.sipp_number || null,
    str_number: isCounselor ? null : row.str_number || null,
    license_display: licenseParts.length > 0 ? licenseParts.join(' / ') : null,
    verification_label: isCounselor ? null : 'Verifikasi Internal & Izin Resmi Humind',
    specialization_slug: row.specialization_slug || null,
    specialization_label:
      row.specialization_label ||
      SPECIALIZATION_LABEL_MAP[row.specialization_slug] ||
      null,
    education: row.education || '',
    education_history: Array.isArray(row.education_history) && row.education_history.length > 0
      ? row.education_history
      : row.education
        ? [row.education]
        : [],
    scope_summary:
      row.scope_summary ||
      (isCounselor
        ? 'Memberikan ruang cerita suportif, psikoedukasi ringan, dan pemetaan langkah awal. Tidak melakukan diagnosis klinis maupun peresepan obat.'
        : 'Melakukan asesmen dan pendampingan psikologis sesuai kompetensi dan kewenangan izin resmi yang berlaku. Tidak meresepkan obat.'),
    approach: formattedApproach || row.approach || '',
    approach_slugs: approachSlugs,
    approach_custom: approachCustom,
    bio_summary: row.bio_summary || '',
    bio_full: row.bio_full || row.bio_summary || '',
    avatar_url: row.avatar_url || null,
    initials: buildInitials(fullName),
    avatar_tone: isCounselor
      ? 'bg-humind-wellness-50 text-humind-wellness-700'
      : 'bg-humind-primary-50 text-humind-cobalt',
    years_of_experience: isCounselor ? null : row.years_of_experience ?? null,
    experience_range: isCounselor ? null : row.experience_range || null,
    specialty_slugs: Array.isArray(row.specialty_slugs) ? row.specialty_slugs : [],
    methods: Array.isArray(row.methods) && row.methods.length > 0
      ? row.methods
      : Array.isArray(row.supported_methods) && row.supported_methods.length > 0
        ? row.supported_methods
        : ['chat', 'call', 'video'],
  };

  return normalized;
}

const SHORT_DAY_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const FULL_DAY_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const SHORT_MONTH_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export function mapBackendSlotsToUpcomingDates(backendDates = []) {
  return (Array.isArray(backendDates) ? backendDates : []).map((dayObj, index) => {
    const isoDate = dayObj.date;
    const [year, month, day] = String(isoDate || '').split('-').map(Number);
    const d = new Date(year || 2026, (month || 1) - 1, day || 1);
    const jsDay = d.getDay();
    const relativeLabel =
      index === 0 ? 'Hari ini' : index === 1 ? 'Besok' : SHORT_DAY_ID[jsDay];

    const slots = (Array.isArray(dayObj.slots) ? dayObj.slots : []).map((slot) => ({
      id: slot.schedule_id || `${isoDate}-${slot.start_time}`,
      schedule_id: slot.schedule_id || null,
      day_of_week: slot.day_of_week || dayObj.day_of_week,
      start_time: String(slot.start_time || '').slice(0, 5),
      end_time: String(slot.end_time || '').slice(0, 5),
      range_label:
        slot.range_label ||
        `${String(slot.start_time || '').slice(0, 5).replace(':', '.')} - ${String(slot.end_time || '').slice(0, 5).replace(':', '.')}`,
      status: slot.status || 'available',
    }));

    return {
      isoDate,
      dayOffset: index,
      dayOfWeek: dayObj.day_of_week || (jsDay === 0 ? 7 : jsDay),
      shortDay: SHORT_DAY_ID[jsDay],
      fullDay: FULL_DAY_ID[jsDay],
      dateNumber: d.getDate(),
      monthShort: SHORT_MONTH_ID[d.getMonth()],
      relativeLabel,
      fullLabel: `${FULL_DAY_ID[jsDay]}, ${d.getDate()} ${SHORT_MONTH_ID[d.getMonth()]} ${d.getFullYear()}`,
      slots,
      availableCount:
        typeof dayObj.available_count === 'number'
          ? dayObj.available_count
          : slots.filter((s) => s.status === 'available').length,
    };
  });
}

export function getFirstAvailableSlotLabelFromDates(upcomingDates = []) {
  for (const dateItem of upcomingDates) {
    const firstOpen = (dateItem.slots || []).find((s) => s.status === 'available');
    if (firstOpen) {
      return `${dateItem.relativeLabel}, ${firstOpen.start_time} WIB`;
    }
  }
  return 'Lihat jadwal tersedia';
}

export function findMatchingPackage(packages = [], { practitioner, method, sessionCount }) {
  if (!Array.isArray(packages) || packages.length === 0 || !practitioner) return null;
  const isCounselor = practitioner.provider_type === 'counselor';
  const expTier = getExperienceTier(practitioner);
  const pricingTier = isCounselor
    ? 'counselor'
    : expTier === '5+'
      ? 'psychologist_experienced'
      : 'psychologist';

  return (
    packages.find(
      (pkg) =>
        pkg.pricing_tier === pricingTier &&
        pkg.counseling_method === method &&
        Number(pkg.session_count) === Number(sessionCount)
    ) ||
    packages.find(
      (pkg) =>
        pkg.provider_type === (isCounselor ? 'counselor' : 'psychologist') &&
        (isCounselor || !pkg.experience_range || pkg.experience_range === expTier) &&
        pkg.counseling_method === method &&
        Number(pkg.session_count) === Number(sessionCount)
    ) ||
    null
  );
}

export function mapBackendOrder(raw) {
  if (!raw) return null;
  const pkg = raw.counseling_packages || raw.package || {};
  const trxList = Array.isArray(raw.transactions) ? raw.transactions : [];
  const latestTrx = trxList[0] || raw.transaction || null;
  const sessions = Array.isArray(raw.counseling_sessions) ? raw.counseling_sessions : [];
  const firstSession = sessions[0] || null;
  const psy = firstSession?.psychologist_profiles || {};

  return {
    id: raw.id,
    order_number: raw.order_number,
    user_id: raw.user_id,
    package_id: raw.package_id,
    package_method: pkg.counseling_method || 'chat',
    session_count: Number(raw.total_sessions || pkg.session_count || 1),
    duration_minutes: Number(pkg.duration_minutes || 50),
    total_sessions: Number(raw.total_sessions || 1),
    used_sessions: Number(raw.used_sessions || 0),
    remaining_sessions: Number(raw.remaining_sessions || 0),
    order_status: raw.order_status,
    psychologist_id: psy.id || null,
    psychologist_name: psy.full_name_with_title || 'Praktisi Humind',
    psychologist_sipp: psy.sipp_number || '',
    identity_mode: firstSession?.identity_mode || 'anonymous',
    client_display_name: firstSession?.client_display_name || '',
    created_at: raw.created_at,
    updated_at: raw.updated_at,
    transaction: latestTrx
      ? {
          id: latestTrx.id,
          payment_gateway_ref: latestTrx.payment_gateway_ref,
          payment_method: latestTrx.payment_method || 'QRIS',
          original_price_idr: Number(latestTrx.original_price_idr || pkg.original_price_idr || 0),
          discount_percentage: Number(latestTrx.discount_percentage || pkg.discount_percentage || 0),
          gross_amount_idr: Number(latestTrx.gross_amount_idr || pkg.final_price_idr || 0),
          payment_status: latestTrx.payment_status,
          payment_url: latestTrx.payment_url || null,
          qr_payload: latestTrx.qr_payload || null,
          expires_at: latestTrx.expires_at,
          paid_at: latestTrx.paid_at,
        }
      : {
          id: null,
          payment_gateway_ref: '-',
          payment_method: 'QRIS',
          original_price_idr: Number(pkg.original_price_idr || 0),
          discount_percentage: Number(pkg.discount_percentage || 0),
          gross_amount_idr: Number(pkg.final_price_idr || 0),
          payment_status: raw.order_status === 'paid' ? 'paid' : 'pending',
          expires_at: null,
          paid_at: null,
        },
  };
}

export function mapBackendClientSession(raw) {
  if (!raw) return null;
  const order = raw.counseling_orders || {};
  const pkg = order.counseling_packages || {};
  const psy = raw.psychologist_profiles || {};
  const rawSummary = Array.isArray(raw.session_summaries)
    ? raw.session_summaries[0] || null
    : raw.session_summaries || null;

  const isCounselor =
    psy.provider_type === 'counselor' ||
    String(psy.clinical_role || '').toLowerCase().includes('konselor');

  return {
    id: raw.id,
    order_id: raw.order_id,
    order_number: order.order_number || '',
    session_number: Number(raw.session_number || 1),
    total_sessions: Number(order.total_sessions || 1),
    scheduled_date: raw.scheduled_date,
    start_time: String(raw.start_time || '').slice(0, 5),
    end_time: String(raw.end_time || '').slice(0, 5),
    duration_minutes: Number(pkg.duration_minutes || 50),
    counseling_method: pkg.counseling_method || raw.counseling_method || 'chat',
    identity_mode: raw.identity_mode || 'anonymous',
    client_display_name: raw.client_display_name || '',
    session_status: raw.session_status,
    is_crisis_alert: Boolean(raw.is_crisis_alert),
    lock_expires_at: raw.lock_expires_at || null,
    webrtc_room_id: raw.webrtc_room_id || null,
    call_info: raw.call_info || null,
    practitioner: {
      id: psy.id || raw.psychologist_id,
      slug: psy.slug || psy.id || raw.psychologist_id,
      provider_type: psy.provider_type || (isCounselor ? 'counselor' : 'psychologist'),
      full_name_with_title: psy.full_name_with_title || 'Praktisi Humind',
      clinical_role: psy.clinical_role || (isCounselor ? 'Konselor Sebaya' : 'Psikolog'),
      avatar_url: psy.avatar_url || null,
      initials: buildInitials(psy.full_name_with_title || ''),
    },
    session_summary: rawSummary
      ? {
          id: rawSummary.id,
          key_takeaways: rawSummary.key_takeaways || '',
          action_plan: rawSummary.action_plan || '',
          coping_homework: rawSummary.coping_homework || '',
          recommended_follow_up: Boolean(rawSummary.recommended_follow_up),
          updated_at: rawSummary.updated_at,
        }
      : null,
  };
}

// ======================= API CALLS =======================

export const authApi = {
  register: (payload) => api.post('/auth/register', payload, { auth: false }),
  login: (payload) => api.post('/auth/login', payload, { auth: false }),
  forgotPassword: (payload) =>
    api.post('/auth/forgot-password', payload, { auth: false, skipRefresh: true }),
  resetPassword: (payload) =>
    api.post('/auth/reset-password', payload, { auth: false, skipRefresh: true }),
  refresh: (refresh_token) => api.post('/auth/refresh', { refresh_token }, { auth: false, skipRefresh: true }),
  logout: () => api.post('/auth/logout', {}),
  changePassword: (payload) => api.post('/auth/change-password', payload),
  getMe: () => api.get('/me'),
  updateMe: (payload) => api.patch('/me', payload),
  updateMyIdentity: (payload) => api.patch('/me/identity', payload),
};

export const catalogApi = {
  getSpecialties: () => api.get('/specialties', { auth: false }),
  getPackages: () => api.get('/counseling/packages', { auth: false }),
  getHotlines: () => api.get('/hotlines', { auth: false }),
  getPractitioners: (query) => api.get('/practitioners', { query, auth: false }),
  getPractitionerDetail: (slugOrId) =>
    api.get(`/practitioners/${encodeURIComponent(slugOrId)}`, { auth: false }),
  getPractitionerSlots: (id, query = { days: 7 }) =>
    api.get(`/practitioners/${id}/slots`, { query, auth: false }),
  getPractitionerReviews: (id) => api.get(`/practitioners/${id}/reviews`, { auth: false }),
};

export const moodApi = {
  list: () => api.get('/mood-logs'),
  create: (payload) => api.post('/mood-logs', payload),
  sync: (logs) => api.post('/mood-logs/sync', { logs }),
  remove: (id) => api.delete(`/mood-logs/${id}`),
};

export const bookingApi = {
  listMyOrders: () => api.get('/bookings/orders'),
  createOrder: (payload) => api.post('/bookings/order', payload),
  scheduleNext: (payload) => api.post('/bookings/schedule-next', payload),
  listMySessions: () => api.get('/bookings/sessions'),
  cancelSession: (id) => api.post(`/bookings/sessions/${id}/cancel`, {}),
};

export const paymentApi = {
  charge: (payload) => api.post('/payments/charge', payload),
  getTransaction: (id) => api.get(`/payments/${id}`),
  simulateMockPaid: (payload) => api.post('/payments/mock/simulate-paid', payload),
};

export const engagementApi = {
  submitDass21: (sessionId, answers) => api.post(`/sessions/${sessionId}/dass21`, { answers }),
  getDass21Status: (sessionId) => api.get(`/sessions/${sessionId}/dass21/status`),
  getDass21ForPsychologist: (sessionId) => api.get(`/psychologist/sessions/${sessionId}/dass21`),
  createReview: (sessionId, payload) => api.post(`/sessions/${sessionId}/review`, payload),
  updateReview: (sessionId, payload) => api.put(`/sessions/${sessionId}/review`, payload),
};

export const counselingApi = {
  listMessages: (sessionId) => api.get(`/counseling/${sessionId}/messages`),
  sendMessage: (sessionId, body) => api.post(`/counseling/${sessionId}/messages`, { body }),
  triggerCrisisAlert: (sessionId) => api.post(`/counseling/${sessionId}/crisis-alert`, {}),
  getSummary: (sessionId) => api.get(`/counseling/${sessionId}/summary`),
  saveSummary: (sessionId, payload) => api.post(`/counseling/${sessionId}/summary`, payload),
  getPrivateNote: (sessionId) => api.get(`/counseling/${sessionId}/private-note`),
  savePrivateNote: (sessionId, payload) => api.put(`/counseling/${sessionId}/private-note`, payload),
  updateStatus: (sessionId, session_status) =>
    api.patch(`/counseling/${sessionId}/status`, { session_status }),
  markNoShow: (sessionId, no_show_note = '') =>
    api.patch(`/counseling/${sessionId}/no-show`, { no_show_note }),
  getCallToken: (sessionId) => api.post(`/counseling/${sessionId}/call-token`, {}),
};

export const psychologistApi = {
  getProfile: () => api.get('/psychologist/profile'),
  updateProfile: (payload) => api.put('/psychologist/profile', payload),
  listSchedules: () => api.get('/psychologist/schedules'),
  createSchedule: (payload) => api.post('/psychologist/schedules', payload),
  replaceSchedules: (slots) => api.put('/psychologist/schedules', { slots }),
  toggleSchedule: (id, is_active) => api.patch(`/psychologist/schedules/${id}`, { is_active }),
  deleteSchedule: (id) => api.delete(`/psychologist/schedules/${id}`),
  listSessions: () => api.get('/psychologist/sessions'),
  listTickets: () => api.get('/psychologist/support-tickets'),
  createTicket: (payload) => api.post('/psychologist/support-tickets', payload),
  getPayoutAccount: () => api.get('/psychologist/payout-account'),
  upsertPayoutAccount: (payload) => api.put('/psychologist/payout-account', payload),
  getEarnings: () => api.get('/psychologist/earnings'),
  listPayouts: () => api.get('/psychologist/payouts'),
  requestPayout: (payload = {}) => api.post('/psychologist/payouts', payload),
};

export const adminApi = {
  getOverview: () => api.get('/admin/overview'),
  listAuditLogs: (query) => api.get('/admin/audit-logs', { query }),
  listClients: (query) => api.get('/admin/clients', { query }),
  getClientDetail: (id) => api.get(`/admin/clients/${id}`),
  suspendClient: (id, payload) => api.patch(`/admin/clients/${id}/suspend`, payload),
  listPsychologists: () => api.get('/admin/psychologists'),
  createPsychologist: (payload) => api.post('/admin/psychologists', payload),
  verifyPsychologist: (id, payload) => api.patch(`/admin/psychologists/${id}/verification`, payload),
  createSpecialty: (payload) => api.post('/admin/specialties', payload),
  updateSpecialty: (id, payload) => api.patch(`/admin/specialties/${id}`, payload),
  deleteSpecialty: (id) => api.delete(`/admin/specialties/${id}`),
  createPackage: (payload) => api.post('/admin/packages', payload),
  updatePackage: (id, payload) => api.patch(`/admin/packages/${id}`, payload),
  listTickets: () => api.get('/admin/support-tickets'),
  updateTicket: (id, payload) => api.patch(`/admin/support-tickets/${id}`, payload),
  verifyPayoutAccount: (id, payload) =>
    api.patch(`/admin/psychologists/${id}/payout-account/verify`, payload),
  listPayouts: () => api.get('/admin/payouts'),
  updatePayout: (id, payload) => api.patch(`/admin/payouts/${id}`, payload),
  listTransactions: () => api.get('/admin/transactions'),
  listSessions: () => api.get('/admin/sessions'),
};
