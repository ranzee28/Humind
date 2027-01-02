import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarBlank,
  ChatCircleText,
  CheckCircle,
  ClipboardText,
  Clock,
  Copy,
  DownloadSimple,
  EyeSlash,
  LockSimple,
  NotePencil,
  PaperPlaneTilt,
  Phone,
  PhoneCall,
  Printer,
  ShieldCheck,
  ShieldWarning,
  SpeakerHigh,
  SpeakerSlash,
  User,
  VideoCamera,
  WarningCircle,
} from '@phosphor-icons/react';
import Button, { ActionPill } from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LiveKitCallStage from '../../components/counseling/LiveKitCallStage';
import {
  MessageReadTicks,
  TypingIndicatorBanner,
  getLatestPeerMessageIso,
  isMessageReadByPeer,
} from '../../components/counseling/ChatDeliveryStatus';
import { EMERGENCY_HOTLINES } from '../../components/layout/EmergencyBanner';
import { COUNSELING_DURATION_MINUTES, getPractitionerProfilePath } from '../../data/specialties';
import {
  bookingApi,
  counselingApi,
  engagementApi,
  mapBackendClientSession,
} from '../../lib/humindApi';
import { subscribeToSessionRoom } from '../../lib/socketClient';
import {
  isRoomSoundMuted,
  setRoomSoundMuted,
  playMessageChime,
  playParticipantJoinChime,
} from '../../utils/calmAudio';
import {
  copySummaryToClipboard,
  downloadSummaryTxt,
  printSummaryPdf,
} from '../../utils/exportSummary';

const METHOD_META = {
  chat: { icon: ChatCircleText, label: 'Chat', fullLabel: 'Chat Teks Terenkripsi' },
  call: { icon: Phone, label: 'Voice', fullLabel: 'Voice Call Terenkripsi' },
  video: { icon: VideoCamera, label: 'Video', fullLabel: 'Video Call Terenkripsi' },
};

const STATUS_META = {
  scheduled: { label: 'Terjadwal', variant: 'sipp' },
  ongoing: { label: 'Sedang Berlangsung', variant: 'primary' },
  completed: { label: 'Selesai', variant: 'success' },
  cancelled: { label: 'Dibatalkan', variant: 'default' },
  no_show: { label: 'Tidak Hadir', variant: 'default' },
  locked: { label: 'Menunggu Pembayaran', variant: 'default' },
};

function appendUniqueMessage(existing = [], incoming) {
  if (!incoming) return existing;
  if (incoming.id && existing.some((m) => m?.id === incoming.id)) {
    return existing;
  }
  return [...existing, incoming];
}

function formatSessionDate(isoDate) {
  if (!isoDate) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(`${isoDate}T00:00:00+07:00`));
  } catch {
    return isoDate;
  }
}

