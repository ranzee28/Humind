import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import {
  getSavedPractitionerAvatar,
  savePractitionerAvatar,
} from '../../../utils/practitionerAvatars';
import {
  ALL_PRACTITIONERS,
  MOCK_PSYCHOLOGISTS,
  MOCK_PSYCHOLOGIST_SCHEDULES,
  MOCK_COUNSELOR_SCHEDULES,
  COUNSELING_DURATION_MINUTES,
  SLOT_BUFFER_MINUTES,
  getExperienceTier,
  calculateTierPackagePrice,
} from '../../../data/specialties';

const STORAGE_PREFIX = 'humind_psychologist_portal_v3_';

export const REVENUE_SHARE_PERCENT = 70; // Bagi hasil seragam 70% Mitra / 30% Platform
export const COUNSELOR_REVENUE_SHARE_PERCENT = 70;
export const MIN_PAYOUT_IDR = 100000;

const SIPP_EXPIRY_BY_PSYCHOLOGIST = {
  'psy-01': '2027-02-05', // < 60 hari dari 21 Des 2026 -> tampilkan pengingat tenang H-60
  'psy-02': '2027-11-20',
  'psy-03': '2028-04-15',
};

export function getSippExpiryInfo(sippExpiresAt) {
  if (!sippExpiresAt) {
    return { daysLeft: null, status: 'verified', label: 'Aktif' };
  }
  const [y, m, d] = sippExpiresAt.split('-').map(Number);
  const expiryDate = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const formatted = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(expiryDate);

  if (diffDays < 0) {
    return { daysLeft: diffDays, status: 'expired', formatted, label: 'Kedaluwarsa' };
  }
  if (diffDays <= 60) {
    return { daysLeft: diffDays, status: 'expiring_soon', formatted, label: `Berakhir ${diffDays} hari lagi` };
  }
  return { daysLeft: diffDays, status: 'verified', formatted, label: 'Terverifikasi Aktif' };
}

export const DAY_OF_WEEK_LIST = [
  { value: 1, short: 'Sen', full: 'Senin' },
  { value: 2, short: 'Sel', full: 'Selasa' },
  { value: 3, short: 'Rab', full: 'Rabu' },
  { value: 4, short: 'Kam', full: 'Kamis' },
  { value: 5, short: 'Jum', full: 'Jumat' },
  { value: 6, short: 'Sab', full: 'Sabtu' },
  { value: 7, short: 'Min', full: 'Minggu' },
];

export function timeToMinutes(timeStr) {
  const [h, m] = String(timeStr || '00:00').split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = String(Math.floor(clamped / 60)).padStart(2, '0');
  const m = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function computeEndTime(startTime) {
  return minutesToTime(timeToMinutes(startTime) + COUNSELING_DURATION_MINUTES);
}

function getRelativeIsoDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatIndonesianDate(isoDate) {
  if (!isoDate) return '-';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const todayIso = getRelativeIsoDate(0);
  const tomorrowIso = getRelativeIsoDate(1);
  const yesterdayIso = getRelativeIsoDate(-1);

  const formatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dateObj);

  if (isoDate === todayIso) return `Hari ini · ${formatted}`;
  if (isoDate === tomorrowIso) return `Besok · ${formatted}`;
  if (isoDate === yesterdayIso) return `Kemarin · ${formatted}`;
  return formatted;
}

