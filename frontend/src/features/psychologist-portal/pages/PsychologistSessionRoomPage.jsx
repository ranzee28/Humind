import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Clock,
  Play,
  Pause,
  EyeSlash,
  User,
  LockSimple,
  VideoCamera,
  Phone,
  ChatCircleText,
  PaperPlaneTilt,
  ShieldWarning,
  PhoneCall,
  CheckCircle,
  UserMinus,
  NotePencil,
  ClipboardText,
  ClockCounterClockwise,
  X,
  DotsSixVertical,
  CaretDown,
  CaretUp,
  SpeakerHigh,
  SpeakerSlash,
} from '@phosphor-icons/react';
import Button from '../../../components/common/Button';
import Badge from '../../../components/common/Badge';
import LiveKitCallStage from '../../../components/counseling/LiveKitCallStage';
import {
  MessageReadTicks,
  TypingIndicatorBanner,
  getLatestPeerMessageIso,
  isMessageReadByPeer,
} from '../../../components/counseling/ChatDeliveryStatus';
import Dass21PsychologistCard from '../components/Dass21PsychologistCard';
import { findDass21ForPortalSession } from '../../../utils/dass21';
import {
  usePsychologistPortal,
  formatIndonesianDate,
} from '../context/PsychologistPortalContext';
import { COUNSELING_DURATION_MINUTES } from '../../../data/specialties';
import { EMERGENCY_HOTLINES } from '../../../components/layout/EmergencyBanner';
import { subscribeToSessionRoom } from '../../../lib/socketClient';
import {
  isRoomSoundMuted,
  setRoomSoundMuted,
  playMessageChime,
  playParticipantJoinChime,
} from '../../../utils/calmAudio';

const EASE_HUMIND = [0.22, 1, 0.36, 1];
const TOTAL_SESSION_SECONDS = COUNSELING_DURATION_MINUTES * 60; // 3000s (50m)
const SPLIT_STORAGE_KEY = 'humind_room_split_ratio_v1';
const DEFAULT_LEFT_PCT = 58;
const MIN_LEFT_PCT = 38;
const MAX_LEFT_PCT = 72;

const METHOD_META = {
  chat: { icon: ChatCircleText, label: 'Chat', fullLabel: 'Chat Teks Terenkripsi' },
  call: { icon: Phone, label: 'Voice', fullLabel: 'Voice Call Terenkripsi' },
  video: { icon: VideoCamera, label: 'Video', fullLabel: 'Video Call Terenkripsi' },
};

const RISK_OPTIONS = [
  { id: 'low', label: 'Rendah (Stabil)', tone: 'bg-humind-wellness-50 text-humind-wellness-700 border-humind-wellness-100' },
  { id: 'moderate', label: 'Sedang (Perlu Pantauan)', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'high', label: 'Tinggi (Risiko Krisis)', tone: 'bg-humind-crisis-50 text-humind-crisis-700 border-humind-crisis-200' },
];

