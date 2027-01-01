import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import {
  COUNSELING_DURATION_MINUTES,
  SLOT_BUFFER_MINUTES,
  formatApproachesLabel,
  getExperienceTier,
} from '../../../data/specialties';
import { counselingApi, psychologistApi } from '../../../lib/humindApi';
import { savePractitionerAvatar } from '../../../utils/practitionerAvatars';

export const REVENUE_SHARE_PERCENT = 70;
export const COUNSELOR_REVENUE_SHARE_PERCENT = 70;
export const MIN_PAYOUT_IDR = 100000;

export function getSippExpiryInfo(sippExpiresAt) {
  if (!sippExpiresAt) {
    return { daysLeft: null, status: 'verified', label: 'Aktif' };
  }
  const [y, m, d] = String(sippExpiresAt).split('-').map(Number);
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
    return {
      daysLeft: diffDays,
      status: 'expiring_soon',
      formatted,
      label: `Berakhir ${diffDays} hari lagi`,
    };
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

function getRelativeIsoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatIndonesianDate(isoDate) {
  if (!isoDate) return '-';
  const [y, m, d] = String(isoDate).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function validateBufferConstraint(schedules, dayOfWeek, startTime, ignoreSlotId = null) {
  const newStart = timeToMinutes(startTime);
  const newEnd = newStart + COUNSELING_DURATION_MINUTES;

  if (newStart < 7 * 60 || newEnd > 23 * 60) {
    return 'Jam praktik harus berada dalam rentang 07.00 hingga 23.00 WIB.';
  }

  const sameDayActive = schedules.filter(
    (s) => s.day_of_week === dayOfWeek && s.is_active && s.id !== ignoreSlotId
  );

  for (const slot of sameDayActive) {
    const existingStart = timeToMinutes(slot.start_time);
    const existingEnd = timeToMinutes(slot.end_time);

    if (newStart < existingEnd && newEnd > existingStart) {
      return `Bentrok dengan slot aktif ${slot.start_time.replace(':', '.')}–${slot.end_time.replace(':', '.')} WIB.`;
    }

    const gapBefore = existingStart - newEnd;
    const gapAfter = newStart - existingEnd;
    if ((gapBefore >= 0 && gapBefore < SLOT_BUFFER_MINUTES) || (gapAfter >= 0 && gapAfter < SLOT_BUFFER_MINUTES)) {
      return `Jeda antar-sesi (buffer time) minimal ${SLOT_BUFFER_MINUTES} menit dari slot ${slot.start_time.replace(':', '.')}–${slot.end_time.replace(':', '.')} WIB.`;
    }
  }
  return '';
}

function mapPortalProfile(raw, fallbackUser) {
  if (!raw) {
    const isCounselor = fallbackUser?.providerType === 'counselor';
    return {
      id: fallbackUser?.psychologistId || '',
      provider_type: isCounselor ? 'counselor' : 'psychologist',
      full_name_with_title: fallbackUser?.fullName || '',
      clinical_role: isCounselor ? 'Konselor Sebaya' : 'Psikolog',
      sipp_number: fallbackUser?.sippNumber || '',
      sipp_expires_at: null,
      verification_status: 'verified',
      experience_range: isCounselor ? null : '0-4',
      years_of_experience: isCounselor ? null : 0,
      approach: '',
      approach_slugs: [],
      approach_custom: '',
      bio_summary: '',
      bio_full: '',
      avatar_url: fallbackUser?.avatarUrl || '',
      supported_methods: ['chat', 'call', 'video'],
      specialty_slugs: [],
      is_active: true,
    };
  }

  const isCounselor = raw.provider_type === 'counselor';
  const approachSlugs = Array.isArray(raw.approach_slugs) ? raw.approach_slugs : [];
  const approachCustom = raw.approach_custom || '';
  return {
    ...raw,
    provider_type: raw.provider_type || 'psychologist',
    clinical_role: raw.clinical_role || (isCounselor ? 'Konselor Sebaya' : 'Psikolog'),
    sipp_number: isCounselor ? '' : raw.sipp_number || '',
    sipp_expires_at: isCounselor ? null : raw.sipp_expires_at || null,
    approach_slugs: approachSlugs,
    approach_custom: approachCustom,
    approach: formatApproachesLabel(approachSlugs, approachCustom, raw.approach || ''),
    supported_methods: Array.isArray(raw.supported_methods)
      ? raw.supported_methods
      : ['chat', 'call', 'video'],
    specialty_slugs: Array.isArray(raw.specialty_slugs) ? raw.specialty_slugs : [],
    bio_summary: raw.bio_summary || '',
    bio_full: raw.bio_full || '',
    avatar_url: raw.avatar_url || '',
  };
}

function mapPortalSession(raw) {
  const order = raw.counseling_orders || {};
  const pkg = order.counseling_packages || {};
  const rawSummary = Array.isArray(raw.session_summaries)
    ? raw.session_summaries[0] || null
    : raw.session_summaries || null;

  return {
    id: raw.id,
    order_id: raw.order_id,
    order_number: order.order_number || '-',
    session_number: Number(raw.session_number || 1),
    total_sessions: Number(order.total_sessions || 1),
    counseling_method: pkg.counseling_method || raw.counseling_method || 'chat',
    duration_minutes: Number(pkg.duration_minutes || COUNSELING_DURATION_MINUTES),
    scheduled_date: raw.scheduled_date,
    start_time: String(raw.start_time || '').slice(0, 5),
    end_time: String(raw.end_time || '').slice(0, 5),
    identity_mode: raw.identity_mode || 'anonymous',
    client_display_name: raw.client_display_name || 'Klien',
    informed_consent_accepted_at: raw.informed_consent_accepted_at || null,
    session_status: raw.session_status,
    is_crisis_alert: Boolean(raw.is_crisis_alert),
    no_show_note: raw.no_show_note || '',
    webrtc_room_id: raw.webrtc_room_id || null,
    call_info: raw.call_info || null,
    summary: rawSummary
      ? {
          id: rawSummary.id,
          key_takeaways: rawSummary.key_takeaways || '',
          action_plan: rawSummary.action_plan || '',
          coping_homework: rawSummary.coping_homework || '',
          recommended_follow_up: Boolean(rawSummary.recommended_follow_up),
          updated_at: rawSummary.updated_at,
        }
      : null,
    private_clinical_note: raw.private_clinical_note || null,
    messages: Array.isArray(raw.messages) ? raw.messages : [],
  };
}

function mapPortalSchedule(raw) {
  return {
    ...raw,
    start_time: String(raw.start_time || '').slice(0, 5),
    end_time: String(raw.end_time || '').slice(0, 5),
  };
}

function mapEarningLedgerRow(raw) {
  const ses = raw.counseling_sessions || {};
  const ord = ses.counseling_orders || {};
  const pkg = ord.counseling_packages || {};
  return {
    id: raw.id,
    session_id: raw.session_id,
    payout_id: raw.payout_id,
    order_number: ord.order_number || '-',
    client_display_name: ses.client_display_name || 'Klien',
    scheduled_date: ses.scheduled_date || '',
    start_time: String(ses.start_time || '').slice(0, 5),
    counseling_method: pkg.counseling_method || 'chat',
    total_sessions: Number(ord.total_sessions || 1),
    session_number: Number(ses.session_number || 1),
    net_price_idr: Number(raw.net_price_idr || 0),
    share_percentage: Number(raw.share_percentage || REVENUE_SHARE_PERCENT),
    psychologist_share_idr: Number(raw.psychologist_share_idr || 0),
    platform_fee_idr: Number(raw.platform_fee_idr || 0),
    estimated_pph21_idr: Number(raw.estimated_pph21_idr || 0),
    earning_status: raw.status || 'pending',
    created_at: raw.created_at,
  };
}

const PsychologistPortalContext = createContext(null);

function appendUniqueMessage(existingMessages = [], incoming) {
  if (!incoming) return existingMessages;
  if (incoming.id && existingMessages.some((m) => m?.id === incoming.id)) {
    return existingMessages;
  }
  return [...existingMessages, incoming];
}

export function PsychologistPortalProvider({ children }) {
  const { user, updateProfile: updateAuthProfile } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [profile, setProfile] = useState(() => mapPortalProfile(null, user));
  const [schedules, setSchedules] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [adminRequests, setAdminRequests] = useState([]);
  const [payoutAccount, setPayoutAccount] = useState(null);
  const [earningsState, setEarningsState] = useState({
    revenue_share_percent: REVENUE_SHARE_PERCENT,
    min_payout_idr: MIN_PAYOUT_IDR,
    summary: {
      available_balance_idr: 0,
      pending_sessions_value_idr: 0,
      requested_payout_idr: 0,
      total_paid_out_idr: 0,
    },
    ledger: [],
  });
  const [payouts, setPayouts] = useState([]);

  const refreshEarningsAndPayouts = useCallback(async () => {
    const [earnRes, payRes] = await Promise.allSettled([
      psychologistApi.getEarnings(),
      psychologistApi.listPayouts(),
    ]);
    if (earnRes.status === 'fulfilled' && earnRes.value?.data) {
      setEarningsState(earnRes.value.data);
    }
    if (payRes.status === 'fulfilled' && Array.isArray(payRes.value?.data)) {
      setPayouts(payRes.value.data);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    if (!user?.id) return;
    setIsLoading(true);
    setLoadError('');
    try {
      const [profRes, schRes, sesRes, tickRes, accRes, earnRes, payRes] = await Promise.allSettled([
        psychologistApi.getProfile(),
        psychologistApi.listSchedules(),
        psychologistApi.listSessions(),
        psychologistApi.listTickets(),
        psychologistApi.getPayoutAccount(),
        psychologistApi.getEarnings(),
        psychologistApi.listPayouts(),
      ]);

      if (profRes.status === 'fulfilled') {
        setProfile(mapPortalProfile(profRes.value?.data, user));
      } else if (profRes.reason) {
        setLoadError(profRes.reason.message || 'Gagal memuat profil praktisi.');
      }
      if (schRes.status === 'fulfilled') {
        setSchedules(
          Array.isArray(schRes.value?.data) ? schRes.value.data.map(mapPortalSchedule) : []
        );
      }
      if (sesRes.status === 'fulfilled') {
        setSessions(
          Array.isArray(sesRes.value?.data) ? sesRes.value.data.map(mapPortalSession) : []
        );
      }
      if (tickRes.status === 'fulfilled') {
        setAdminRequests(Array.isArray(tickRes.value?.data) ? tickRes.value.data : []);
      }
      if (accRes.status === 'fulfilled') {
        setPayoutAccount(accRes.value?.data || null);
      }
      if (earnRes.status === 'fulfilled' && earnRes.value?.data) {
        setEarningsState(earnRes.value.data);
      }
      if (payRes.status === 'fulfilled') {
        setPayouts(Array.isArray(payRes.value?.data) ? payRes.value.data : []);
      }
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const toggleAcceptingClients = useCallback(async () => {
    const nextActive = !profile.is_active;
    setProfile((prev) => ({ ...prev, is_active: nextActive }));
    try {
      const res = await psychologistApi.updateProfile({ is_active: nextActive });
      if (res?.data) setProfile(mapPortalProfile(res.data, user));
      return { ok: true };
    } catch (err) {
      setProfile((prev) => ({ ...prev, is_active: !nextActive }));
      return { ok: false, error: err?.message || 'Gagal mengubah status ketersediaan.' };
    }
  }, [profile.is_active, user]);

  const updateProfile = useCallback(
    async (updates) => {
      const payload = {};
      for (const key of [
        'approach',
        'approach_slugs',
        'approach_custom',
        'specialization_slug',
        'education',
        'scope_summary',
        'bio_summary',
        'bio_full',
        'supported_methods',
        'specialty_slugs',
        'is_active',
      ]) {
        if (updates[key] !== undefined) payload[key] = updates[key];
      }

      // Backend memvalidasi avatar_url sebagai URL http/https (Supabase Storage)
      if (updates.avatar_url && /^https?:\/\//i.test(updates.avatar_url)) {
        payload.avatar_url = updates.avatar_url;
      }

      try {
        if (Object.keys(payload).length > 0) {
          const res = await psychologistApi.updateProfile(payload);
          if (res?.data) {
            setProfile(mapPortalProfile(res.data, user));
          }
        }
        if (updates.avatar_url !== undefined) {
          if (profile.id) savePractitionerAvatar(profile.id, updates.avatar_url);
          setProfile((prev) => ({ ...prev, avatar_url: updates.avatar_url }));
          updateAuthProfile({ avatarUrl: updates.avatar_url });
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err?.message || 'Gagal memperbarui profil praktisi.' };
      }
    },
    [profile.id, user, updateAuthProfile]
  );

  const addScheduleSlot = useCallback(
    async (dayOfWeek, startTime) => {
      const error = validateBufferConstraint(schedules, dayOfWeek, startTime);
      if (error) return { ok: false, error };

      try {
        const res = await psychologistApi.createSchedule({
          day_of_week: dayOfWeek,
          start_time: startTime,
          is_active: true,
        });
        const created = mapPortalSchedule(res?.data);
        setSchedules((prev) =>
          [...prev, created].sort((a, b) =>
            a.day_of_week === b.day_of_week
              ? a.start_time.localeCompare(b.start_time)
              : a.day_of_week - b.day_of_week
          )
        );
        return { ok: true, slot: created };
      } catch (err) {
        return { ok: false, error: err?.message || 'Gagal menambahkan slot jadwal.' };
      }
    },
    [schedules]
  );

  const toggleScheduleSlot = useCallback(
    async (slotId) => {
      const target = schedules.find((s) => s.id === slotId);
      if (!target) return { ok: false, error: 'Slot tidak ditemukan.' };
      const nextActive = !target.is_active;

      if (nextActive) {
        const error = validateBufferConstraint(
          schedules,
          target.day_of_week,
          target.start_time,
          target.id
        );
        if (error) return { ok: false, error };
      }

      try {
        const res = await psychologistApi.toggleSchedule(slotId, nextActive);
        const updated = mapPortalSchedule(res?.data || { ...target, is_active: nextActive });
        setSchedules((prev) => prev.map((s) => (s.id === slotId ? updated : s)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err?.message || 'Gagal mengubah status slot.' };
      }
    },
    [schedules]
  );

  const deleteScheduleSlot = useCallback(async (slotId) => {
    try {
      await psychologistApi.deleteSchedule(slotId);
      setSchedules((prev) => prev.filter((s) => s.id !== slotId));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || 'Gagal menghapus slot jadwal.' };
    }
  }, []);

  const loadSessionWorkspace = useCallback(async (sessionId) => {
    if (!sessionId) return;
    const [msgRes, noteRes] = await Promise.allSettled([
      counselingApi.listMessages(sessionId),
      counselingApi.getPrivateNote(sessionId),
    ]);

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        return {
          ...s,
          messages:
            msgRes.status === 'fulfilled' && Array.isArray(msgRes.value?.data)
              ? msgRes.value.data
              : s.messages,
          private_clinical_note:
            noteRes.status === 'fulfilled' ? noteRes.value?.data || s.private_clinical_note : s.private_clinical_note,
        };
      })
    );
  }, []);

  const saveSessionSummary = useCallback(async (sessionId, summaryInput) => {
    const takeaways = (summaryInput.key_takeaways || '').trim();
    const actionPlan = (summaryInput.action_plan || '').trim();
    const homework = (summaryInput.coping_homework || '').trim();

    if (takeaways.length < 10) {
      return { ok: false, error: 'Poin utama hasil konseling minimal 10 karakter.' };
    }
    if (actionPlan.length < 10) {
      return { ok: false, error: 'Rencana aksi pemulihan minimal 10 karakter.' };
    }

    try {
      const res = await counselingApi.saveSummary(sessionId, {
        key_takeaways: takeaways,
        action_plan: actionPlan,
        coping_homework: homework,
        recommended_follow_up: Boolean(summaryInput.recommended_follow_up),
      });
      const saved = res?.data;
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, summary: saved } : s))
      );
      return { ok: true, summary: saved };
    } catch (err) {
      return { ok: false, error: err?.message || 'Gagal menyimpan rangkuman pasca-sesi.' };
    }
  }, []);

  const savePrivateClinicalNote = useCallback(async (sessionId, noteInput) => {
    try {
      const res = await counselingApi.savePrivateNote(sessionId, {
        observation: (noteInput.observation || '').trim(),
        clinical_hypothesis: (noteInput.clinical_hypothesis || '').trim(),
        risk_level: noteInput.risk_level || 'low',
        next_session_focus: (noteInput.next_session_focus || '').trim(),
      });
      const saved = res?.data;
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId ? { ...s, private_clinical_note: saved } : s
        )
      );
      return { ok: true, private_clinical_note: saved };
    } catch (err) {
      return { ok: false, error: err?.message || 'Gagal menyimpan catatan klinis privat.' };
    }
  }, []);

  const markSessionOngoing = useCallback(async (sessionId) => {
    try {
      await counselingApi.updateStatus(sessionId, 'ongoing');
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId && s.session_status === 'scheduled'
            ? { ...s, session_status: 'ongoing' }
            : s
        )
      );
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message };
    }
  }, []);

  const markSessionCompleted = useCallback(
    async (sessionId) => {
      try {
        await counselingApi.updateStatus(sessionId, 'completed');
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId ? { ...s, session_status: 'completed' } : s
          )
        );
        refreshEarningsAndPayouts();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err?.message || 'Gagal menyelesaikan sesi.' };
      }
    },
    [refreshEarningsAndPayouts]
  );

  const markSessionNoShow = useCallback(async (sessionId, reasonNote = '') => {
    const cleanNote = (reasonNote || '').trim();
    try {
      await counselingApi.markNoShow(sessionId, cleanNote);
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? { ...s, session_status: 'no_show', no_show_note: cleanNote }
            : s
        )
      );
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || 'Gagal menandai no-show.' };
    }
  }, []);

  const sendSessionMessage = useCallback(async (sessionId, body) => {
    const cleanBody = (body || '').trim();
    if (!cleanBody) return { ok: false };
    try {
      const res = await counselingApi.sendMessage(sessionId, cleanBody);
      const newMsg = res?.data;
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? { ...s, messages: appendUniqueMessage(s.messages || [], newMsg) }
            : s
        )
      );
      return { ok: true, message: newMsg };
    } catch (err) {
      return { ok: false, error: err?.message || 'Gagal mengirim pesan.' };
    }
  }, []);

  const triggerCrisisAlert = useCallback(async (sessionId) => {
    try {
      const res = await counselingApi.triggerCrisisAlert(sessionId);
      const crisisMsg = res?.data;
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                is_crisis_alert: true,
                messages: appendUniqueMessage(s.messages || [], crisisMsg),
              }
            : s
        )
      );
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || 'Gagal mengirim kartu rujukan krisis.' };
    }
  }, []);

  const applyIncomingSessionMessage = useCallback((sessionId, message) => {
    if (!sessionId || !message) return;
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              is_crisis_alert: s.is_crisis_alert || Boolean(message.is_crisis_alert),
              messages: appendUniqueMessage(s.messages || [], message),
            }
          : s
      )
    );
  }, []);

  const applyIncomingCrisisAlert = useCallback((sessionId, crisisPayload) => {
    if (!sessionId) return;
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              is_crisis_alert: true,
              messages: crisisPayload
                ? appendUniqueMessage(s.messages || [], crisisPayload)
                : s.messages,
            }
          : s
      )
    );
  }, []);

  const applyIncomingSessionStatus = useCallback(
    (sessionId, payload) => {
      if (!sessionId || !payload?.session_status) return;
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s;
          return {
            ...s,
            session_status: payload.session_status,
            no_show_note:
              payload.no_show_note !== undefined ? payload.no_show_note || '' : s.no_show_note,
          };
        })
      );
      if (payload.session_status === 'completed') {
        refreshEarningsAndPayouts();
      }
    },
    [refreshEarningsAndPayouts]
  );

  const toggleCrisisFlag = useCallback((sessionId) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId ? { ...s, is_crisis_alert: !s.is_crisis_alert } : s
      )
    );
  }, []);

  const submitAdminRequest = useCallback(
    async ({ topic, subject, message, referenceNumber }) => {
      const cleanSubject = (subject || '').trim();
      const cleanMessage = (message || '').trim();
      if (cleanSubject.length < 5) {
        return { ok: false, error: 'Subjek permintaan minimal 5 karakter.' };
      }
      if (cleanMessage.length < 15) {
        return { ok: false, error: 'Jelaskan detail permintaan minimal 15 karakter.' };
      }
      try {
        const res = await psychologistApi.createTicket({
          topic: topic || 'other',
          subject: cleanSubject,
          message: cleanMessage,
          reference_number: (referenceNumber || '').trim() || undefined,
        });
        const ticket = res?.data;
        if (ticket) {
          setAdminRequests((prev) => [ticket, ...prev]);
        }
        return { ok: true, ticket };
      } catch (err) {
        return { ok: false, error: err?.message || 'Gagal mengirim tiket ke admin.' };
      }
    },
    []
  );

  const requestPayout = useCallback(
    async (amountIdr) => {
      try {
        const res = await psychologistApi.requestPayout(
          amountIdr ? { amount_idr: Number(amountIdr) } : {}
        );
        const payout = res?.data;
        await refreshEarningsAndPayouts();
        return { ok: true, payout };
      } catch (err) {
        return { ok: false, error: err?.message || 'Gagal mengajukan pencairan dana.' };
      }
    },
    [refreshEarningsAndPayouts]
  );

  const value = useMemo(() => {
    const todayIso = getRelativeIsoDate(0);
    const upcomingSessions = sessions
      .filter((s) => s.session_status === 'scheduled' || s.session_status === 'ongoing')
      .sort((a, b) =>
        `${a.scheduled_date} ${a.start_time}`.localeCompare(`${b.scheduled_date} ${b.start_time}`)
      );
    const todaySessions = upcomingSessions.filter((s) => s.scheduled_date === todayIso);
    const completedSessions = sessions
      .filter((s) => s.session_status === 'completed')
      .sort((a, b) =>
        `${b.scheduled_date} ${b.start_time}`.localeCompare(`${a.scheduled_date} ${a.start_time}`)
      );
    const noShowSessions = sessions
      .filter((s) => s.session_status === 'no_show')
      .sort((a, b) =>
        `${b.scheduled_date} ${b.start_time}`.localeCompare(`${a.scheduled_date} ${a.start_time}`)
      );
    const pendingSummaries = completedSessions.filter((s) => !s.summary);
    const activeWeeklySlotsCount = schedules.filter((s) => s.is_active).length;
    const openAdminRequestsCount = adminRequests.filter((r) => r.status === 'pending').length;

    const providerType = profile?.provider_type || 'psychologist';
    const isCounselor = providerType === 'counselor';
    const earningLedger = Array.isArray(earningsState.ledger)
      ? earningsState.ledger.map(mapEarningLedgerRow)
      : [];
    const summary = earningsState.summary || {};

    const resolvedPayoutAccount = payoutAccount
      ? {
          ...payoutAccount,
          account_number: payoutAccount.account_number_last4
            ? `•••• ${payoutAccount.account_number_last4}`
            : payoutAccount.account_number || '-',
        }
      : {
          bank_name: 'Belum terdaftar',
          account_number: '-',
          account_holder_name: profile?.full_name_with_title || '-',
          verified: false,
        };

    const normalizedPayouts = (payouts || []).map((p) => ({
      ...p,
      amount_idr: Number(p.amount_idr || 0),
      account_number: p.account_number_last4
        ? `•••• ${p.account_number_last4}`
        : p.account_number || '-',
    }));

    const sippExpiryInfo = getSippExpiryInfo(profile.sipp_expires_at);

    const getPreviousSessionsForClient = (targetSession) => {
      if (!targetSession) return [];
      return sessions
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
      isLoading,
      loadError,
      refreshAll,
      profile,
      providerType,
      isCounselor,
      experienceTier: getExperienceTier(profile),
      revenueSharePercent: Number(earningsState.revenue_share_percent || REVENUE_SHARE_PERCENT),
      sippExpiryInfo,
      schedules,
      sessions,
      adminRequests,
      openAdminRequestsCount,
      payoutAccount: resolvedPayoutAccount,
      payouts: normalizedPayouts,
      earningLedger,
      availableBalanceIdr: Number(summary.available_balance_idr || 0),
      requestedPayoutIdr: Number(summary.requested_payout_idr || 0),
      pendingSessionsValueIdr: Number(summary.pending_sessions_value_idr || 0),
      totalPaidOutIdr: Number(summary.total_paid_out_idr || 0),
      todayIso,
      todaySessions,
      upcomingSessions,
      completedSessions,
      noShowSessions,
      pendingSummaries,
      activeWeeklySlotsCount,
      getPreviousSessionsForClient,
      loadSessionWorkspace,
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
      applyIncomingSessionMessage,
      applyIncomingCrisisAlert,
      applyIncomingSessionStatus,
      toggleCrisisFlag,
      submitAdminRequest,
      requestPayout,
    };
  }, [
    isLoading,
    loadError,
    refreshAll,
    profile,
    schedules,
    sessions,
    adminRequests,
    payoutAccount,
    payouts,
    earningsState,
    loadSessionWorkspace,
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
    applyIncomingSessionMessage,
    applyIncomingCrisisAlert,
    applyIncomingSessionStatus,
    toggleCrisisFlag,
    submitAdminRequest,
    requestPayout,
  ]);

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