function buildSeedSessions(psychologistId) {
  const today = getRelativeIsoDate(0);
  const tomorrow = getRelativeIsoDate(1);
  const yesterday = getRelativeIsoDate(-1);
  const threeDaysAgo = getRelativeIsoDate(-3);
  const sevenDaysAgo = getRelativeIsoDate(-7);

  return [
    {
      id: `ses-${psychologistId}-01`,
      order_number: 'ORD-202612-0142',
      psychologist_id: psychologistId,
      session_number: 1,
      total_sessions: 2,
      counseling_method: 'video',
      scheduled_date: today,
      start_time: '14:00',
      end_time: '14:50',
      identity_mode: 'anonymous',
      client_display_name: 'Kawan Biru',
      informed_consent_accepted_at: `${yesterday}T19:12:00+07:00`,
      session_status: 'scheduled',
      webrtc_room_id: `room_counseling_${psychologistId}_01`,
      is_crisis_alert: false,
      summary: null,
      private_clinical_note: {
        observation: '',
        clinical_hypothesis: '',
        risk_level: 'low',
        next_session_focus: '',
        updated_at: null,
      },
      messages: [
        {
          id: 'msg-01-1',
          sender_role: 'system',
          body: 'Ruang telekonseling terenkripsi siap digunakan. Durasi sesi terkunci 50 menit.',
          sent_at: `${today}T13:55:00+07:00`,
        },
        {
          id: 'msg-01-2',
          sender_role: 'client',
          body: 'Halo Kak Nadia, aku sudah masuk ruang sesi. Agak deg-degan karena ini pertama kali konseling.',
          sent_at: `${today}T13:58:00+07:00`,
        },
      ],
    },
    {
      id: `ses-${psychologistId}-02`,
      order_number: 'ORD-202612-0148',
      psychologist_id: psychologistId,
      session_number: 2,
      total_sessions: 4,
      counseling_method: 'chat',
      scheduled_date: today,
      start_time: '16:00',
      end_time: '16:50',
      identity_mode: 'anonymous',
      client_display_name: 'Awan Tenang',
      informed_consent_accepted_at: `${sevenDaysAgo}T21:05:00+07:00`,
      session_status: 'scheduled',
      webrtc_room_id: `room_counseling_${psychologistId}_02`,
      is_crisis_alert: false,
      summary: null,
      private_clinical_note: {
        observation: '',
        clinical_hypothesis: '',
        risk_level: 'low',
        next_session_focus: 'Evaluasi latihan tidur & teknik ground-check malam hari dari Sesi 1.',
        updated_at: null,
      },
      messages: [
        {
          id: 'msg-02-1',
          sender_role: 'system',
          body: 'Sesi 2 dari 4 (Paket Bundling). Riwayat Sesi 1 tersedia di panel Konteks & Riwayat.',
          sent_at: `${today}T15:55:00+07:00`,
        },
      ],
    },
    {
      id: `ses-${psychologistId}-02-prev`,
      order_number: 'ORD-202612-0148',
      psychologist_id: psychologistId,
      session_number: 1,
      total_sessions: 4,
      counseling_method: 'chat',
      scheduled_date: sevenDaysAgo,
      start_time: '16:00',
      end_time: '16:50',
      identity_mode: 'anonymous',
      client_display_name: 'Awan Tenang',
      informed_consent_accepted_at: `${sevenDaysAgo}T10:00:00+07:00`,
      session_status: 'completed',
      webrtc_room_id: `room_counseling_${psychologistId}_02_prev`,
      is_crisis_alert: false,
      summary: {
        key_takeaways:
          'Pola overthinking klien meningkat pukul 23.00–02.00 terutama setelah mengecek progres teman di media sosial.',
        action_plan:
          'Menerapkan batas layar 30 menit sebelum tidur dan menulis "brain dump" maksimal 5 baris di catatan malam.',
        coping_homework:
          'Gunakan latihan Box Breathing 60 detik ketika pikiran mulai melompat-lompat di malam hari.',
        recommended_follow_up: true,
        updated_at: `${sevenDaysAgo}T17:15:00+07:00`,
      },
      private_clinical_note: {
        observation:
          'Klien responsif lewat chat, artikulasi emosi cukup baik namun masih cenderung meremehkan kelelahan fisiknya sendiri.',
        clinical_hypothesis:
          'Distorsi kognitif perbandingan sosial + hipervigilansi malam hari; tidak ada indikasi ideasi menyakiti diri.',
        risk_level: 'low',
        next_session_focus:
          'Review konsistensi sleep hygiene dan mulai restrukturisasi pikiran otomatis terkait perbandingan akademik.',
        updated_at: `${sevenDaysAgo}T17:18:00+07:00`,
      },
      messages: [],
    },
    {
      id: `ses-${psychologistId}-03`,
      order_number: 'ORD-202612-0155',
      psychologist_id: psychologistId,
      session_number: 1,
      total_sessions: 1,
      counseling_method: 'call',
      scheduled_date: today,
      start_time: '19:30',
      end_time: '20:20',
      identity_mode: 'real_name',
      client_display_name: 'Raka Pratama',
      informed_consent_accepted_at: `${today}T08:15:00+07:00`,
      session_status: 'scheduled',
      webrtc_room_id: `room_counseling_${psychologistId}_03`,
      is_crisis_alert: false,
      summary: null,
      private_clinical_note: {
        observation: '',
        clinical_hypothesis: '',
        risk_level: 'low',
        next_session_focus: '',
        updated_at: null,
      },
      messages: [
        {
          id: 'msg-03-1',
          sender_role: 'system',
          body: 'Ruang Voice Call terenkripsi siap. Audio dapat dimulai saat jadwal tiba.',
          sent_at: `${today}T19:25:00+07:00`,
        },
      ],
    },
    {
      id: `ses-${psychologistId}-04`,
      order_number: 'ORD-202612-0161',
      psychologist_id: psychologistId,
      session_number: 1,
      total_sessions: 2,
      counseling_method: 'video',
      scheduled_date: tomorrow,
      start_time: '14:00',
      end_time: '14:50',
      identity_mode: 'anonymous',
      client_display_name: 'Senja Teduh',
      informed_consent_accepted_at: `${today}T09:40:00+07:00`,
      session_status: 'scheduled',
      webrtc_room_id: `room_counseling_${psychologistId}_04`,
      is_crisis_alert: false,
      summary: null,
      private_clinical_note: {
        observation: '',
        clinical_hypothesis: '',
        risk_level: 'low',
        next_session_focus: '',
        updated_at: null,
      },
      messages: [],
    },
    {
      id: `ses-${psychologistId}-05`,
      order_number: 'ORD-202612-0119',
      psychologist_id: psychologistId,
      session_number: 1,
      total_sessions: 2,
      counseling_method: 'chat',
      scheduled_date: yesterday,
      start_time: '19:30',
      end_time: '20:20',
      identity_mode: 'anonymous',
      client_display_name: 'Pelajar Rehat',
      informed_consent_accepted_at: `${threeDaysAgo}T14:20:00+07:00`,
      session_status: 'completed',
      webrtc_room_id: `room_counseling_${psychologistId}_05`,
      is_crisis_alert: false,
      summary: null, // Menunggu rangkuman pasca-sesi
      private_clinical_note: {
        observation:
          'Klien tampak kelelahan emosional menghadapi tekanan presentasi seminar proposal minggu depan.',
        clinical_hypothesis:
          'Kecemasan performa akademik + ketakutan evaluasi negatif dari dosen penguji.',
        risk_level: 'low',
        next_session_focus:
          'Simulasi desensitisasi ringan & skrip kalimat pembuka presentasi.',
        updated_at: `${yesterday}T20:30:00+07:00`,
      },
      messages: [],
    },
    {
      id: `ses-${psychologistId}-06`,
      order_number: 'ORD-202612-0098',
      psychologist_id: psychologistId,
      session_number: 2,
      total_sessions: 2,
      counseling_method: 'video',
      scheduled_date: threeDaysAgo,
      start_time: '16:00',
      end_time: '16:50',
      identity_mode: 'real_name',
      client_display_name: 'Dina Maharani',
      informed_consent_accepted_at: `${threeDaysAgo}T09:10:00+07:00`,
      session_status: 'completed',
      webrtc_room_id: `room_counseling_${psychologistId}_06`,
      is_crisis_alert: false,
      summary: {
        key_takeaways:
          'Klien mulai mampu membedakan antara standar perfeksionisme tugas akhir dengan kapasitas energi harian yang realistis. Pola menunda muncul terutama saat menghadapi bagian metodologi yang terasa terlalu besar.',
        action_plan:
          'Memecah target revisi skripsi menjadi blok kerja kecil berdurasi 25 menit sebanyak 2 blok per hari, tanpa membuka grup kelas saat sedang menulis.',
        coping_homework:
          'Lakukan latihan Box Breathing 60 detik sebelum mulai membuka dokumen skripsi, lalu catat 1 hal kecil yang berhasil diselesaikan di Daily Mood Tracker setiap malam.',
        recommended_follow_up: true,
        updated_at: `${threeDaysAgo}T17:12:00+07:00`,
      },
      private_clinical_note: {
        observation:
          'Afek jauh lebih tenang dibandingkan Sesi 1; kontak mata stabil dan klien mampu merumuskan target kecil secara mandiri.',
        clinical_hypothesis:
          'Prokrastinasi berbasis kecemasan perfeksionis membaik dengan behavioral activation bertahap.',
        risk_level: 'low',
        next_session_focus:
          'Jika melanjutkan paket baru, fokus ke manajemen relasi dengan pembimbing dan kesiapan sidang.',
        updated_at: `${threeDaysAgo}T17:16:00+07:00`,
      },
      messages: [],
    },
  ];
}