function formatCountdown(seconds) {
  const safe = Math.max(0, seconds);
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function formatMessageTime(isoString) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export default function PsychologistSessionRoomPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const {
    profile,
    isCounselor,
    sessions,
    getPreviousSessionsForClient,
    loadSessionWorkspace,
    markSessionOngoing,
    markSessionCompleted,
    markSessionNoShow,
    savePrivateClinicalNote,
    sendSessionMessage,
    triggerCrisisAlert,
    applyIncomingSessionMessage,
    applyIncomingCrisisAlert,
    applyIncomingSessionStatus,
  } = usePsychologistPortal();

  const session = sessions.find((s) => s.id === sessionId) || null;
  const previousSessions = getPreviousSessionsForClient(session);
  const dassSubmission = null;
  const [socketStatus, setSocketStatus] = useState('connecting');

  useEffect(() => {
    if (!sessionId) return undefined;
    loadSessionWorkspace(sessionId);

    const unsubscribe = subscribeToSessionRoom(sessionId, {
      onMessage: (msg) => applyIncomingSessionMessage(sessionId, msg),
      onCrisisAlert: (payload) => applyIncomingCrisisAlert(sessionId, payload),
      onSessionStatus: (payload) => applyIncomingSessionStatus(sessionId, payload),
      onConnectionChange: (status, meta) => {
        setSocketStatus(status);
        if (status === 'connected' && meta?.isReconnect) {
          loadSessionWorkspace(sessionId);
        }
      },
    });

    return () => unsubscribe();
  }, [
    sessionId,
    loadSessionWorkspace,
    applyIncomingSessionMessage,
    applyIncomingCrisisAlert,
    applyIncomingSessionStatus,
  ]);

  // Fallback polling ringan hanya saat Socket.IO sedang tidak terhubung
  useEffect(() => {
    if (!sessionId || socketStatus === 'connected') return undefined;
    const interval = window.setInterval(() => {
      loadSessionWorkspace(sessionId);
    }, 15000);
    return () => window.clearInterval(interval);
  }, [sessionId, socketStatus, loadSessionWorkspace]);

  // 50-minute deterministic timer state
  const [remainingSeconds, setRemainingSeconds] = useState(TOTAL_SESSION_SECONDS);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Media layout fallback state (device capture handled inside CallStagePanel)
  const [audioFallbackMode, setAudioFallbackMode] = useState(false);

  // Encrypted chat composer + minimize & unread notification state
  const [chatInput, setChatInput] = useState('');
  const [isChatMinimized, setIsChatMinimized] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [incomingPreviewToast, setIncomingPreviewToast] = useState(null);
  const [peerTypingName, setPeerTypingName] = useState('');
  const [clientReadUpToIso, setClientReadUpToIso] = useState(null);
  const [soundMuted, setSoundMuted] = useState(() => isRoomSoundMuted());
  const prevMsgCountRef = useRef((session?.messages || []).length);
  const chatEndRef = useRef(null);
  const publishDataRef = useRef(null);
  const typingTimerRef = useRef(null);
  const lastTypingSentRef = useRef(0);
  const peerTypingTimeoutRef = useRef(null);
  const lastAckedClientMsgIsoRef = useRef(null);
  const timerStateRef = useRef({ remainingSeconds: TOTAL_SESSION_SECONDS, isTimerRunning: false });

  // Resizable Split Pane (Left Media+Chat vs Right Clinical Notes)
  const splitContainerRef = useRef(null);
  const [leftWidthPct, setLeftWidthPct] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(SPLIT_STORAGE_KEY));
      if (!Number.isNaN(saved) && saved >= MIN_LEFT_PCT && saved <= MAX_LEFT_PCT) {
        return saved;
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_LEFT_PCT;
  });
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);

  // Persist user preferred split width
  useEffect(() => {
    try {
      localStorage.setItem(SPLIT_STORAGE_KEY, String(Math.round(leftWidthPct * 10) / 10));
    } catch {
      // Ignore storage error
    }
  }, [leftWidthPct]);

  // Global pointer listeners during active split drag
  useEffect(() => {
    if (!isDraggingSplit) return undefined;

    const handlePointerMove = (e) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPct = ((e.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.max(MIN_LEFT_PCT, Math.min(MAX_LEFT_PCT, rawPct));
      setLeftWidthPct(clamped);
    };

    const handlePointerUp = () => {
      setIsDraggingSplit(false);
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDraggingSplit]);

  const handleDividerKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setLeftWidthPct((prev) => Math.max(MIN_LEFT_PCT, prev - 2));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setLeftWidthPct((prev) => Math.min(MAX_LEFT_PCT, prev + 2));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setLeftWidthPct(MIN_LEFT_PCT);
    } else if (e.key === 'End') {
      e.preventDefault();
      setLeftWidthPct(MAX_LEFT_PCT);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setLeftWidthPct(DEFAULT_LEFT_PCT);
    }
  };

  // Right Clinical Panel Tabs: 'private_note' | 'history'
  const [sideTab, setSideTab] = useState('private_note');
  const [observation, setObservation] = useState('');
  const [clinicalHypothesis, setClinicalHypothesis] = useState('');
  const [riskLevel, setRiskLevel] = useState('low');
  const [nextSessionFocus, setNextSessionFocus] = useState('');
  const [noteSavedToast, setNoteSavedToast] = useState('');

  // Safety Confirmation Modals
  const [showCrisisModal, setShowCrisisModal] = useState(false);
  const [showNoShowModal, setShowNoShowModal] = useState(false);
  const [noShowReason, setNoShowReason] = useState(
    'Klien belum hadir setelah menunggu 15 menit dan sudah dikirim pesan pengingat.'
  );
  const [showEndModal, setShowEndModal] = useState(false);

  // Hydrate private note & chat unread state when session changes
  useEffect(() => {
    if (!session) return;
    const note = session.private_clinical_note || {};
    setObservation(note.observation || '');
    setClinicalHypothesis(note.clinical_hypothesis || '');
    setRiskLevel(note.risk_level || 'low');
    setNextSessionFocus(note.next_session_focus || '');
    prevMsgCountRef.current = (session.messages || []).length;
    setUnreadCount(0);
    setIncomingPreviewToast(null);
    setIsChatMinimized(false);
  }, [session?.id]);

  // Mark session ongoing once psychologist starts timer
  useEffect(() => {
    if (!session || !isTimerRunning) return;
    if (session.session_status === 'scheduled') {
      markSessionOngoing(session.id);
    }
  }, [isTimerRunning, session?.id, session?.session_status]);

  // Countdown tick
  useEffect(() => {
    if (!isTimerRunning) return undefined;
    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsTimerRunning(false);
          if (session && session.session_status !== 'completed') {
            markSessionCompleted(session.id);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning, session?.id, session?.session_status]);

  // Keep latest timer values in ref for instant sync on participant join
  useEffect(() => {
    timerStateRef.current = { remainingSeconds, isTimerRunning };
  }, [remainingSeconds, isTimerRunning]);

  const broadcastTimerSync = useCallback((secs, running) => {
    publishDataRef.current?.({
      type: 'timer:sync',
      remainingSeconds: secs,
      isRunning: running,
      sentAt: Date.now(),
    });
  }, []);

  // Broadcast timer state saat toggle start/pause atau tiap 5 detik saat berjalan
  useEffect(() => {
    broadcastTimerSync(remainingSeconds, isTimerRunning);
  }, [isTimerRunning, broadcastTimerSync]);

  useEffect(() => {
    if (!isTimerRunning) return;
    if (remainingSeconds % 5 === 0 || remainingSeconds <= 5) {
      broadcastTimerSync(remainingSeconds, true);
    }
  }, [remainingSeconds, isTimerRunning, broadcastTimerSync]);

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
          senderRole: 'psychologist',
          senderName: profile?.full_name_with_title || 'Psikolog',
        });
        return;
      }

      const now = Date.now();
      if (now - lastTypingSentRef.current > 1800) {
        lastTypingSentRef.current = now;
        publishDataRef.current?.({
          type: 'chat:typing',
          isTyping: true,
          senderRole: 'psychologist',
          senderName: profile?.full_name_with_title || 'Psikolog',
        });
      }

      typingTimerRef.current = setTimeout(() => {
        lastTypingSentRef.current = 0;
        publishDataRef.current?.({
          type: 'chat:typing',
          isTyping: false,
          senderRole: 'psychologist',
          senderName: profile?.full_name_with_title || 'Psikolog',
        });
      }, 2500);
    },
    [profile?.full_name_with_title]
  );

  // Terima event Data Channel dari klien (typing & read receipt)
  const handleRemoteDataEvent = useCallback(
    (evt) => {
      if (!evt || typeof evt !== 'object') return;
      if (evt.type === 'chat:typing' && evt.senderRole === 'client') {
        if (peerTypingTimeoutRef.current) {
          clearTimeout(peerTypingTimeoutRef.current);
          peerTypingTimeoutRef.current = null;
        }
        if (evt.isTyping) {
          setPeerTypingName(evt.senderName || session?.client_display_name || 'Klien');
          peerTypingTimeoutRef.current = setTimeout(() => {
            setPeerTypingName('');
          }, 4000);
        } else {
          setPeerTypingName('');
        }
      } else if (evt.type === 'chat:read' && evt.readerRole === 'client' && evt.readUpToIso) {
        setClientReadUpToIso((prev) => {
          if (!prev) return evt.readUpToIso;
          return new Date(evt.readUpToIso).getTime() > new Date(prev).getTime()
            ? evt.readUpToIso
            : prev;
        });
      }
    },
    [session?.client_display_name]
  );

  const latestClientMsgIso = getLatestPeerMessageIso(session?.messages || [], 'client');

  // Kirim read receipt otomatis saat chat terbuka & ada pesan klien
  const sendReadReceipt = useCallback(
    (force = false) => {
      if (!latestClientMsgIso) return;
      if (!force && lastAckedClientMsgIsoRef.current === latestClientMsgIso) return;
      const sent = publishDataRef.current?.({
        type: 'chat:read',
        readUpToIso: latestClientMsgIso,
        readerRole: 'psychologist',
      });
      if (sent) {
        lastAckedClientMsgIsoRef.current = latestClientMsgIso;
      }
    },
    [latestClientMsgIso]
  );

  useEffect(() => {
    if (!isChatMinimized && latestClientMsgIso) {
      sendReadReceipt(false);
    }
  }, [isChatMinimized, latestClientMsgIso, sendReadReceipt]);

  const handleRemoteJoined = useCallback(() => {
    playParticipantJoinChime();
    const { remainingSeconds: secs, isTimerRunning: running } = timerStateRef.current;
    broadcastTimerSync(secs, running);
    if (!isChatMinimized) {
      sendReadReceipt(true);
    }
  }, [broadcastTimerSync, isChatMinimized, sendReadReceipt]);

  const handleToggleSoundMute = () => {
    setSoundMuted((prev) => {
      const next = !prev;
      setRoomSoundMuted(next);
      return next;
    });
  };

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (peerTypingTimeoutRef.current) clearTimeout(peerTypingTimeoutRef.current);
    };
  }, []);

  // Scroll chat to newest message & track unread incoming messages when minimized
  useEffect(() => {
    const msgs = session?.messages || [];
    const prevCount = prevMsgCountRef.current;

    if (msgs.length > prevCount) {
      const added = msgs.slice(prevCount);
      const newClientMessages = added.filter((m) => m.sender_role === 'client');

      if (newClientMessages.length > 0 && prevCount > 0) {
        playMessageChime();
      }

      if (isChatMinimized && newClientMessages.length > 0) {
        const latest = newClientMessages[newClientMessages.length - 1];
        setUnreadCount((count) => count + newClientMessages.length);
        setIncomingPreviewToast({
          id: latest.id,
          body: latest.body,
          sent_at: latest.sent_at,
        });
      }
    }

    prevMsgCountRef.current = msgs.length;

    if (!isChatMinimized) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [session?.messages?.length, isChatMinimized]);

  // Auto-dismiss incoming toast after 5 seconds (unread badge stays until opened)
  useEffect(() => {
    if (!incomingPreviewToast) return undefined;
    const timer = setTimeout(() => {
      setIncomingPreviewToast(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [incomingPreviewToast]);

  const handleToggleMinimizeChat = () => {
    setIsChatMinimized((prev) => {
      const next = !prev;
      if (!next) {
        setUnreadCount(0);
        setIncomingPreviewToast(null);
      }
      return next;
    });
  };

  const handleOpenChatFromNotif = () => {
    setIsChatMinimized(false);
    setUnreadCount(0);
    setIncomingPreviewToast(null);
  };

  if (!session) {
    return (
      <div className="min-h-[100dvh] bg-humind-surface flex items-center justify-center p-6">
        <div className="bg-white rounded-[28px] p-8 max-w-md w-full text-center border border-humind-neutral-200/80 shadow-soft space-y-4">
          <h1 className="font-display text-2xl font-semibold text-humind-ink">
            Ruang sesi tidak ditemukan
          </h1>
          <p className="text-sm text-humind-neutral-600">
            Sesi yang Anda cari tidak tersedia pada akun praktisi saat ini.
          </p>
          <Link to="/psychologist/sessions">
            <Button variant="ink" size="md">
              Kembali ke Daftar Sesi
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const isAnon = session.identity_mode === 'anonymous';
  const isCompleted = session.session_status === 'completed';
  const isNoShow = session.session_status === 'no_show';
  const isClosed = isCompleted || isNoShow;
  const hasCallStage =
    session.counseling_method === 'video' || session.counseling_method === 'call';
  const chatCollapsed = hasCallStage && isChatMinimized;
  const latestMessage =
    (session.messages || [])[(session.messages || []).length - 1] || null;
  const method = METHOD_META[session.counseling_method] || METHOD_META.chat;
  const MethodIcon = method.icon;

  // PRD 5.5 Soft Reminders: Minute 40 (<= 600s) and Minute 45 (<= 300s)
  const isMinute45Warning = remainingSeconds > 0 && remainingSeconds <= 5 * 60;
  const isMinute40Warning =
    remainingSeconds > 5 * 60 && remainingSeconds <= 10 * 60;

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || isClosed) return;
    await sendSessionMessage(session.id, chatInput);
    setChatInput('');
    emitTypingStatus('');
  };

  const handleSendChatFromFullscreen = async (text) => {
    if (!text?.trim() || isClosed) return false;
    const res = await sendSessionMessage(session.id, text);
    emitTypingStatus('');
    return res?.ok !== false;
  };

  const handleSavePrivateNote = (e) => {
    e.preventDefault();
    savePrivateClinicalNote(session.id, {
      observation,
      clinical_hypothesis: clinicalHypothesis,
      risk_level: riskLevel,
      next_session_focus: nextSessionFocus,
    });
    setNoteSavedToast('Catatan klinis privat tersimpan (terenkripsi, hanya Anda).');
    setTimeout(() => setNoteSavedToast(''), 2500);
  };

  const handleConfirmCrisis = () => {
    triggerCrisisAlert(session.id);
    setRiskLevel('high');
    savePrivateClinicalNote(session.id, {
      observation,
      clinical_hypothesis: clinicalHypothesis,
      risk_level: 'high',
      next_session_focus: nextSessionFocus,
    });
    setShowCrisisModal(false);
  };

  const handleConfirmNoShow = () => {
    setIsTimerRunning(false);
    markSessionNoShow(session.id, noShowReason);
    setShowNoShowModal(false);
  };

  const handleConfirmEndSession = () => {
    setIsTimerRunning(false);
    savePrivateClinicalNote(session.id, {
      observation,
      clinical_hypothesis: clinicalHypothesis,
      risk_level: riskLevel,
      next_session_focus: nextSessionFocus,
    });
    markSessionCompleted(session.id);
    setShowEndModal(false);
    navigate(`/psychologist/summaries?session=${session.id}`);
  };

  return (
    <div className="min-h-[100dvh] bg-humind-surface/80 text-humind-ink flex flex-col">
      <div className="humind-grain-overlay" aria-hidden="true" />

      {/* Focused Clinical Room Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-humind-neutral-200/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Back + Client Identity */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/psychologist/sessions"
              className="w-9 h-9 rounded-full bg-humind-surface hover:bg-humind-primary-50 text-humind-ink flex items-center justify-center shrink-0 transition-colors"
              aria-label="Kembali ke daftar sesi"
            >
              <ArrowLeft weight="bold" className="w-4 h-4" />
            </Link>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-sans text-sm sm:text-base font-semibold text-humind-ink truncate">
                  {session.client_display_name}
                </h1>
                <Badge variant={isAnon ? 'ink' : 'default'} size="sm" icon={isAnon ? EyeSlash : User}>
                  {isAnon ? 'Mode Anonim' : 'Nama Asli'}
                </Badge>
                <Badge variant="primary" size="sm" icon={MethodIcon}>
                  {method.label}
                </Badge>
                <button
                  type="button"
                  onClick={handleToggleSoundMute}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-humind-surface hover:bg-humind-primary-50 text-humind-neutral-600 hover:text-humind-cobalt border border-humind-neutral-200/80 text-[11px] font-semibold transition-colors"
                  title={soundMuted ? 'Aktifkan suara notifikasi lembut' : 'Bisukan suara notifikasi'}
                  aria-label={soundMuted ? 'Aktifkan suara notifikasi' : 'Bisukan suara notifikasi'}
                >
                  {soundMuted ? (
                    <SpeakerSlash weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <SpeakerHigh weight="bold" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                  )}
                  <span className="hidden lg:inline">{soundMuted ? 'Senyap' : 'Suara'}</span>
                </button>
                <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-medium text-humind-neutral-500">
                  <LockSimple weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                  <span>Terenkripsi</span>
                </span>
                <span
                  className={`hidden md:inline-flex items-center gap-1 text-[11px] font-medium ${
                    socketStatus === 'connected'
                      ? 'text-humind-wellness-700'
                      : 'text-humind-neutral-500'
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
                          : 'bg-humind-neutral-300'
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
              <p className="text-[11px] text-humind-neutral-500 truncate mt-0.5">
                Sesi {session.session_number}/{session.total_sessions} ·{' '}
                {formatIndonesianDate(session.scheduled_date)} ·{' '}
                {session.start_time.replace(':', '.')}–{session.end_time.replace(':', '.')} WIB
              </p>
            </div>
          </div>

          {/* Center/Right: 50m Countdown + Crisis + Session Lifecycle Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Synchronized 50-Minute Timer */}
            <div
              className={`flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-full border text-xs font-semibold tabular-nums-clean ${
                remainingSeconds === 0
                  ? 'bg-humind-neutral-100 border-humind-neutral-200 text-humind-neutral-600'
                  : isMinute45Warning
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : isMinute40Warning
                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                      : 'bg-humind-surface border-humind-neutral-200 text-humind-ink'
              }`}
            >
              <Clock weight="duotone" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
              <span className="text-sm font-bold">{formatCountdown(remainingSeconds)}</span>
              {!isClosed && (
                <button
                  type="button"
                  onClick={() => setIsTimerRunning((prev) => !prev)}
                  className="px-2.5 py-1 rounded-full bg-humind-cobalt text-white hover:bg-humind-cobalt-dark text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  {isTimerRunning ? (
                    <>
                      <Pause weight="fill" className="w-3 h-3" />
                      <span>Jeda</span>
                    </>
                  ) : (
                    <>
                      <Play weight="fill" className="w-3 h-3" />
                      <span>Mulai</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* 2-Step Crisis Escalation Trigger */}
            {!isClosed && (
              <Button
                variant="crisis"
                size="sm"
                iconLeft={ShieldWarning}
                onClick={() => setShowCrisisModal(true)}
              >
                {session.is_crisis_alert ? 'Kartu Krisis Aktif' : 'Kirim Kartu Krisis'}
              </Button>
            )}

            {/* Mark No-Show */}
            {!isClosed && (
              <Button
                variant="outline"
                size="sm"
                iconLeft={UserMinus}
                onClick={() => setShowNoShowModal(true)}
              >
                No-Show
              </Button>
            )}

            {/* End Session & Proceed to Summary */}
            {!isClosed ? (
              <Button
                variant="ink"
                size="sm"
                iconLeft={CheckCircle}
                onClick={() => setShowEndModal(true)}
              >
                Akhiri Sesi
              </Button>
            ) : (
              <Link to={`/psychologist/summaries?session=${session.id}`}>
                <Button variant="primary" size="sm" iconLeft={NotePencil}>
                  Buka Rangkuman
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Soft Timer Reminder Banners (PRD 5.5: Menit 40 & Menit 45) */}
        {(isMinute40Warning || isMinute45Warning || remainingSeconds === 0 || isNoShow) && (
          <div
            className={`px-4 sm:px-6 py-2 text-xs font-semibold text-center border-t ${
              isNoShow
                ? 'bg-humind-neutral-100 text-humind-neutral-700 border-humind-neutral-200'
                : remainingSeconds === 0
                  ? 'bg-humind-cobalt text-white border-humind-cobalt'
                  : isMinute45Warning
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {isNoShow
              ? 'Sesi ini ditandai No-Show. Catatan privat tetap tersimpan di panel kanan.'
              : remainingSeconds === 0
                ? 'Waktu sesi 50 menit telah berakhir (Completed). Silakan lengkapi Rangkuman Pasca-Sesi untuk klien.'
                : isMinute45Warning
                  ? 'Pengingat Menit ke-45: Sisa 5 menit — bantu klien merangkum langkah kecil pasca-sesi.'
                  : 'Pengingat Menit ke-40: Sisa 10 menit — mulai arahkan percakapan menuju penutupan yang tenang.'}
          </div>
        )}
      </header>

      {/* Main Split Clinical Workspace (Resizable Left/Right on Desktop) */}
      <main
        ref={splitContainerRef}
        className={`flex-1 max-w-[1440px] w-full mx-auto p-4 sm:p-6 flex flex-col lg:flex-row gap-5 lg:gap-0 items-stretch ${
          isDraggingSplit ? 'select-none' : ''
        }`}
      >
        {/* Left Pane: Media Stage (Video/Voice) + Encrypted Chat + Pinned Crisis Card */}
        <section
          style={{ '--room-left-pct': `${leftWidthPct}%` }}
          className="w-full lg:w-[var(--room-left-pct)] lg:shrink-0 min-w-0 flex flex-col gap-4"
        >
          {/* Pinned Crisis Card (Stays visible without disconnecting the call!) */}
          {session.is_crisis_alert && (
            <div className="rounded-[22px] bg-humind-crisis-50 border border-humind-crisis-200 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-humind-crisis-700">
                  <PhoneCall weight="fill" className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Kartu Rujukan Krisis Tersemat di Layar Klien</span>
                </div>
                <span className="text-[11px] font-medium text-humind-crisis-700">
                  Sesi tetap aktif agar Anda dapat terus menenangkan klien
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {EMERGENCY_HOTLINES.map((h) => (
                  <div
                    key={h.id}
                    className="p-2.5 rounded-xl bg-white border border-humind-crisis-200/70 text-[11px]"
                  >
                    <p className="font-semibold text-humind-ink truncate">{h.name}</p>
                    <p className="font-bold text-humind-crisis-600 tabular-nums-clean mt-0.5">
                      {h.displayNumber}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LiveKit 2-Way Video / Voice Stage */}
          {hasCallStage && (
            <LiveKitCallStage
              sessionId={session.id}
              counselingMethod={session.counseling_method}
              isClosed={isClosed}
              localRole="psychologist"
              localLabel={profile?.full_name_with_title || 'Praktisi'}
              remoteLabel={session.client_display_name || 'Klien'}
              remoteIsAnonymous={isAnon}
              allowScreenShare
              chatCollapsed={chatCollapsed}
              audioFallbackMode={audioFallbackMode}
              onToggleAudioFallback={() => setAudioFallbackMode((prev) => !prev)}
              incomingPreviewToast={incomingPreviewToast}
              onDismissToast={() => setIncomingPreviewToast(null)}
              onOpenChatFromNotif={handleOpenChatFromNotif}
              onDataChannelReady={(fn) => {
                publishDataRef.current = fn;
                if (fn) {
                  const { remainingSeconds: secs, isTimerRunning: running } = timerStateRef.current;
                  fn({ type: 'timer:sync', remainingSeconds: secs, isRunning: running, sentAt: Date.now() });
                  if (!isChatMinimized) sendReadReceipt(true);
                }
              }}
              onRemoteDataEvent={handleRemoteDataEvent}
              onRemoteParticipantJoined={handleRemoteJoined}
              messages={session.messages || []}
              onSendChat={handleSendChatFromFullscreen}
              onTypingInput={emitTypingStatus}
              peerTypingName={peerTypingName}
              peerReadUpToIso={clientReadUpToIso}
              latestPeerMessageIso={latestClientMsgIso}
              fullscreenUnreadCount={unreadCount}
              onFullscreenChatOpened={() => {
                setUnreadCount(0);
                sendReadReceipt(true);
              }}
            />
          )}

          {/* Encrypted Chat Panel (Collapsible to compact notification bar during Video/Voice calls) */}
          {chatCollapsed ? (
            <div className="bg-white rounded-[22px] border border-humind-neutral-200/85 hover:border-humind-cobalt/40 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-sm transition-colors">
              <button
                type="button"
                onClick={handleOpenChatFromNotif}
                className="flex items-center gap-3 min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-xl"
              >
                <span className="relative w-10 h-10 rounded-xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center shrink-0">
                  <ChatCircleText weight="duotone" className="w-5 h-5" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-humind-crisis-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums-clean ring-2 ring-white">
                      +{unreadCount}
                    </span>
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-humind-ink">
                      Ruang Pesan Terenkripsi
                    </span>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-humind-cobalt text-white text-[10px] font-semibold tabular-nums-clean">
                        {unreadCount} pesan baru
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-humind-neutral-500 truncate mt-0.5">
                    {latestMessage
                      ? `${latestMessage.sender_role === 'client' ? session.client_display_name : latestMessage.sender_role === 'psychologist' ? 'Anda' : 'Sistem'}: ${latestMessage.body}`
                      : 'Klik untuk membuka ruang pesan terenkripsi'}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenChatFromNotif}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-humind-ink hover:bg-humind-cobalt text-white text-xs font-semibold transition-colors"
                >
                  <span>Buka Chat</span>
                  <CaretUp weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-[26px] border border-humind-neutral-200/80 flex-1 flex flex-col min-h-[340px] max-h-[540px] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-humind-neutral-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ChatCircleText weight="duotone" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
                  <h2 className="font-sans text-sm font-semibold text-humind-ink">
                    Ruang Pesan Terenkripsi
                  </h2>
                </div>

                {hasCallStage && (
                  <button
                    type="button"
                    onClick={handleToggleMinimizeChat}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-humind-primary-50 hover:bg-humind-cobalt text-humind-cobalt hover:text-white text-xs font-semibold transition-colors"
                    title="Perkecil ruang pesan agar tampilan call lebih lega"
                  >
                    <span>Perkecil</span>
                    <CaretDown weight="bold" className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-humind-surface/40">
                {(session.messages || []).length > 0 ? (
                  session.messages.map((msg) => {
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
                            <span>Kartu Rujukan Krisis Terkirim</span>
                          </p>
                          <p className="leading-relaxed">{msg.body}</p>
                        </div>
                      );
                    }

                    const isMe = msg.sender_role === 'psychologist';
                    const isRead = isMe
                      ? isMessageReadByPeer(msg, {
                          peerReadUpToIso: clientReadUpToIso,
                          latestPeerMessageIso: latestClientMsgIso,
                        })
                      : false;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                            isMe
                              ? 'bg-humind-cobalt text-white rounded-br-md'
                              : 'bg-white text-humind-ink border border-humind-neutral-200/80 rounded-bl-md'
                          }`}
                        >
                          <p>{msg.body}</p>
                        </div>
                        <span className="text-[10px] text-humind-neutral-400 mt-1 px-1 inline-flex items-center tabular-nums-clean">
                          <span>
                            {isMe ? 'Anda' : session.client_display_name} · {formatMessageTime(msg.sent_at)}
                          </span>
                          {isMe && <MessageReadTicks isRead={isRead} />}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-10 text-center text-xs text-humind-neutral-500">
                    Belum ada pesan. Sapa klien dengan hangat untuk memulai sesi 50 menit.
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {peerTypingName && <TypingIndicatorBanner peerName={peerTypingName} />}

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
                  }}
                  disabled={isClosed}
                  placeholder={
                    isClosed
                      ? 'Sesi telah ditutup.'
                      : `Tulis pesan untuk ${session.client_display_name}...`
                  }
                  className="flex-1 min-w-0 px-4 py-2.5 rounded-full border border-humind-neutral-200 text-base sm:text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt disabled:bg-humind-surface"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  iconLeft={PaperPlaneTilt}
                  disabled={isClosed || !chatInput.trim()}
                >
                  Kirim
                </Button>
              </form>
            </div>
          )}
        </section>

        {/* Draggable Split Handle (Desktop) */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Geser untuk menyesuaikan lebar panel kiri dan kanan"
          aria-valuemin={MIN_LEFT_PCT}
          aria-valuemax={MAX_LEFT_PCT}
          aria-valuenow={Math.round(leftWidthPct)}
          tabIndex={0}
          title="Geser kiri/kanan untuk ubah lebar · Klik 2x untuk reset"
          onPointerDown={(e) => {
            e.preventDefault();
            setIsDraggingSplit(true);
          }}
          onDoubleClick={() => setLeftWidthPct(DEFAULT_LEFT_PCT)}
          onKeyDown={handleDividerKeyDown}
          className="hidden lg:flex w-6 shrink-0 items-center justify-center cursor-col-resize group focus-visible:outline-none"
        >
          <div
            className={`w-3 h-16 rounded-full flex items-center justify-center transition-all duration-150 border ${
              isDraggingSplit
                ? 'bg-humind-cobalt border-humind-cobalt h-24 shadow-soft'
                : 'bg-white border-humind-neutral-200 group-hover:bg-humind-cobalt group-hover:border-humind-cobalt group-focus-visible:bg-humind-cobalt group-hover:h-20 shadow-sm'
            }`}
          >
            <DotsSixVertical
              weight="bold"
              className={`w-3 h-3 transition-colors ${
                isDraggingSplit ? 'text-white' : 'text-humind-neutral-400 group-hover:text-white group-focus-visible:text-white'
              }`}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Right Pane: Private Clinical Notes, DASS-21 & Client History */}
        <aside className="w-full lg:flex-1 min-w-0 bg-white rounded-[26px] border border-humind-neutral-200/80 flex flex-col overflow-hidden">
          {/* Panel Tab Header */}
          <div
            className={`p-3 border-b border-humind-neutral-100 grid gap-1.5 bg-humind-surface/50 ${
              isCounselor ? 'grid-cols-2' : 'grid-cols-3'
            }`}
          >
            <button
              type="button"
              onClick={() => setSideTab('private_note')}
              className={`py-2 px-2.5 rounded-2xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                sideTab === 'private_note'
                  ? 'bg-humind-ink text-white shadow-sm'
                  : 'text-humind-neutral-600 hover:text-humind-ink hover:bg-white'
              }`}
            >
              <LockSimple weight="duotone" className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Catatan Privat</span>
            </button>
            {!isCounselor && (
              <button
                type="button"
                onClick={() => setSideTab('dass21')}
                className={`py-2 px-2.5 rounded-2xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                  sideTab === 'dass21'
                    ? 'bg-humind-ink text-white shadow-sm'
                    : 'text-humind-neutral-600 hover:text-humind-ink hover:bg-white'
                }`}
              >
                <ClipboardText weight="duotone" className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">DASS-21</span>
                {dassSubmission && (
                  <span
                    className="w-2 h-2 rounded-full bg-humind-lime shrink-0"
                    title="Hasil DASS-21 tersedia"
                  />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setSideTab('history')}
              className={`py-2 px-2.5 rounded-2xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                sideTab === 'history'
                  ? 'bg-humind-ink text-white shadow-sm'
                  : 'text-humind-neutral-600 hover:text-humind-ink hover:bg-white'
              }`}
            >
              <ClockCounterClockwise weight="duotone" className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Riwayat ({previousSessions.length})</span>
            </button>
          </div>

          {!isCounselor && sideTab === 'dass21' ? (
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <Dass21PsychologistCard
                submission={dassSubmission}
                session={session}
                defaultExpanded
              />
            </div>
          ) : sideTab === 'private_note' ? (
            <form onSubmit={handleSavePrivateNote} className="p-5 space-y-4 flex-1 flex flex-col">
              {/* Strict Privacy Boundary Banner */}
              <div className="p-3.5 rounded-2xl bg-humind-ink text-white space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-humind-lime">
                  <LockSimple weight="fill" className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {isCounselor
                      ? 'Catatan Bimbingan Privat · Hanya Anda'
                      : 'Catatan Klinis Privat · Hanya Anda'}
                  </span>
                </div>
                <p className="text-[11px] text-white/80 leading-relaxed">
                  {isCounselor ? (
                    <>
                      Untuk <strong>bimbingan &amp; screening awal</strong> (tanpa diagnosis klinis). Tidak pernah tampil di akun klien. Bila gejala terasa berat, sarankan rujukan ke <strong>Psikolog</strong>.
                    </>
                  ) : (
                    <>
                      Terenkripsi dan <strong>tidak pernah tampil di akun klien</strong>. Rangkuman yang dibagikan ke klien diisi terpisah di menu <em>Rangkuman Pasca-Sesi</em>.
                    </>
                  )}
                </p>
              </div>

              {noteSavedToast && (
                <div
                  role="status"
                  className="p-3 rounded-2xl bg-humind-wellness-50 border border-humind-wellness-100 text-xs font-medium text-humind-wellness-700 flex items-center gap-2"
                >
                  <CheckCircle weight="duotone" className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{noteSavedToast}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-humind-ink">Penilaian Risiko Saat Sesi</p>
                <div className="grid grid-cols-3 gap-2">
                  {RISK_OPTIONS.map((opt) => {
                    const active = riskLevel === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRiskLevel(opt.id)}
                        className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold transition-all text-center ${
                          active
                            ? `${opt.tone} ring-2 ring-humind-cobalt/25`
                            : 'bg-white border-humind-neutral-200 text-humind-neutral-600 hover:bg-humind-surface'
                        }`}
                      >
                        {opt.label.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="priv-obs" className="block text-xs font-semibold text-humind-ink">
                  {isCounselor
                    ? 'Ringkasan Bimbingan & Screening Awal'
                    : 'Observasi Klinis & Afek'}
                </label>
                <textarea
                  id="priv-obs"
                  rows={3}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder={
                    isCounselor
                      ? 'Catat topik utama, tujuan bimbingan, dan hal penting selama sesi (tanpa diagnosis)...'
                      : 'Catat afek, pola komunikasi, pemicu stres yang muncul selama sesi...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-humind-neutral-200 text-xs sm:text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt leading-relaxed"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="priv-hyp" className="block text-xs font-semibold text-humind-ink">
                  {isCounselor
                    ? 'Catatan Tindak Lanjut / Saran Rujuk'
                    : 'Hipotesis Klinis / Catatan Intervensi'}
                </label>
                <textarea
                  id="priv-hyp"
                  rows={3}
                  value={clinicalHypothesis}
                  onChange={(e) => setClinicalHypothesis(e.target.value)}
                  placeholder={
                    isCounselor
                      ? 'Langkah praktis yang disepakati, atau catatan bila perlu dirujuk ke Psikolog...'
                      : 'Pola kognitif/perilaku, pendekatan yang merespons baik, atau hal yang perlu digali hati-hati...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-humind-neutral-200 text-xs sm:text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt leading-relaxed"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="priv-next" className="block text-xs font-semibold text-humind-ink">
                  Fokus Sesi Berikutnya
                </label>
                <textarea
                  id="priv-next"
                  rows={2}
                  value={nextSessionFocus}
                  onChange={(e) => setNextSessionFocus(e.target.value)}
                  placeholder="Pengingat untuk pertemuan lanjutan bila klien mengambil paket multi-sesi..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-humind-neutral-200 text-xs sm:text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt leading-relaxed"
                />
              </div>

              <div className="pt-1 mt-auto flex justify-end">
                <Button type="submit" variant="ink" size="md" iconLeft={LockSimple} className="w-full">
                  Simpan Catatan Privat
                </Button>
              </div>
            </form>
          ) : (
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              {/* Current Session Metadata */}
              <div className="p-4 rounded-2xl bg-humind-surface space-y-2 text-xs">
                <p className="font-semibold text-humind-ink">Informasi Sesi Aktif</p>
                <div className="flex justify-between gap-2">
                  <span className="text-humind-neutral-500">Kode Order</span>
                  <span className="font-semibold text-humind-ink">{session.order_number}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-humind-neutral-500">Identitas Tampil</span>
                  <span className="font-semibold text-humind-ink">
                    {session.client_display_name} ({isAnon ? 'Alias' : 'Asli'})
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-humind-neutral-500">Informed Consent</span>
                  <span className="font-semibold text-humind-wellness-700">Disetujui</span>
                </div>
                {isAnon && (
                  <p className="text-[11px] text-humind-neutral-500 pt-1.5 border-t border-humind-neutral-200/70">
                    Nama legal, email, dan nomor telepon klien tidak ditampilkan sesuai Mode Curhat Anonim.
                  </p>
                )}
              </div>

              {/* Private Pre-Session DASS-21 Results (Psychologist Only) */}
              {!isCounselor && (
                <Dass21PsychologistCard
                  submission={dassSubmission}
                  session={session}
                  compact
                />
              )}

              {/* Previous Sessions History for Continuity */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-humind-ink">
                  Riwayat Sesi Sebelumnya ({previousSessions.length})
                </p>

                {previousSessions.length > 0 ? (
                  previousSessions.map((prev) => (
                    <article
                      key={prev.id}
                      className="p-4 rounded-2xl border border-humind-neutral-200/80 bg-white space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-humind-cobalt">
                          Sesi {prev.session_number} dari {prev.total_sessions}
                        </span>
                        <span className="text-[11px] text-humind-neutral-500">
                          {formatIndonesianDate(prev.scheduled_date)}
                        </span>
                      </div>

                      {prev.private_clinical_note?.observation && (
                        <div className="p-3 rounded-xl bg-humind-surface space-y-1 text-xs">
                          <p className="text-[11px] font-semibold text-humind-ink flex items-center gap-1">
                            <LockSimple weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt" />
                            <span>Catatan Privat Sebelumnya</span>
                          </p>
                          <p className="text-humind-neutral-600 leading-relaxed">
                            {prev.private_clinical_note.observation}
                          </p>
                          {prev.private_clinical_note.next_session_focus && (
                            <p className="text-[11px] text-humind-cobalt font-medium pt-1">
                              Fokus lanjutan: {prev.private_clinical_note.next_session_focus}
                            </p>
                          )}
                        </div>
                      )}

                      {prev.summary?.key_takeaways && (
                        <div className="text-xs space-y-1">
                          <p className="text-[11px] font-semibold text-humind-neutral-500">
                            Rangkuman yang Dikirim ke Klien:
                          </p>
                          <p className="text-humind-neutral-700 leading-relaxed">
                            {prev.summary.key_takeaways}
                          </p>
                        </div>
                      )}
                    </article>
                  ))
                ) : (
                  <div className="p-5 rounded-2xl bg-humind-surface text-center space-y-1">
                    <p className="text-xs font-semibold text-humind-ink">
                      Ini adalah pertemuan pertama
                    </p>
                    <p className="text-[11px] text-humind-neutral-500 leading-relaxed">
                      Belum ada riwayat sesi selesai sebelumnya dengan klien ini.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </main>

      {/* Modal 1: 2-Step Confirmation for Crisis Card */}
      <AnimatePresence>
        {showCrisisModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-humind-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setShowCrisisModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.22, ease: EASE_HUMIND }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-[28px] max-w-md w-full p-6 shadow-hero space-y-4 relative"
            >
              <button
                type="button"
                onClick={() => setShowCrisisModal(false)}
                className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 flex items-center justify-center"
                aria-label="Tutup konfirmasi krisis"
              >
                <X weight="bold" className="w-4 h-4" />
              </button>

              <div className="w-11 h-11 rounded-2xl bg-humind-crisis-50 text-humind-crisis-600 flex items-center justify-center">
                <ShieldWarning weight="duotone" className="w-6 h-6" />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-sans text-lg font-semibold text-humind-ink">
                  Konfirmasi Kirim Kartu Rujukan Krisis?
                </h3>
                <p className="text-xs text-humind-neutral-600 leading-relaxed">
                  Tindakan ini akan menyematkan hotline darurat (<strong>SEJIWA 119 ext 8</strong>, LISA, Yayasan Pulih, 112) di layar klien dan menandai <code>is_crisis_alert = true</code> pada sesi ini.
                </p>
                <p className="text-xs text-humind-neutral-600 leading-relaxed">
                  <strong>Sesi tidak akan diputus otomatis</strong> agar Anda tetap dapat mendampingi klien secara tenang.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setShowCrisisModal(false)}>
                  Batal
                </Button>
                <Button variant="crisis" size="sm" iconLeft={PhoneCall} onClick={handleConfirmCrisis}>
                  Ya, Sematkan Kartu Krisis
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 2: Mark Client No-Show */}
      <AnimatePresence>
        {showNoShowModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-humind-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setShowNoShowModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.22, ease: EASE_HUMIND }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-[28px] max-w-md w-full p-6 shadow-hero space-y-4 relative"
            >
              <button
                type="button"
                onClick={() => setShowNoShowModal(false)}
                className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 flex items-center justify-center"
                aria-label="Tutup konfirmasi no-show"
              >
                <X weight="bold" className="w-4 h-4" />
              </button>

              <div className="space-y-1.5 pr-8">
                <h3 className="font-sans text-lg font-semibold text-humind-ink">
                  Tandai Klien Tidak Hadir (No-Show)?
                </h3>
                <p className="text-xs text-humind-neutral-600 leading-relaxed">
                  Pastikan Anda telah menunggu minimal <strong>15–20 menit</strong> sejak jam mulai sesi dan mengirim pesan pengingat di ruang chat.
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="noshow-note" className="block text-xs font-semibold text-humind-ink">
                  Catatan singkat (untuk log sesi)
                </label>
                <textarea
                  id="noshow-note"
                  rows={3}
                  value={noShowReason}
                  onChange={(e) => setNoShowReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-humind-neutral-200 text-xs text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={() => setShowNoShowModal(false)}>
                  Batal
                </Button>
                <Button variant="ink" size="sm" iconLeft={UserMinus} onClick={handleConfirmNoShow}>
                  Tandai No-Show
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 3: End Session & Proceed to Summary */}
      <AnimatePresence>
        {showEndModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-humind-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setShowEndModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.22, ease: EASE_HUMIND }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-[28px] max-w-md w-full p-6 shadow-hero space-y-4 relative"
            >
              <button
                type="button"
                onClick={() => setShowEndModal(false)}
                className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 flex items-center justify-center"
                aria-label="Tutup konfirmasi akhiri sesi"
              >
                <X weight="bold" className="w-4 h-4" />
              </button>

              <div className="space-y-1.5 pr-8">
                <h3 className="font-sans text-lg font-semibold text-humind-ink">
                  Akhiri Sesi Konseling Ini?
                </h3>
                <p className="text-xs text-humind-neutral-600 leading-relaxed">
                  Status sesi akan berubah menjadi <strong>Selesai</strong>, catatan klinis privat Anda akan otomatis tersimpan, dan Anda akan diarahkan ke halaman <strong>Rangkuman Pasca-Sesi</strong> untuk klien.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={() => setShowEndModal(false)}>
                  Lanjutkan Sesi
                </Button>
                <Button variant="ink" size="sm" iconLeft={CheckCircle} onClick={handleConfirmEndSession}>
                  Selesaikan & Tulis Rangkuman
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