function formatMessageTime(isoString) {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

function formatCountdown(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function ClientSessionRoomPage() {
  const { sessionId } = useParams();

  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [summary, setSummary] = useState(null);
  const [dassSubmitted, setDassSubmitted] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [socketStatus, setSocketStatus] = useState('connecting');

  const [chatInput, setChatInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [audioFallbackMode, setAudioFallbackMode] = useState(false);

  // Synced 50-min timer (dikendalikan Psikolog via LiveKit Data Channel)
  const [syncedRemainingSeconds, setSyncedRemainingSeconds] = useState(
    COUNSELING_DURATION_MINUTES * 60
  );
  const [isSyncedTimerRunning, setIsSyncedTimerRunning] = useState(false);
  const [hasTimerSynced, setHasTimerSynced] = useState(false);

  // Typing indicator, Read receipts & Sound Mute state
  const [peerTypingName, setPeerTypingName] = useState('');
  const [psyReadUpToIso, setPsyReadUpToIso] = useState(null);
  const [fsUnreadCount, setFsUnreadCount] = useState(0);
  const [soundMuted, setSoundMuted] = useState(() => isRoomSoundMuted());
  const [copiedSummary, setCopiedSummary] = useState(false);

  const chatEndRef = useRef(null);
  const hasHydratedMessagesRef = useRef(false);
  const publishDataRef = useRef(null);
  const typingTimerRef = useRef(null);
  const lastTypingSentRef = useRef(0);
  const peerTypingTimeoutRef = useRef(null);
  const lastAckedPsyMsgIsoRef = useRef(null);
  const prevMsgCountRef = useRef(0);

  const fetchMessages = useCallback(async () => {
    if (!sessionId) return;
    try {
      const res = await counselingApi.listMessages(sessionId);
      if (Array.isArray(res?.data)) {
        setMessages(res.data);
      }
    } catch {
      // Abaikan error sementara saat fallback sync
    }
  }, [sessionId]);

  const fetchSummary = useCallback(async () => {
    if (!sessionId) return;
    try {
      const res = await counselingApi.getSummary(sessionId);
      if (res?.data) {
        setSummary(res.data);
      }
    } catch {
      // Rangkuman opsional jika belum ditulis praktisi
    }
  }, [sessionId]);

  // Initial load: detail sesi + riwayat pesan + status DASS-21 / rangkuman
  useEffect(() => {
    if (!sessionId) return undefined;
    let active = true;

    setIsLoading(true);
    setLoadError('');

    Promise.all([
      bookingApi.listMySessions(),
      counselingApi.listMessages(sessionId).catch(() => null),
    ])
      .then(([sessionsRes, msgRes]) => {
        if (!active) return;

        const list = Array.isArray(sessionsRes?.data)
          ? sessionsRes.data.map(mapBackendClientSession)
          : [];
        const matched = list.find((item) => item?.id === sessionId) || null;

        if (!matched) {
          setSession(null);
          setLoadError('Sesi konseling tidak ditemukan atau bukan milik akunmu.');
          return;
        }

        setSession(matched);
        if (matched.session_summary) {
          setSummary(matched.session_summary);
        }

        if (Array.isArray(msgRes?.data)) {
          setMessages(msgRes.data);
          prevMsgCountRef.current = msgRes.data.length;
        }
        hasHydratedMessagesRef.current = true;

        // Cek status DASS-21 (boolean saja) untuk sesi Psikolog yang belum selesai
        if (
          matched.practitioner?.provider_type !== 'counselor' &&
          matched.session_status !== 'completed'
        ) {
          engagementApi
            .getDass21Status(matched.id)
            .then((stRes) => {
              if (active) setDassSubmitted(Boolean(stRes?.data?.submitted));
            })
            .catch(() => {});
        }

        if (matched.session_status === 'completed' && !matched.session_summary) {
          fetchSummary();
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err?.message || 'Gagal memuat ruang sesi konseling.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sessionId, fetchSummary]);

  // Socket.IO real-time room subscription
  useEffect(() => {
    if (!sessionId || !session) return undefined;

    const unsubscribe = subscribeToSessionRoom(sessionId, {
      onMessage: (msg) => {
        setMessages((prev) => appendUniqueMessage(prev, msg));
        if (msg?.is_crisis_alert) {
          setSession((prev) => (prev ? { ...prev, is_crisis_alert: true } : prev));
        }
      },
      onCrisisAlert: (payload) => {
        setSession((prev) => (prev ? { ...prev, is_crisis_alert: true } : prev));
        if (payload) {
          setMessages((prev) => appendUniqueMessage(prev, payload));
        }
      },
      onSessionStatus: (payload) => {
        if (!payload?.session_status) return;
        setSession((prev) =>
          prev
            ? {
                ...prev,
                session_status: payload.session_status,
                no_show_note:
                  payload.no_show_note !== undefined ? payload.no_show_note : prev.no_show_note,
              }
            : prev
        );
        if (payload.session_status === 'completed') {
          fetchSummary();
        }
      },
      onConnectionChange: (status, meta) => {
        setSocketStatus(status);
        if (status === 'connected' && meta?.isReconnect) {
          fetchMessages();
        }
      },
    });

    return () => unsubscribe();
  }, [sessionId, session?.id, fetchMessages, fetchSummary]);

  // Fallback polling ringan hanya saat Socket.IO sedang tidak terhubung
  useEffect(() => {
    if (!sessionId || !session || socketStatus === 'connected') return undefined;
    const interval = window.setInterval(() => {
      fetchMessages();
    }, 15000);
    return () => window.clearInterval(interval);
  }, [sessionId, session?.id, socketStatus, fetchMessages]);

  // Countdown lokal 1 detik saat timer psikolog sedang berjalan
  useEffect(() => {
    if (!isSyncedTimerRunning) return undefined;
    const interval = window.setInterval(() => {
      setSyncedRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isSyncedTimerRunning]);

  // Typing signal helper (debounced)
  const emitTypingStatus = useCallback(
    (value) => {
      const hasText = Boolean(String(value || '').trim());
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
      if (!hasText) {
        lastTypingSentRef.current = 0;
        publishDataRef.current?.({
          type: 'chat:typing',
          isTyping: false,
          senderRole: 'client',
          senderName: session?.client_display_name || 'Klien',
        });
        return;
      }

      const now = Date.now();
      if (now - lastTypingSentRef.current > 1800) {
        lastTypingSentRef.current = now;
        publishDataRef.current?.({
          type: 'chat:typing',
          isTyping: true,
          senderRole: 'client',
          senderName: session?.client_display_name || 'Klien',
        });
      }

      typingTimerRef.current = setTimeout(() => {
        lastTypingSentRef.current = 0;
        publishDataRef.current?.({
          type: 'chat:typing',
          isTyping: false,
          senderRole: 'client',
          senderName: session?.client_display_name || 'Klien',
        });
      }, 2500);
    },
    [session?.client_display_name]
  );

  const latestPsyMsgIso = getLatestPeerMessageIso(messages, 'psychologist');

  const sendReadReceipt = useCallback(
    (force = false) => {
      if (!latestPsyMsgIso) return;
      if (!force && lastAckedPsyMsgIsoRef.current === latestPsyMsgIso) return;
      const sent = publishDataRef.current?.({
        type: 'chat:read',
        readUpToIso: latestPsyMsgIso,
        readerRole: 'client',
      });
      if (sent) {
        lastAckedPsyMsgIsoRef.current = latestPsyMsgIso;
      }
    },
    [latestPsyMsgIso]
  );

  // Kirim read receipt otomatis saat menerima pesan baru dari psikolog
  useEffect(() => {
    if (latestPsyMsgIso) {
      sendReadReceipt(false);
    }
  }, [latestPsyMsgIso, sendReadReceipt]);

  // Terima event Data Channel dari psikolog (timer:sync, typing, read receipt)
  const handleRemoteDataEvent = useCallback(
    (evt) => {
      if (!evt || typeof evt !== 'object') return;
      if (evt.type === 'timer:sync') {
        const elapsed =
          evt.isRunning && evt.sentAt
            ? Math.max(0, Math.round((Date.now() - evt.sentAt) / 1000))
            : 0;
        setSyncedRemainingSeconds(Math.max(0, Number(evt.remainingSeconds || 0) - elapsed));
        setIsSyncedTimerRunning(Boolean(evt.isRunning));
        setHasTimerSynced(true);
      } else if (evt.type === 'chat:typing' && evt.senderRole === 'psychologist') {
        if (peerTypingTimeoutRef.current) {
          clearTimeout(peerTypingTimeoutRef.current);
          peerTypingTimeoutRef.current = null;
        }
        if (evt.isTyping) {
          setPeerTypingName(
            evt.senderName || session?.practitioner?.full_name_with_title || 'Praktisi'
          );
          peerTypingTimeoutRef.current = setTimeout(() => {
            setPeerTypingName('');
          }, 4000);
        } else {
          setPeerTypingName('');
        }
      } else if (evt.type === 'chat:read' && evt.readerRole === 'psychologist' && evt.readUpToIso) {
        setPsyReadUpToIso((prev) => {
          if (!prev) return evt.readUpToIso;
          return new Date(evt.readUpToIso).getTime() > new Date(prev).getTime()
            ? evt.readUpToIso
            : prev;
        });
      }
    },
    [session?.practitioner?.full_name_with_title]
  );

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (peerTypingTimeoutRef.current) clearTimeout(peerTypingTimeoutRef.current);
    };
  }, []);

  // Auto-scroll ke pesan terbaru, mainkan chime lembut, & hitung unread Fullscreen
  useEffect(() => {
    if (messages.length > prevMsgCountRef.current) {
      const added = messages.slice(prevMsgCountRef.current);
      const psyAdded = added.filter((m) => m.sender_role === 'psychologist').length;
      if (psyAdded > 0) {
        if (hasHydratedMessagesRef.current) {
          playMessageChime();
        }
        if (document.fullscreenElement) {
          setFsUnreadCount((c) => c + psyAdded);
        }
      }
    }
    prevMsgCountRef.current = messages.length;
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const handleToggleSoundMute = () => {
    setSoundMuted((prev) => {
      const next = !prev;
      setRoomSoundMuted(next);
      return next;
    });
  };

  const handleCopySummary = async () => {
    const ok = await copySummaryToClipboard({ session, summary });
    if (ok) {
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    }
  };

  const sendTextMessage = async (text) => {
    const cleanBody = String(text || '').trim();
    if (!cleanBody || isSending || !session) return false;

    setSendError('');
    setIsSending(true);
    try {
      const res = await counselingApi.sendMessage(session.id, cleanBody);
      if (res?.data) {
        setMessages((prev) => appendUniqueMessage(prev, res.data));
      }
      emitTypingStatus('');
      return true;
    } catch (err) {
      setSendError(err?.message || 'Gagal mengirim pesan. Coba lagi sebentar.');
      return false;
    } finally {
      setIsSending(false);
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    const ok = await sendTextMessage(chatInput);
    if (ok) setChatInput('');
  };

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] bg-humind-surface/40 flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3 animate-pulse" aria-label="Memuat ruang sesi">
          <div className="h-4 w-32 rounded-full bg-humind-neutral-200/80 mx-auto" />
          <div className="h-8 w-2/3 rounded-full bg-humind-neutral-200/80 mx-auto" />
          <div className="h-48 w-full rounded-[28px] bg-white ring-1 ring-humind-ink/[0.06] mt-4" />
        </div>
      </div>
    );
  }

  if (loadError || !session) {
    return (
      <div className="min-h-[100dvh] bg-humind-surface/40 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-[28px] p-8 text-center shadow-soft ring-1 ring-humind-ink/[0.06] space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <WarningCircle weight="fill" className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-semibold text-humind-ink">
              Ruang sesi tidak dapat dibuka
            </h1>
            <p className="text-sm text-humind-neutral-600 leading-relaxed">
              {loadError || 'Sesi konseling tidak ditemukan.'}
            </p>
          </div>
          <div className="pt-2">
            <Link to="/my-schedules">
              <Button variant="primary" size="md">
                Kembali ke Jadwal Saya
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const methodMeta = METHOD_META[session.counseling_method] || METHOD_META.chat;
  const MethodIcon = methodMeta.icon;
  const statusMeta = STATUS_META[session.session_status] || STATUS_META.scheduled;
  const isClosed = !['scheduled', 'ongoing'].includes(session.session_status);
  const isAnon = session.identity_mode === 'anonymous';
  const isPsychologistSession = session.practitioner?.provider_type !== 'counselor';
  const hasCallMethod = session.counseling_method === 'call' || session.counseling_method === 'video';
  const profilePath = getPractitionerProfilePath(session.practitioner);
  const practitionerName = session.practitioner?.full_name_with_title || 'Praktisi Humind';

  return (
    <div className="min-h-[100dvh] bg-humind-surface/50 text-humind-ink flex flex-col">
      {/* Focused Calm Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-humind-neutral-200/80">
        <div className="max-w-[1360px] mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          {/* Left: Back + Practitioner Info */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/my-schedules"
              className="w-9 h-9 rounded-full bg-humind-surface hover:bg-humind-primary-50 text-humind-ink hover:text-humind-cobalt flex items-center justify-center shrink-0 transition-colors"
              aria-label="Kembali ke Jadwal Saya"
            >
              <ArrowLeft weight="bold" className="w-4 h-4" aria-hidden="true" />
            </Link>

            {session.practitioner?.avatar_url ? (
              <img
                src={session.practitioner.avatar_url}
                alt={practitionerName}
                className="w-10 h-10 rounded-2xl object-cover object-top ring-1 ring-humind-ink/10 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-2xl bg-humind-primary-50 text-humind-cobalt ring-1 ring-humind-primary-100 flex items-center justify-center text-xs font-bold shrink-0">
                {session.practitioner?.initials || 'PR'}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-sans text-sm sm:text-base font-semibold text-humind-ink truncate">
                  {practitionerName}
                </h1>
                <Badge variant={statusMeta.variant} size="sm">
                  {statusMeta.label}
                </Badge>
              </div>
              <p className="text-[11px] text-humind-neutral-500 truncate mt-0.5 tabular-nums-clean">
                {session.practitioner?.clinical_role} · Sesi {session.session_number}/{session.total_sessions} ·{' '}
                {session.start_time}–{session.end_time} WIB
              </p>
            </div>
          </div>

          {/* Right: Synced 50m Timer + Method + Encryption + Real-time status */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {!isClosed && (hasTimerSynced || session.session_status === 'ongoing') && (
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold tabular-nums-clean ${
                  syncedRemainingSeconds === 0
                    ? 'bg-humind-neutral-100 border-humind-neutral-200 text-humind-neutral-600'
                    : syncedRemainingSeconds <= 5 * 60
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : syncedRemainingSeconds <= 10 * 60
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-humind-surface border-humind-neutral-200 text-humind-ink'
                }`}
                title="Sisa waktu sesi 50 menit (tersinkron dengan praktisi)"
              >
                <Clock weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                <span>{formatCountdown(syncedRemainingSeconds)}</span>
                {isSyncedTimerRunning && (
                  <span className="w-1.5 h-1.5 rounded-full bg-humind-cobalt animate-pulse" aria-hidden="true" />
                )}
              </div>
            )}
            <Badge variant="primary" size="sm" icon={MethodIcon}>
              {methodMeta.label}
            </Badge>
            <button
              type="button"
              onClick={handleToggleSoundMute}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-humind-surface hover:bg-humind-primary-50 text-humind-neutral-600 hover:text-humind-cobalt border border-humind-neutral-200/80 text-[11px] font-semibold transition-colors"
              title={soundMuted ? 'Aktifkan suara notifikasi lembut' : 'Bisukan suara notifikasi'}
              aria-label={soundMuted ? 'Aktifkan suara notifikasi' : 'Bisukan suara notifikasi'}
            >
              {soundMuted ? (
                <SpeakerSlash weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <SpeakerHigh weight="bold" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
              )}
              <span className="hidden md:inline">{soundMuted ? 'Senyap' : 'Suara'}</span>
            </button>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-humind-neutral-500">
              <LockSimple weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
              <span>Terenkripsi</span>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                socketStatus === 'connected'
                  ? 'bg-humind-wellness-50 text-humind-wellness-700'
                  : 'bg-humind-surface text-humind-neutral-500'
              }`}
              title={
                socketStatus === 'connected'
                  ? 'Chat real-time terhubung'
                  : 'Menyambungkan ulang ke chat real-time (sinkronisasi cadangan aktif)'
              }
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  socketStatus === 'connected'
                    ? 'bg-humind-wellness-500'
                    : socketStatus === 'connecting'
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-humind-neutral-400'
                }`}
                aria-hidden="true"
              />
              <span>
                {socketStatus === 'connected'
                  ? 'Live'
                  : socketStatus === 'connecting'
                    ? 'Menghubungkan'
                    : 'Sinkron cadangan'}
              </span>
            </span>
          </div>
        </div>

        {/* Soft Reminder Banner (Menit ke-40 / ke-45 tersinkron) */}
        {!isClosed && hasTimerSynced && syncedRemainingSeconds > 0 && syncedRemainingSeconds <= 10 * 60 && (
          <div
            className={`px-4 sm:px-6 py-2 text-xs font-semibold text-center border-t ${
              syncedRemainingSeconds <= 5 * 60
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {syncedRemainingSeconds <= 5 * 60
              ? 'Sisa 5 menit — kamu bisa mulai menyepakati langkah kecil pasca-sesi bersama praktisimu.'
              : 'Sisa 10 menit — waktu sesi perlahan memasuki tahap penutupan yang tenang.'}
          </div>
        )}

        {/* Status Banner for Closed Sessions */}
        {isClosed && (
          <div className="px-4 sm:px-6 py-2 text-xs font-medium text-center border-t bg-humind-primary-50/70 text-humind-ink border-humind-primary-100">
            {session.session_status === 'completed'
              ? 'Sesi ini telah selesai. Kamu tetap bisa membaca riwayat pesan dan rangkuman pasca-sesi.'
              : session.session_status === 'no_show'
                ? 'Sesi ini tercatat tidak hadir (No-Show).'
                : 'Sesi ini tidak lagi aktif untuk pengiriman pesan.'}
          </div>
        )}
      </header>

      {/* Main Content Grid */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto p-3 sm:p-6 pb-[calc(1rem+env(safe-area-inset-bottom))] grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left/Primary Column: Crisis Card (if active) + Call Panel (if call/video) + Chat */}
        <section className="lg:col-span-8 flex flex-col gap-4 min-w-0">
          {/* Pinned Crisis Referral Card (stays visible without ending session) */}
          {session.is_crisis_alert && (
            <div
              role="alert"
              className="rounded-[24px] bg-humind-crisis-50 border border-humind-crisis-200 p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-humind-crisis-700">
                  <PhoneCall weight="fill" className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Kartu Rujukan Darurat dari Praktisimu</span>
                </div>
                <span className="text-[11px] font-medium text-humind-crisis-700">
                  Kamu tidak sendiri — ruang sesi tetap terbuka
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                {EMERGENCY_HOTLINES.map((h) => (
                  <a
                    key={h.id}
                    href={`tel:${h.tel}`}
                    className="p-2.5 rounded-xl bg-white border border-humind-crisis-200/80 hover:border-humind-crisis-400 transition-colors text-[11px] block"
                  >
                    <p className="font-semibold text-humind-ink truncate">{h.name}</p>
                    <p className="font-bold text-humind-crisis-600 tabular-nums-clean mt-0.5">
                      {h.displayNumber}
                    </p>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* LiveKit 2-Way Video / Voice Stage */}
          {hasCallMethod && !isClosed && (
            <LiveKitCallStage
              sessionId={session.id}
              counselingMethod={session.counseling_method}
              isClosed={isClosed}
              localRole="client"
              localLabel={session.client_display_name || 'Kamu'}
              remoteLabel={practitionerName}
              remoteAvatarUrl={session.practitioner?.avatar_url || null}
              remoteIsAnonymous={false}
              allowScreenShare={false}
              audioFallbackMode={audioFallbackMode}
              onToggleAudioFallback={() => setAudioFallbackMode((prev) => !prev)}
              onDataChannelReady={(fn) => {
                publishDataRef.current = fn;
                if (fn) sendReadReceipt(true);
              }}
              onRemoteDataEvent={handleRemoteDataEvent}
              onRemoteParticipantJoined={() => {
                playParticipantJoinChime();
                sendReadReceipt(true);
              }}
              messages={messages}
              onSendChat={sendTextMessage}
              onTypingInput={emitTypingStatus}
              peerTypingName={peerTypingName}
              peerReadUpToIso={psyReadUpToIso}
              latestPeerMessageIso={latestPsyMsgIso}
              fullscreenUnreadCount={fsUnreadCount}
              onFullscreenChatOpened={() => {
                setFsUnreadCount(0);
                sendReadReceipt(true);
              }}
            />
          )}

          {/* Encrypted Real-time Chat Container */}
          <div
            className={`bg-white rounded-[24px] sm:rounded-[26px] border border-humind-neutral-200/80 shadow-soft flex flex-col overflow-hidden ${
              hasCallMethod && !isClosed
                ? 'min-h-[300px] max-h-[420px] sm:max-h-[460px]'
                : 'h-[64dvh] sm:h-[calc(100dvh-210px)] min-h-[380px] max-h-[680px]'
            }`}
          >
            <div className="px-5 py-3.5 border-b border-humind-neutral-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ChatCircleText weight="duotone" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
                <h2 className="font-sans text-sm font-semibold text-humind-ink">
                  Ruang Pesan Terenkripsi
                </h2>
              </div>
              <span className="text-[11px] text-humind-neutral-500">
                Durasi sesi {session.duration_minutes} menit
              </span>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-humind-surface/40">
              {messages.length > 0 ? (
                messages.map((msg) => {
                  if (msg.sender_role === 'system') {
                    return (
                      <div key={msg.id} className="text-center">
                        <span className="inline-block px-3 py-1 rounded-full bg-white border border-humind-neutral-200/70 text-[11px] text-humind-neutral-500">
                          {msg.body}
                        </span>
                      </div>
                    );
                  }

                  if (msg.sender_role === 'crisis_card') {
                    return (
                      <div
                        key={msg.id}
                        className="p-3.5 rounded-2xl bg-humind-crisis-50 border border-humind-crisis-200 text-xs text-humind-crisis-700 space-y-1"
                      >
                        <p className="font-bold flex items-center gap-1.5">
                          <ShieldWarning weight="fill" className="w-4 h-4 shrink-0" />
                          <span>Kartu Rujukan Krisis Darurat</span>
                        </p>
                        <p className="leading-relaxed">{msg.body}</p>
                      </div>
                    );
                  }

                  const isMe = msg.sender_role === 'client';
                  const isRead = isMe
                    ? isMessageReadByPeer(msg, {
                        peerReadUpToIso: psyReadUpToIso,
                        latestPeerMessageIso: latestPsyMsgIso,
                      })
                    : false;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                          isMe
                            ? 'bg-humind-cobalt text-white rounded-br-md'
                            : 'bg-white text-humind-ink border border-humind-neutral-200/80 rounded-bl-md'
                        }`}
                      >
                        <p>{msg.body}</p>
                      </div>
                      <span className="text-[10px] text-humind-neutral-400 mt-1 px-1 inline-flex items-center tabular-nums-clean">
                        <span>
                          {isMe ? session.client_display_name || 'Kamu' : practitionerName} ·{' '}
                          {formatMessageTime(msg.sent_at)}
                        </span>
                        {isMe && <MessageReadTicks isRead={isRead} />}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="py-12 px-4 text-center space-y-2">
                  <div className="w-11 h-11 mx-auto rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
                    <ChatCircleText weight="duotone" className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-humind-ink">
                    Ruang amanmu sudah siap.
                  </p>
                  <p className="text-xs text-humind-neutral-500 max-w-sm mx-auto leading-relaxed">
                    {isClosed
                      ? 'Tidak ada pesan teks pada sesi ini.'
                      : `Sapa ${practitionerName} atau ceritakan hal yang paling ingin kamu bahas hari ini.`}
                  </p>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {peerTypingName && <TypingIndicatorBanner peerName={peerTypingName} />}

            {sendError && (
              <div
                role="alert"
                className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-xs font-medium text-rose-700"
              >
                {sendError}
              </div>
            )}

            {/* Message Composer */}
            <form
              onSubmit={handleSendChat}
              className="p-3 sm:p-4 bg-white border-t border-humind-neutral-100 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => {
                  setChatInput(e.target.value);
                  emitTypingStatus(e.target.value);
                  if (sendError) setSendError('');
                }}
                disabled={isClosed || isSending}
                placeholder={
                  isClosed
                    ? 'Sesi telah selesai.'
                    : `Tulis pesan untuk ${practitionerName}...`
                }
                className="flex-1 min-w-0 px-4 py-2.5 rounded-full border border-humind-neutral-200 text-base sm:text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt disabled:bg-humind-surface"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                iconLeft={PaperPlaneTilt}
                disabled={isClosed || isSending || !chatInput.trim()}
              >
                {isSending ? 'Mengirim...' : 'Kirim'}
              </Button>
            </form>
          </div>
        </section>

        {/* Right Column: Session Info, Privacy Mode, DASS-21 / Summary, Calm Tools */}
        <aside className="lg:col-span-4 space-y-4">
          {/* Privacy & Identity Card */}
          <div className="bg-white rounded-[24px] border border-humind-neutral-200/80 p-5 space-y-3">
            <div className="flex items-center gap-2">
              {isAnon ? (
                <EyeSlash weight="fill" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
              ) : (
                <User weight="fill" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
              )}
              <h2 className="font-sans text-sm font-semibold text-humind-ink">
                Identitas di Ruang Sesi
              </h2>
            </div>
            <div className="rounded-2xl bg-humind-surface/70 px-3.5 py-3 space-y-1">
              <p className="text-xs font-semibold text-humind-ink">
                {isAnon ? 'Mode Curhat Anonim Aktif' : 'Mode Nama Asli'}
              </p>
              <p className="text-xs text-humind-neutral-600 leading-relaxed">
                Praktisi melihatmu sebagai{' '}
                <strong className="text-humind-ink">{session.client_display_name || 'Kamu'}</strong>.
                Percakapan dilindungi enkripsi AES-256-GCM.
              </p>
            </div>
          </div>

          {/* Session Details Card */}
          <div className="bg-white rounded-[24px] border border-humind-neutral-200/80 p-5 space-y-3.5">
            <h2 className="font-sans text-sm font-semibold text-humind-ink">
              Detail Sesi
            </h2>
            <dl className="space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-humind-neutral-500 inline-flex items-center gap-1.5">
                  <CalendarBlank weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" />
                  <span>Tanggal</span>
                </dt>
                <dd className="font-semibold text-humind-ink text-right">
                  {formatSessionDate(session.scheduled_date)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-humind-neutral-500 inline-flex items-center gap-1.5">
                  <Clock weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" />
                  <span>Jadwal</span>
                </dt>
                <dd className="font-semibold text-humind-ink text-right tabular-nums-clean">
                  {session.start_time}–{session.end_time} WIB
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-humind-neutral-500">Kode Order</dt>
                <dd className="font-semibold text-humind-ink tabular-nums-clean">
                  {session.order_number || '-'}
                </dd>
              </div>
            </dl>
            <div className="pt-2 border-t border-humind-neutral-100">
              <Link
                to={profilePath}
                className="inline-flex items-center gap-1 text-xs font-semibold text-humind-cobalt hover:underline"
              >
                <span>Lihat profil {session.practitioner?.clinical_role}</span>
                <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* DASS-21 Shortcut (khusus Psikolog, sebelum selesai) */}
          {isPsychologistSession && !isClosed && (
            <div
              className={`rounded-[24px] p-5 border space-y-2.5 ${
                dassSubmitted
                  ? 'bg-humind-wellness-50/70 border-humind-wellness-100'
                  : 'bg-humind-primary-50/70 border-humind-primary-100'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-humind-ink">
                <ClipboardText
                  weight="fill"
                  className={`w-4 h-4 ${
                    dassSubmitted ? 'text-humind-wellness-700' : 'text-humind-cobalt'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {dassSubmitted ? 'DASS-21 Pra-Sesi Terkirim' : 'Inventori Pra-Sesi (DASS-21)'}
                </span>
              </div>
              <p className="text-xs text-humind-neutral-600 leading-relaxed">
                {dassSubmitted
                  ? 'Jawabanmu sudah diterima secara rahasia oleh psikologmu.'
                  : 'Jika belum sempat mengisi, kamu bisa melengkapinya agar psikolog lebih memahami kondisimu.'}
              </p>
              {dassSubmitted ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-humind-wellness-700">
                  <CheckCircle weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sudah terisi</span>
                </span>
              ) : (
                <Link
                  to={`/persiapan-sesi/${session.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt hover:underline"
                >
                  <span>Isi DASS-21 sekarang</span>
                  <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}

          {/* Post-Session Summary (if available) */}
          {summary && (
            <div className="bg-white rounded-[24px] border border-humind-primary-100 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-humind-cobalt">
                <NotePencil weight="fill" className="w-4 h-4" aria-hidden="true" />
                <span>Rangkuman Pasca-Sesi</span>
              </div>
              <div className="space-y-2 text-xs text-humind-neutral-700 leading-relaxed">
                <div>
                  <p className="font-semibold text-humind-ink">Poin Utama</p>
                  <p className="mt-0.5">{summary.key_takeaways}</p>
                </div>
                <div>
                  <p className="font-semibold text-humind-ink">Rencana Aksi</p>
                  <p className="mt-0.5">{summary.action_plan}</p>
                </div>
                {summary.coping_homework && (
                  <div>
                    <p className="font-semibold text-humind-ink">Latihan Mandiri</p>
                    <p className="mt-0.5">{summary.coping_homework}</p>
                  </div>
                )}
              </div>
              <div className="pt-2 border-t border-humind-neutral-100 space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-humind-surface hover:bg-humind-primary-50 text-humind-ink hover:text-humind-cobalt border border-humind-neutral-200/80 text-[11px] font-semibold transition-colors"
                  >
                    <Copy weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copiedSummary ? 'Tersalin!' : 'Salin'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadSummaryTxt({ session, summary })}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-humind-surface hover:bg-humind-primary-50 text-humind-ink hover:text-humind-cobalt border border-humind-neutral-200/80 text-[11px] font-semibold transition-colors"
                  >
                    <DownloadSimple weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>.txt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => printSummaryPdf({ session, summary })}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-humind-primary-50 hover:bg-humind-cobalt text-humind-cobalt hover:text-white text-[11px] font-semibold transition-colors"
                  >
                    <Printer weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Cetak / PDF</span>
                  </button>
                </div>

                <Link to="/my-schedules" className="inline-block">
                  <ActionPill tone="ink" size="sm">
                    Beri Ulasan di Jadwal Saya
                  </ActionPill>
                </Link>
              </div>
            </div>
          )}

          {/* Calm Footer / Grounding Shortcut */}
          <div className="rounded-[24px] bg-white border border-humind-neutral-200/80 p-4 flex items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-humind-neutral-500">
              <ShieldCheck weight="fill" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
              <span>Ruang Aman Humind</span>
            </span>
            <Link
              to="/self-care/latihan-napas"
              className="font-semibold text-humind-cobalt hover:underline whitespace-nowrap"
            >
              Latihan napas 60s
            </Link>
          </div>
        </aside>
      </main>
    </div>
  );
}