function buildSeedAdminRequests(psychologistId, sippNumber, isCounselorProfile = false) {
  if (isCounselorProfile) {
    return [
      {
        id: `req-${psychologistId}-01`,
        ticket_number: 'ADM-202612-004',
        topic: 'general',
        topic_label: 'Aktivasi Akun',
        subject: 'Aktivasi awal akun Konselor Sebaya',
        message: 'Profil Konselor Sebaya telah ditinjau dan diaktifkan oleh tim admin Humind.',
        status: 'resolved',
        admin_note: 'Akun Konselor Sebaya aktif dan siap menerima jadwal sesi.',
        created_at: '2026-12-02T09:15:00+07:00',
      },
    ];
  }
  return [
    {
      id: `req-${psychologistId}-01`,
      ticket_number: 'ADM-202612-004',
      topic: 'sipp',
      topic_label: 'Pembaruan SIPP / Gelar',
      subject: `Verifikasi awal ${sippNumber}`,
      message: 'Dokumen SIPP aktif dan profil praktik awal telah diverifikasi oleh tim admin Humind.',
      status: 'resolved',
      admin_note: 'Terverifikasi aktif sesuai registrasi HIMPSI. Akun praktisi telah diaktifkan.',
      created_at: '2026-12-02T09:15:00+07:00',
    },
  ];
}

function buildSeedPayoutAccount(profile) {
  const holderName = (profile.full_name_with_title || 'Mitra Psikolog').split(',')[0].trim();
  return {
    bank_name: 'BCA',
    account_number: '7180429104',
    account_holder_name: holderName,
    verified: true,
  };
}

function computeSeedPaidAmount(profile) {
  const providerType = profile?.provider_type || 'psychologist';
  const expTier = getExperienceTier(profile);
  const pkg = calculateTierPackagePrice(providerType, 'chat', 4, expTier);
  return Math.round((pkg.price_per_session_idr * REVENUE_SHARE_PERCENT) / 100);
}

function buildSeedPayouts(psychologistId, account, profile = null) {
  const prevPaidSessionId = `ses-${psychologistId}-02-prev`;
  const seedAmount = computeSeedPaidAmount(profile);
  return [
    {
      id: `pay-${psychologistId}-001`,
      payout_number: 'PAY-202612-001',
      amount_idr: seedAmount,
      bank_name: account.bank_name,
      account_number: account.account_number,
      account_holder_name: account.account_holder_name,
      status: 'paid_out',
      session_ids: [prevPaidSessionId],
      transfer_ref: 'BCA-20261215-88214',
      requested_at: '2026-12-14T10:15:00+07:00',
      paid_at: '2026-12-15T14:20:00+07:00',
      admin_note: 'Dana telah ditransfer ke rekening terdaftar.',
    },
  ];
}

function createInitialPortalData(psychologistId) {
  const baseProfile =
    ALL_PRACTITIONERS.find((p) => p.id === psychologistId) || MOCK_PSYCHOLOGISTS[0];
  const isCounselorProfile = baseProfile.provider_type === 'counselor';

  const scheduleSource = isCounselorProfile
    ? MOCK_COUNSELOR_SCHEDULES
    : MOCK_PSYCHOLOGIST_SCHEDULES;
  const baseSchedules = scheduleSource
    .filter((s) => s.psychologist_id === baseProfile.id)
    .map((s) => ({ ...s }));

  const payoutAccount = buildSeedPayoutAccount(baseProfile);
  const licenseLabel = isCounselorProfile
    ? ''
    : baseProfile.sipp_number ||
      (Array.isArray(baseProfile.license_display) && baseProfile.license_display[0]
        ? `${baseProfile.license_display[0].label}: ${baseProfile.license_display[0].number}`
        : 'Psikolog Humind');

  return {
    profile: {
      id: baseProfile.id,
      provider_type: baseProfile.provider_type || 'psychologist',
      full_name_with_title: baseProfile.full_name_with_title,
      clinical_role: baseProfile.clinical_role || (isCounselorProfile ? 'Konselor Sebaya' : 'Psikolog'),
      sipp_number: licenseLabel,
      sipp_expires_at: isCounselorProfile
        ? null
        : SIPP_EXPIRY_BY_PSYCHOLOGIST[baseProfile.id] || '2027-12-31',
      verification_status: 'verified',
      approach: baseProfile.approach,
      approach_slugs: baseProfile.approach_slugs ? [...baseProfile.approach_slugs] : undefined,
      approach_custom: baseProfile.approach_custom || '',
      bio_summary: baseProfile.bio_summary,
      avatar_url: getSavedPractitionerAvatar(baseProfile.id, baseProfile.avatar_url || ''),
      initials: baseProfile.initials || '',
      avatar_tone: baseProfile.avatar_tone || '',
      years_of_experience: baseProfile.years_of_experience,
      experience_range: baseProfile.experience_range || null,
      is_active: baseProfile.is_active,
      specialty_slugs: [...baseProfile.specialty_slugs],
      supported_methods: [...baseProfile.methods],
    },
    schedules: baseSchedules,
    sessions: buildSeedSessions(baseProfile.id),
    adminRequests: buildSeedAdminRequests(baseProfile.id, licenseLabel, isCounselorProfile),
    payoutAccount,
    payouts: buildSeedPayouts(baseProfile.id, payoutAccount, baseProfile),
  };
}

function validateBufferConstraint(existingSlots, dayOfWeek, startTime, excludeId = null) {
  const startMin = timeToMinutes(startTime);
  const endMin = startMin + COUNSELING_DURATION_MINUTES;

  if (startMin < 6 * 60 || endMin > 23 * 60 + 50) {
    return 'Jam mulai praktik harus berada di antara 06.00 hingga 23.00 WIB agar sesi 50 menit selesai sebelum tengah malam.';
  }

  const sameDayActive = existingSlots.filter(
    (slot) =>
      slot.day_of_week === dayOfWeek &&
      slot.is_active &&
      slot.id !== excludeId
  );

  for (const slot of sameDayActive) {
    const slotStart = timeToMinutes(slot.start_time);
    const slotEnd = timeToMinutes(slot.end_time);

    const hasEnoughGapBefore = endMin + SLOT_BUFFER_MINUTES <= slotStart;
    const hasEnoughGapAfter = startMin >= slotEnd + SLOT_BUFFER_MINUTES;

    if (!hasEnoughGapBefore && !hasEnoughGapAfter) {
      return `Bentrok atau kurang dari jeda buffer ${SLOT_BUFFER_MINUTES} menit dengan slot ${slot.start_time.replace(':', '.')}–${slot.end_time.replace(':', '.')} WIB.`;
    }
  }

  return '';
}

const CLIENT_SESSIONS_PREFIX = 'humind_client_sessions_v1_user_';

function mergeClientBookedSessions(portalData, psychologistId) {
  if (typeof window === 'undefined' || !portalData) return portalData;
  try {
    const existingIds = new Set((portalData.sessions || []).map((s) => s.id));
    const existingOrders = new Set((portalData.sessions || []).map((s) => s.order_number));
    const imported = [];

    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(CLIENT_SESSIONS_PREFIX)) continue;
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) continue;

      list.forEach((clientSes) => {
        if (!clientSes || String(clientSes.id || '').startsWith('ses-demo-')) return;
        if (clientSes.practitioner?.id !== psychologistId) return;
        if (existingIds.has(clientSes.id) || existingOrders.has(clientSes.order_number)) return;

        existingIds.add(clientSes.id);
        existingOrders.add(clientSes.order_number);
        imported.push({
          id: clientSes.id,
          order_number: clientSes.order_number,
          psychologist_id: psychologistId,
          session_number: clientSes.session_number || 1,
          total_sessions: clientSes.total_sessions || 1,
          counseling_method: clientSes.counseling_method || 'chat',
          scheduled_date: clientSes.scheduled_date,
          start_time: clientSes.start_time || '10:00',
          end_time: clientSes.end_time || '10:50',
          identity_mode: clientSes.identity_mode || 'anonymous',
          client_display_name: clientSes.client_display_name || 'Kawan Biru',
          informed_consent_accepted_at: new Date().toISOString(),
          session_status: clientSes.session_status || 'scheduled',
          webrtc_room_id: `room_counseling_${clientSes.id}`,
          is_crisis_alert: false,
          summary: clientSes.session_summary || null,
          private_clinical_note: {
            observation: '',
            clinical_hypothesis: '',
            risk_level: 'low',
            next_session_focus: '',
            updated_at: null,
          },
          messages: [
            {
              id: `msg-sys-${clientSes.id}`,
              sender_role: 'system',
              body: 'Sesi baru dari reservasi klien siap digunakan. Hasil DASS-21 (jika sudah diisi) tersedia pada tab DASS-21.',
              sent_at: new Date().toISOString(),
            },
          ],
        });
      });
    }

    if (imported.length === 0) return portalData;
    return {
      ...portalData,
      sessions: [...imported, ...(portalData.sessions || [])],
    };
  } catch {
    return portalData;
  }
}

function normalizeCounselorPortalData(portalData, psychologistId) {
  if (!portalData || !portalData.profile) return portalData;
  const baseProfile = ALL_PRACTITIONERS.find((p) => p.id === psychologistId);
  const isCounselorProfile =
    portalData.profile.provider_type === 'counselor' ||
    baseProfile?.provider_type === 'counselor';

  const expectedSeedAmount = computeSeedPaidAmount(baseProfile || portalData.profile);
  const syncedPayouts = Array.isArray(portalData.payouts)
    ? portalData.payouts.map((pay) =>
        pay.id === `pay-${psychologistId}-001` &&
        (pay.amount_idr === 32000 || pay.amount_idr === 33600)
          ? { ...pay, amount_idr: expectedSeedAmount }
          : pay
      )
    : portalData.payouts;

  if (!isCounselorProfile) {
    return {
      ...portalData,
      payouts: syncedPayouts,
    };
  }

  const cleanedName = String(portalData.profile.full_name_with_title || '').replace(
    /,\s*Kons\.?$/i,
    ''
  );
  const cleanedRequests = Array.isArray(portalData.adminRequests)
    ? portalData.adminRequests.map((req) =>
        typeof req.subject === 'string' && req.subject.includes('KON:')
          ? {
              ...req,
              topic: 'general',
              topic_label: 'Aktivasi Akun',
              subject: 'Aktivasi awal akun Konselor Sebaya',
              message:
                'Profil Konselor Sebaya telah ditinjau dan diaktifkan oleh tim admin Humind.',
              admin_note: 'Akun Konselor Sebaya aktif dan siap menerima jadwal sesi.',
            }
          : req
      )
    : portalData.adminRequests;

  return {
    ...portalData,
    profile: {
      ...portalData.profile,
      provider_type: 'counselor',
      full_name_with_title: cleanedName || baseProfile?.full_name_with_title || '',
      clinical_role: 'Konselor Sebaya',
      sipp_number: '',
      sipp_expires_at: null,
    },
    adminRequests: cleanedRequests,
    payouts: syncedPayouts,
  };
}

const PsychologistPortalContext = createContext(null);

export function PsychologistPortalProvider({ children }) {
  const { user, updateProfile: updateAuthProfile } = useAuth();
  const psychologistId = user?.psychologistId || 'psy-01';
  const storageKey = `${STORAGE_PREFIX}${psychologistId}`;

  const [data, setData] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        return mergeClientBookedSessions(
          normalizeCounselorPortalData(JSON.parse(raw), psychologistId),
          psychologistId
        );
      }
    } catch {
      // Fallback to seed
    }
    return mergeClientBookedSessions(createInitialPortalData(psychologistId), psychologistId);
  });

  // Reload if switched to another psychologist account
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        setData(
          mergeClientBookedSessions(
            normalizeCounselorPortalData(JSON.parse(raw), psychologistId),
            psychologistId
          )
        );
        return;
      }
    } catch {
      // Ignore storage error
    }
    setData(mergeClientBookedSessions(createInitialPortalData(psychologistId), psychologistId));
  }, [psychologistId, storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [data, storageKey]);

  const toggleAcceptingClients = () => {
    setData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        is_active: !prev.profile.is_active,
      },
    }));
  };

  const updateProfile = (updates) => {
    setData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...updates,
        // SIPP, nama gelar, dan tier pengalaman tetap terkunci (hanya diubah via verifikasi admin)
        sipp_number: prev.profile.sipp_number,
        full_name_with_title: prev.profile.full_name_with_title,
        experience_range: prev.profile.experience_range,
        years_of_experience: prev.profile.years_of_experience,
      },
    }));

    if (updates.avatar_url !== undefined) {
      savePractitionerAvatar(psychologistId, updates.avatar_url);
      updateAuthProfile({ avatarUrl: updates.avatar_url });
    }
    return { ok: true };
  };

  const addScheduleSlot = (dayOfWeek, startTime) => {
    const error = validateBufferConstraint(data.schedules, dayOfWeek, startTime);
    if (error) {
      return { ok: false, error };
    }

    const endTime = computeEndTime(startTime);
    const newSlot = {
      id: `sch-${psychologistId}-${dayOfWeek}-${Date.now()}`,
      psychologist_id: psychologistId,
      day_of_week: dayOfWeek,
      start_time: startTime,
      end_time: endTime,
      is_active: true,
    };

    setData((prev) => ({
      ...prev,
      schedules: [...prev.schedules, newSlot].sort((a, b) =>
        a.day_of_week === b.day_of_week
          ? a.start_time.localeCompare(b.start_time)
          : a.day_of_week - b.day_of_week
      ),
    }));

    return { ok: true, slot: newSlot };
  };

  const toggleScheduleSlot = (slotId) => {
    const target = data.schedules.find((s) => s.id === slotId);
    if (!target) return { ok: false, error: 'Slot tidak ditemukan.' };

    // Jika sedang ingin mengaktifkan kembali, cek validasi buffer 15 menit
    if (!target.is_active) {
      const error = validateBufferConstraint(
        data.schedules,
        target.day_of_week,
        target.start_time,
        target.id
      );
      if (error) return { ok: false, error };
    }

    setData((prev) => ({
      ...prev,
      schedules: prev.schedules.map((slot) =>
        slot.id === slotId ? { ...slot, is_active: !slot.is_active } : slot
      ),
    }));
    return { ok: true };
  };

  const deleteScheduleSlot = (slotId) => {
    setData((prev) => ({
      ...prev,
      schedules: prev.schedules.filter((slot) => slot.id !== slotId),
    }));
    return { ok: true };
  };

  const saveSessionSummary = (sessionId, summaryInput) => {
    const takeaways = (summaryInput.key_takeaways || '').trim();
    const actionPlan = (summaryInput.action_plan || '').trim();
    const homework = (summaryInput.coping_homework || '').trim();

    if (takeaways.length < 10) {
      return { ok: false, error: 'Poin utama hasil konseling minimal 10 karakter.' };
    }
    if (actionPlan.length < 10) {
      return { ok: false, error: 'Rencana aksi pemulihan minimal 10 karakter.' };
    }

    const updatedSummary = {
      key_takeaways: takeaways,
      action_plan: actionPlan,
      coping_homework: homework,
      recommended_follow_up: Boolean(summaryInput.recommended_follow_up),
      updated_at: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      sessions: prev.sessions.map((session) =>
        session.id === sessionId ? { ...session, summary: updatedSummary } : session
      ),
    }));

    return { ok: true, summary: updatedSummary };
  };

  const markSessionCompleted = (sessionId) => {
    setData((prev) => ({
      ...prev,
      sessions: prev.sessions.map((session) =>
        session.id === sessionId ? { ...session, session_status: 'completed' } : session
      ),
    }));
    return { ok: true };
  };

  const markSessionOngoing = (sessionId) => {
    setData((prev) => ({
      ...prev,
      sessions: prev.sessions.map((session) =>
        session.id === sessionId && session.session_status === 'scheduled'
          ? { ...session, session_status: 'ongoing' }
          : session
      ),
    }));
  };

  const markSessionNoShow = (sessionId, reasonNote = '') => {
    const cleanNote = (reasonNote || '').trim();
    setData((prev) => ({
      ...prev,
      sessions: prev.sessions.map((session) => {
        if (session.id !== sessionId) return session;
        const sysMsg = {
          id: `msg-noshow-${Date.now()}`,
          sender_role: 'system',
          body: cleanNote
            ? `Sesi ditandai No-Show oleh psikolog: ${cleanNote}`
            : 'Sesi ditandai No-Show karena klien tidak hadir melewati batas tunggu.',
          sent_at: new Date().toISOString(),
        };
        return {
          ...session,
          session_status: 'no_show',
          no_show_note: cleanNote,
          messages: [...(session.messages || []), sysMsg],
        };
      }),
    }));
    return { ok: true };
  };

  const savePrivateClinicalNote = (sessionId, noteInput) => {
    const updatedNote = {
      observation: (noteInput.observation || '').trim(),
      clinical_hypothesis: (noteInput.clinical_hypothesis || '').trim(),
      risk_level: noteInput.risk_level || 'low',
      next_session_focus: (noteInput.next_session_focus || '').trim(),
      updated_at: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      sessions: prev.sessions.map((session) =>
        session.id === sessionId
          ? { ...session, private_clinical_note: updatedNote }
          : session
      ),
    }));
    return { ok: true, private_clinical_note: updatedNote };
  };

  const sendSessionMessage = (sessionId, body) => {
    const cleanBody = (body || '').trim();
    if (!cleanBody) return { ok: false };

    const newMsg = {
      id: `msg-${Date.now()}`,
      sender_role: 'psychologist',
      body: cleanBody,
      sent_at: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      sessions: prev.sessions.map((session) =>
        session.id === sessionId
          ? { ...session, messages: [...(session.messages || []), newMsg] }
          : session
      ),
    }));
    return { ok: true, message: newMsg };
  };

  const triggerCrisisAlert = (sessionId) => {
    const crisisMsg = {
      id: `msg-crisis-${Date.now()}`,
      sender_role: 'crisis_card',
      is_crisis_alert: true,
      body: 'Kartu Rujukan Krisis Darurat (SEJIWA 119 ext 8, LISA 0811-3815-472, Yayasan Pulih, 112) telah dikirim dan disematkan di layar klien.',
      sent_at: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      sessions: prev.sessions.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              is_crisis_alert: true,
              messages: [...(session.messages || []), crisisMsg],
            }
          : session
      ),
    }));
  };

  const toggleCrisisFlag = (sessionId) => {
    setData((prev) => ({
      ...prev,
      sessions: prev.sessions.map((session) =>
        session.id === sessionId
          ? { ...session, is_crisis_alert: !session.is_crisis_alert }
          : session
      ),
    }));
  };

  const submitAdminRequest = ({ topic, topicLabel, subject, message, referenceNumber }) => {
    const cleanSubject = (subject || '').trim();
    const cleanMessage = (message || '').trim();

    if (cleanSubject.length < 5) {
      return { ok: false, error: 'Subjek permintaan minimal 5 karakter.' };
    }
    if (cleanMessage.length < 15) {
      return { ok: false, error: 'Jelaskan detail permintaan minimal 15 karakter agar tim admin dapat memproses dengan cepat.' };
    }

    const now = new Date();
    const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const existingCount = (data.adminRequests || []).length + 1;
    const seq = String(existingCount + 4).padStart(3, '0');

    const newTicket = {
      id: `req-${psychologistId}-${Date.now()}`,
      ticket_number: `ADM-${ym}-${seq}`,
      topic: topic || 'other',
      topic_label: topicLabel || 'Lainnya',
      subject: cleanSubject,
      message: cleanMessage,
      reference_number: (referenceNumber || '').trim(),
      status: 'pending',
      admin_note: '',
      created_at: now.toISOString(),
    };

    setData((prev) => ({
      ...prev,
      adminRequests: [newTicket, ...(prev.adminRequests || [])],
    }));

    return { ok: true, ticket: newTicket };
  };

  const requestPayout = (amountIdr) => {
    const account = data.payoutAccount || buildSeedPayoutAccount(data.profile);
    const existingPayouts = data.payouts || [];

    const reservedIds = new Set();
    existingPayouts.forEach((p) => {
      if (p.status !== 'rejected') {
        (p.session_ids || []).forEach((id) => reservedIds.add(id));
      }
    });

    const providerTypeForPayout = data.profile?.provider_type || 'psychologist';
    const experienceTierForPayout = getExperienceTier(data.profile);

    const availableRows = data.sessions
      .filter((s) => s.session_status === 'completed' && !reservedIds.has(s.id))
      .map((s) => {
        const pkg = calculateTierPackagePrice(
          providerTypeForPayout,
          s.counseling_method,
          s.total_sessions,
          experienceTierForPayout
        );
        const netSessionPrice = pkg.price_per_session_idr;
        const psychologistShare = Math.round((netSessionPrice * REVENUE_SHARE_PERCENT) / 100);
        return { sessionId: s.id, share: psychologistShare };
      });

    const totalAvailable = availableRows.reduce((sum, r) => sum + r.share, 0);
    const targetAmount = amountIdr ? Number(amountIdr) : totalAvailable;

    if (totalAvailable < MIN_PAYOUT_IDR) {
      return {
        ok: false,
        error: `Saldo siap cair minimal Rp${MIN_PAYOUT_IDR.toLocaleString('id-ID')} untuk mengajukan pencairan.`,
      };
    }
    if (!targetAmount || targetAmount < MIN_PAYOUT_IDR) {
      return {
        ok: false,
        error: `Nominal pencairan minimal Rp${MIN_PAYOUT_IDR.toLocaleString('id-ID')}.`,
      };
    }
    if (targetAmount > totalAvailable) {
      return {
        ok: false,
        error: 'Nominal melebihi saldo siap cair Anda saat ini.',
      };
    }

    const now = new Date();
    const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const seq = String(existingPayouts.length + 1).padStart(3, '0');

    // Reserve all available completed sessions when withdrawing full balance,
    // or greedily reserve covering rows for partial withdrawals
    let covered = 0;
    const chosenSessionIds = [];
    for (const row of availableRows) {
      if (covered >= targetAmount) break;
      chosenSessionIds.push(row.sessionId);
      covered += row.share;
    }

    const newPayout = {
      id: `pay-${psychologistId}-${Date.now()}`,
      payout_number: `PAY-${ym}-${seq}`,
      amount_idr: targetAmount,
      bank_name: account.bank_name,
      account_number: account.account_number,
      account_holder_name: account.account_holder_name,
      status: 'requested',
      session_ids: chosenSessionIds,
      transfer_ref: '',
      requested_at: now.toISOString(),
      paid_at: null,
      admin_note: 'Menunggu verifikasi & transfer manual oleh tim finance Humind (maks. 1–2 hari kerja).',
    };

    setData((prev) => ({
      ...prev,
      payouts: [newPayout, ...(prev.payouts || [])],
    }));

    return { ok: true, payout: newPayout };
  };

  const value = useMemo(() => {
    const todayIso = getRelativeIsoDate(0);
    const upcomingSessions = data.sessions
      .filter((s) => s.session_status === 'scheduled' || s.session_status === 'ongoing')
      .sort((a, b) =>
        `${a.scheduled_date} ${a.start_time}`.localeCompare(`${b.scheduled_date} ${b.start_time}`)
      );

    const todaySessions = upcomingSessions.filter((s) => s.scheduled_date === todayIso);
    const completedSessions = data.sessions
      .filter((s) => s.session_status === 'completed')
      .sort((a, b) =>
        `${b.scheduled_date} ${b.start_time}`.localeCompare(`${a.scheduled_date} ${a.start_time}`)
      );
    const noShowSessions = data.sessions
      .filter((s) => s.session_status === 'no_show')
      .sort((a, b) =>
        `${b.scheduled_date} ${b.start_time}`.localeCompare(`${a.scheduled_date} ${a.start_time}`)
      );
    const pendingSummaries = completedSessions.filter((s) => !s.summary);
    const activeWeeklySlotsCount = data.schedules.filter((s) => s.is_active).length;
    const adminRequests =
      data.adminRequests || buildSeedAdminRequests(data.profile.id, data.profile.sipp_number);
    const openAdminRequestsCount = adminRequests.filter((r) => r.status === 'pending').length;

    const providerType = data.profile?.provider_type || 'psychologist';
    const isCounselor = providerType === 'counselor';
    const experienceTier = getExperienceTier(data.profile);
    const revenueSharePercent = REVENUE_SHARE_PERCENT;

    const payoutAccount = data.payoutAccount || buildSeedPayoutAccount(data.profile);
    const payouts =
      data.payouts || buildSeedPayouts(data.profile.id, payoutAccount, data.profile);

    const sessionPayoutStatusMap = {};
    payouts.forEach((payout) => {
      if (payout.status === 'rejected') return;
      (payout.session_ids || []).forEach((sid) => {
        sessionPayoutStatusMap[sid] = payout.status;
      });
    });

    const earningLedger = data.sessions
      .filter((s) => s.session_status !== 'no_show' && s.session_status !== 'cancelled')
      .map((s) => {
        const pkg = calculateTierPackagePrice(
          providerType,
          s.counseling_method,
          s.total_sessions,
          experienceTier
        );
        const netSessionPrice = pkg.price_per_session_idr;
        const psychologistShare = Math.round((netSessionPrice * revenueSharePercent) / 100);
        const platformFee = netSessionPrice - psychologistShare;

        let earningStatus = 'pending'; // scheduled / ongoing
        if (s.session_status === 'completed') {
          earningStatus = sessionPayoutStatusMap[s.id] || 'available';
        }

        return {
          session_id: s.id,
          order_number: s.order_number,
          client_display_name: s.client_display_name,
          scheduled_date: s.scheduled_date,
          start_time: s.start_time,
          counseling_method: s.counseling_method,
          total_sessions: s.total_sessions,
          session_number: s.session_number,
          net_price_idr: netSessionPrice,
          psychologist_share_idr: psychologistShare,
          platform_fee_idr: platformFee,
          earning_status: earningStatus,
        };
      })
      .sort((a, b) =>
        `${b.scheduled_date} ${b.start_time}`.localeCompare(`${a.scheduled_date} ${a.start_time}`)
      );

    const availableBalanceIdr = earningLedger
      .filter((r) => r.earning_status === 'available')
      .reduce((sum, r) => sum + r.psychologist_share_idr, 0);
    const requestedPayoutIdr = payouts
      .filter((p) => p.status === 'requested' || p.status === 'processing')
      .reduce((sum, p) => sum + p.amount_idr, 0);
    const pendingSessionsValueIdr = earningLedger
      .filter((r) => r.earning_status === 'pending')
      .reduce((sum, r) => sum + r.psychologist_share_idr, 0);
    const totalPaidOutIdr = payouts
      .filter((p) => p.status === 'paid_out')
      .reduce((sum, p) => sum + p.amount_idr, 0);

    const sippExpiryInfo = getSippExpiryInfo(data.profile.sipp_expires_at);

    const getPreviousSessionsForClient = (targetSession) => {
      if (!targetSession) return [];
      return data.sessions
        .filter(
          (s) =>
            s.id !== targetSession.id &&
            (s.order_number === targetSession.order_number ||
              s.client_display_name === targetSession.client_display_name) &&
            s.session_status === 'completed'
        )
        .sort((a, b) =>
          `${b.scheduled_date} ${b.start_time}`.localeCompare(`${a.scheduled_date} ${a.start_time}`)
        );
    };

    return {
      profile: data.profile,
      providerType,
      isCounselor,
      revenueSharePercent,
      sippExpiryInfo,
      schedules: data.schedules,
      sessions: data.sessions,
      adminRequests,
      openAdminRequestsCount,
      payoutAccount,
      payouts,
      earningLedger,
      availableBalanceIdr,
      requestedPayoutIdr,
      pendingSessionsValueIdr,
      totalPaidOutIdr,
      todayIso,
      todaySessions,
      upcomingSessions,
      completedSessions,
      noShowSessions,
      pendingSummaries,
      activeWeeklySlotsCount,
      getPreviousSessionsForClient,
      toggleAcceptingClients,
      updateProfile,
      addScheduleSlot,
      toggleScheduleSlot,
      deleteScheduleSlot,
      saveSessionSummary,
      savePrivateClinicalNote,
      markSessionOngoing,
      markSessionCompleted,
      markSessionNoShow,
      sendSessionMessage,
      triggerCrisisAlert,
      toggleCrisisFlag,
      submitAdminRequest,
      requestPayout,
    };
  }, [data]);

  return (
    <PsychologistPortalContext.Provider value={value}>
      {children}
    </PsychologistPortalContext.Provider>
  );
}

export function usePsychologistPortal() {
  const ctx = useContext(PsychologistPortalContext);
  if (!ctx) {
    throw new Error('usePsychologistPortal must be used inside PsychologistPortalProvider');
  }
  return ctx;
}
