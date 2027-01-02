import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Room, RoomEvent, Track, ConnectionState, ConnectionQuality } from 'livekit-client';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowsInSimple,
  ArrowsOutSimple,
  ArrowsLeftRight,
  BellRinging,
  ChatCircleText,
  Columns,
  EyeSlash,
  FlipHorizontal,
  Microphone,
  MicrophoneSlash,
  MonitorArrowUp,
  PaperPlaneTilt,
  Phone,
  PhoneDisconnect,
  PictureInPicture,
  ShieldWarning,
  SlidersHorizontal,
  Sparkle,
  SpinnerGap,
  User,
  VideoCamera,
  VideoCameraSlash,
  WarningCircle,
  WifiHigh,
  WifiMedium,
  WifiLow,
  WifiSlash,
  X,
} from '@phosphor-icons/react';
import { counselingApi } from '../../lib/humindApi';
import {
  MessageReadTicks,
  TypingIndicatorBanner,
  isMessageReadByPeer,
} from './ChatDeliveryStatus';

const EASE_HUMIND = [0.22, 1, 0.36, 1];
const DATA_TOPIC = 'humind-session';
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function getInitials(name = '') {
  const clean = String(name || '')
    .replace(/,.*$/, '')
    .trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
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

function getFriendlyMediaError(err) {
  const name = err?.name || '';
  const msg = String(err?.message || '').toLowerCase();
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || msg.includes('permission')) {
    return 'Izin kamera/mikrofon ditolak browser. Klik ikon gembok di address bar lalu ubah ke Izinkan.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'Kamera atau mikrofon tidak terdeteksi pada perangkat ini.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || msg.includes('in use')) {
    return 'Kamera sedang dipakai browser/aplikasi lain — kamu tetap bisa menerima video & audio lawan bicara.';
  }
  return err?.message || 'Tidak dapat menyalakan perangkat media.';
}

function getQualityMeta(quality) {
  if (quality === ConnectionQuality.Excellent || quality === ConnectionQuality.Good) {
    return {
      label: 'Sinyal Baik',
      icon: WifiHigh,
      tone: 'text-humind-lime',
      isWeak: false,
    };
  }
  if (quality === ConnectionQuality.Poor) {
    return {
      label: 'Sinyal Lemah',
      icon: WifiLow,
      tone: 'text-amber-300',
      isWeak: true,
    };
  }
  if (quality === ConnectionQuality.Lost) {
    return {
      label: 'Sinyal Terputus',
      icon: WifiSlash,
      tone: 'text-rose-300',
      isWeak: true,
    };
  }
  return {
    label: 'Sinyal Stabil',
    icon: WifiMedium,
    tone: 'text-white/80',
    isWeak: false,
  };
}

/**
 * Helper attach/detach aman untuk track video LiveKit.
 */
function VideoTrackView({ track, muted = false, mirrored = false, fit = 'cover', className = '' }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !track) return undefined;
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={muted}
      className={`${className} ${fit === 'contain' ? 'object-contain bg-black' : 'object-cover'} ${
        mirrored ? 'scale-x-[-1]' : ''
      }`}
    />
  );
}

/**
 * Kartu peserta tunggal (Spotlight, Split View, PiP, atau Screen Share).
 * Mendukung Active Speaker Ring dan badge Mic Mati.
 */
function ParticipantTile({
  name,
  subtitle,
  avatarUrl = null,
  isAnonymous = false,
  track = null,
  isLocal = false,
  mirrored = false,
  fit = 'cover',
  isSpeaking = false,
  isMicMuted = false,
  showMicStatus = true,
  compact = false,
  onClick,
  clickTitle,
  className = '',
}) {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={clickTitle}
      className={`relative overflow-hidden bg-slate-900/90 flex items-center justify-center text-left transition-shadow duration-200 ${
        isSpeaking
          ? 'ring-2 ring-humind-lime shadow-[0_0_0_4px_rgba(198,242,74,0.22)]'
          : ''
      } ${
        onClick
          ? 'cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime'
          : ''
      } ${className}`}
    >
      {track ? (
        <>
          <VideoTrackView
            track={track}
            muted={isLocal}
            mirrored={isLocal && mirrored}
            fit={fit}
            className="absolute inset-0 w-full h-full"
          />
          {fit === 'cover' && (
            <div
              className="absolute inset-0 bg-gradient-to-b from-humind-ink/35 via-transparent to-humind-ink/70 pointer-events-none"
              aria-hidden="true"
            />
          )}
        </>
      ) : (
        <div
          className={`flex flex-col items-center justify-center text-center px-3 ${
            compact ? 'space-y-1.5 py-2' : 'space-y-2.5 py-6'
          }`}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={name}
              className={`${
                compact ? 'w-9 h-9' : 'w-16 h-16'
              } rounded-full object-cover object-top ring-2 ${
                isSpeaking ? 'ring-humind-lime' : 'ring-humind-cobalt/60'
              } bg-white/10`}
            />
          ) : (
            <div
              className={`${
                compact ? 'w-9 h-9' : 'w-16 h-16'
              } rounded-full bg-humind-cobalt/35 border ${
                isSpeaking ? 'border-humind-lime' : 'border-humind-cobalt/50'
              } flex items-center justify-center`}
            >
              {isAnonymous ? (
                <EyeSlash
                  weight="duotone"
                  className={`${compact ? 'w-4 h-4' : 'w-7 h-7'} text-humind-lime`}
                  aria-hidden="true"
                />
              ) : (
                <span className={`${compact ? 'text-[11px]' : 'text-base'} font-bold text-white`}>
                  {getInitials(name)}
                </span>
              )}
            </div>
          )}
          {!compact && (
            <div className="space-y-0.5 max-w-[240px]">
              <p className="text-sm font-semibold text-white truncate">{name}</p>
              {subtitle && (
                <p className="text-[11px] text-white/70 leading-snug">{subtitle}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Label nama + indikator mic mati / speaking di kiri bawah */}
      <div
        className={`absolute ${
          compact ? 'bottom-1.5 left-1.5 right-1.5' : 'bottom-3 left-3 max-w-[calc(100%-24px)]'
        } z-10 flex items-center justify-between gap-1.5`}
      >
        <div
          className={`inline-flex items-center gap-1.5 rounded-xl bg-humind-ink/75 backdrop-blur-md border border-white/15 min-w-0 ${
            compact ? 'px-2 py-0.5' : 'px-3 py-1.5'
          }`}
        >
          {!compact && (
            <span className="w-5 h-5 rounded-full bg-humind-cobalt flex items-center justify-center shrink-0">
              {isAnonymous ? (
                <EyeSlash weight="duotone" className="w-3 h-3 text-humind-lime" />
              ) : (
                <User weight="duotone" className="w-3 h-3 text-white" />
              )}
            </span>
          )}
          <div className="min-w-0">
            <p
              className={`${
                compact ? 'text-[10px]' : 'text-xs'
              } font-semibold text-white truncate leading-tight`}
            >
              {isLocal ? `${name} (Kamu)` : name}
            </p>
            {!compact && subtitle && track && (
              <p className="text-[10px] text-white/70 truncate leading-tight mt-0.5">{subtitle}</p>
            )}
          </div>

          {showMicStatus && isMicMuted && (
            <span
              className="w-4 h-4 rounded-full bg-rose-500/90 text-white flex items-center justify-center shrink-0"
              title="Mikrofon mati"
              aria-label="Mikrofon mati"
            >
              <MicrophoneSlash weight="bold" className="w-2.5 h-2.5" aria-hidden="true" />
            </span>
          )}
        </div>

        {onClick && compact && (
          <span
            className="w-5 h-5 rounded-full bg-humind-ink/75 text-white/80 group-hover:bg-humind-lime group-hover:text-humind-ink flex items-center justify-center shrink-0 transition-colors"
            aria-hidden="true"
          >
            <ArrowsLeftRight weight="bold" className="w-3 h-3" />
          </span>
        )}
      </div>
    </Wrapper>
  );
}

/**
 * Komponen Video & Voice Call 2 arah berbasis LiveKit Cloud (WebRTC).
 * Fitur lengkap:
 * 1. Background Blur (@livekit/track-processors)
 * 2. Pengaturan Perangkat (Kamera, Mikrofon, Speaker)
 * 3. Indikator Kualitas Jaringan + Saran Otomatis Turunkan ke Audio
 * 4. Active Speaker Ring + Badge Mic Mati
 * 5. LiveKit Data Channel Bridge (Sinkron Timer 50m, Typing Indicator, Read Receipts)
 * 6. Screen Share (khusus Psikolog)
 * 7. Mode Fokus (PiP tukar posisi), Mode Split Kanan–Kiri, & Layar Penuh
 * 8. Panel Chat Samping Cepat saat Mode Layar Penuh
 */
export default function LiveKitCallStage({
  sessionId,
  counselingMethod = 'video', // 'call' | 'video'
  isClosed = false,
  localRole = 'client', // 'client' | 'psychologist'
  localLabel = 'Anda',
  remoteLabel = 'Peserta Sesi',
  remoteAvatarUrl = null,
  remoteIsAnonymous = false,
  allowScreenShare = false,
  chatCollapsed = false,
  audioFallbackMode = false,
  onToggleAudioFallback,
  incomingPreviewToast = null,
  onDismissToast,
  onOpenChatFromNotif,
  // Data Channel bridge callbacks
  onDataChannelReady,
  onRemoteDataEvent,
  onRemoteParticipantJoined,
  // Optional Fullscreen Chat Drawer props
  messages = [],
  onSendChat,
  onTypingInput,
  peerTypingName = '',
  peerReadUpToIso = null,
  latestPeerMessageIso = null,
  fullscreenUnreadCount = 0,
  onFullscreenChatOpened,
}) {
  const isVideoSession = counselingMethod === 'video' && !audioFallbackMode;

  const [connState, setConnState] = useState('idle'); // 'idle' | 'connecting' | 'connected' | 'reconnecting'
  const [micEnabled, setMicEnabled] = useState(false);
  const [camEnabled, setCamEnabled] = useState(false);
  const [screenShareEnabled, setScreenShareEnabled] = useState(false);
  const [blurEnabled, setBlurEnabled] = useState(false);
  const [isTogglingBlur, setIsTogglingBlur] = useState(false);
  const [mirrorLocal, setMirrorLocal] = useState(true);
  const [viewMode, setViewMode] = useState('focus'); // 'focus' | 'split'
  const [swapSpotlight, setSwapSpotlight] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Device Picker Popover
  const [showDeviceMenu, setShowDeviceMenu] = useState(false);
  const [videoDevices, setVideoDevices] = useState([]);
  const [audioInputDevices, setAudioInputDevices] = useState([]);
  const [audioOutputDevices, setAudioOutputDevices] = useState([]);
  const [activeVideoId, setActiveVideoId] = useState('');
  const [activeAudioInId, setActiveAudioInId] = useState('');
  const [activeAudioOutId, setActiveAudioOutId] = useState('');

  // Network Quality + weak signal suggestion
  const [connectionQuality, setConnectionQuality] = useState(ConnectionQuality.Unknown);
  const [dismissedWeakBanner, setDismissedWeakBanner] = useState(false);

  // Active speakers & remote mic state
  const [isLocalSpeaking, setIsLocalSpeaking] = useState(false);
  const [isRemoteSpeaking, setIsRemoteSpeaking] = useState(false);
  const [remoteMicMuted, setRemoteMicMuted] = useState(true);

  // Fullscreen quick chat drawer
  const [showFullscreenChat, setShowFullscreenChat] = useState(false);
  const [fsChatInput, setFsChatInput] = useState('');
  const [isFsSending, setIsFsSending] = useState(false);

  const [isTogglingMic, setIsTogglingMic] = useState(false);
  const [isTogglingCam, setIsTogglingCam] = useState(false);
  const [isTogglingScreen, setIsTogglingScreen] = useState(false);
  const [callError, setCallError] = useState('');
  const [mediaNotice, setMediaNotice] = useState('');

  const [remoteParticipantName, setRemoteParticipantName] = useState('');
  const [hasRemoteParticipant, setHasRemoteParticipant] = useState(false);
  const [remoteVideoTrack, setRemoteVideoTrack] = useState(null);
  const [remoteScreenTrack, setRemoteScreenTrack] = useState(null);
  const [localVideoTrack, setLocalVideoTrack] = useState(null);
  const [localScreenTrack, setLocalScreenTrack] = useState(null);
  const [remoteAudioTracks, setRemoteAudioTracks] = useState([]);

  const stageRef = useRef(null);
  const roomRef = useRef(null);
  const blurProcessorRef = useRef(null);
  const audioContainerRef = useRef(null);
  const deviceMenuRef = useRef(null);
  const fsChatEndRef = useRef(null);

  // Keep latest callbacks in refs to avoid re-registering room listeners
  const onRemoteDataEventRef = useRef(onRemoteDataEvent);
  const onRemoteParticipantJoinedRef = useRef(onRemoteParticipantJoined);
  const onDataChannelReadyRef = useRef(onDataChannelReady);

  useEffect(() => {
    onRemoteDataEventRef.current = onRemoteDataEvent;
  }, [onRemoteDataEvent]);
  useEffect(() => {
    onRemoteParticipantJoinedRef.current = onRemoteParticipantJoined;
  }, [onRemoteParticipantJoined]);
  useEffect(() => {
    onDataChannelReadyRef.current = onDataChannelReady;
  }, [onDataChannelReady]);

  const publishDataEvent = useCallback((payload) => {
    const room = roomRef.current;
    if (!room || room.state !== ConnectionState.Connected) return false;
    try {
      const encoded = textEncoder.encode(JSON.stringify(payload));
      room.localParticipant.publishData(encoded, {
        reliable: true,
        topic: DATA_TOPIC,
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const refreshDevices = useCallback(async () => {
    try {
      const [cams, mics, speakers] = await Promise.all([
        Room.getLocalDevices('videoinput').catch(() => []),
        Room.getLocalDevices('audioinput').catch(() => []),
        Room.getLocalDevices('audiooutput').catch(() => []),
      ]);
      setVideoDevices(cams);
      setAudioInputDevices(mics);
      setAudioOutputDevices(speakers);

      const room = roomRef.current;
      if (room) {
        const curCam = room.getActiveDevice('videoinput');
        const curMic = room.getActiveDevice('audioinput');
        const curSpk = room.getActiveDevice('audiooutput');
        if (curCam) setActiveVideoId(curCam);
        if (curMic) setActiveAudioInId(curMic);
        if (curSpk) setActiveAudioOutId(curSpk);
      }
    } catch {
      // Ignore device enumeration errors
    }
  }, []);

  const syncParticipantsState = useCallback((room) => {
    if (!room) {
      setHasRemoteParticipant(false);
      setRemoteParticipantName('');
      setRemoteVideoTrack(null);
      setRemoteScreenTrack(null);
      setRemoteAudioTracks([]);
      setRemoteMicMuted(true);
      setLocalVideoTrack(null);
      setLocalScreenTrack(null);
      setMicEnabled(false);
      setCamEnabled(false);
      setScreenShareEnabled(false);
      setIsLocalSpeaking(false);
      setIsRemoteSpeaking(false);
      return;
    }

    const remotes = Array.from(room.remoteParticipants.values());
    setHasRemoteParticipant(remotes.length > 0);
    setRemoteParticipantName(remotes[0]?.name || '');

    let foundRemoteVideo = null;
    let foundRemoteScreen = null;
    const foundAudios = [];
    let anyRemoteMicUnmuted = false;

    for (const participant of remotes) {
      for (const pub of participant.trackPublications.values()) {
        if (pub.source === Track.Source.Microphone && !pub.isMuted && pub.track) {
          anyRemoteMicUnmuted = true;
        }
        if (!pub.isSubscribed || !pub.track) continue;
        if (pub.source === Track.Source.ScreenShare && !pub.isMuted && !foundRemoteScreen) {
          foundRemoteScreen = pub.track;
        } else if (pub.track.kind === Track.Kind.Video && !pub.isMuted && !foundRemoteVideo) {
          foundRemoteVideo = pub.track;
        }
        if (pub.track.kind === Track.Kind.Audio) {
          foundAudios.push({ sid: pub.trackSid || pub.track.sid, track: pub.track });
        }
      }
    }

    setRemoteVideoTrack(foundRemoteVideo);
    setRemoteScreenTrack(foundRemoteScreen);
    setRemoteAudioTracks(foundAudios);
    setRemoteMicMuted(!anyRemoteMicUnmuted);

    let foundLocalVideo = null;
    let foundLocalScreen = null;
    let foundLocalMic = false;

    for (const pub of room.localParticipant.trackPublications.values()) {
      if (!pub.track) continue;
      if (pub.source === Track.Source.ScreenShare && !pub.isMuted) {
        foundLocalScreen = pub.track;
      } else if (pub.source === Track.Source.Camera && !pub.isMuted) {
        foundLocalVideo = pub.track;
      } else if (pub.source === Track.Source.Microphone && !pub.isMuted) {
        foundLocalMic = true;
      }
    }

    setLocalVideoTrack(foundLocalVideo);
    setLocalScreenTrack(foundLocalScreen);
    setCamEnabled(Boolean(foundLocalVideo));
    setScreenShareEnabled(Boolean(foundLocalScreen));
    setMicEnabled(foundLocalMic);
  }, []);

  const cleanupBlurProcessor = useCallback(async () => {
    const proc = blurProcessorRef.current;
    blurProcessorRef.current = null;
    if (proc) {
      try {
        await proc.destroy?.();
      } catch {
        // Ignore
      }
    }
    setBlurEnabled(false);
  }, []);

  const disconnectRoom = useCallback(async () => {
    await cleanupBlurProcessor();
    const room = roomRef.current;
    roomRef.current = null;
    onDataChannelReadyRef.current?.(null);
    if (room) {
      try {
        await room.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }
    syncParticipantsState(null);
    setConnState('idle');
    setConnectionQuality(ConnectionQuality.Unknown);
    setDismissedWeakBanner(false);
    setMediaNotice('');
    setSwapSpotlight(false);
    setShowDeviceMenu(false);
  }, [cleanupBlurProcessor, syncParticipantsState]);

  // Cleanup saat keluar halaman atau sesi ditutup
  useEffect(() => {
    return () => {
      onDataChannelReadyRef.current?.(null);
      const room = roomRef.current;
      roomRef.current = null;
      if (room) {
        room.disconnect().catch(() => {});
      }
      if (blurProcessorRef.current) {
        blurProcessorRef.current.destroy?.().catch?.(() => {});
        blurProcessorRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (isClosed && roomRef.current) {
      disconnectRoom();
    }
  }, [isClosed, disconnectRoom]);

  // Sinkronkan status Fullscreen dengan browser (termasuk tombol Esc)
  useEffect(() => {
    const handleFsChange = () => {
      const fs = document.fullscreenElement === stageRef.current;
      setIsFullscreen(fs);
      if (!fs) setShowFullscreenChat(false);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Tutup popover pengaturan perangkat saat klik di luar
  useEffect(() => {
    if (!showDeviceMenu) return undefined;
    const onDown = (e) => {
      if (deviceMenuRef.current && !deviceMenuRef.current.contains(e.target)) {
        setShowDeviceMenu(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setShowDeviceMenu(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [showDeviceMenu]);

  // Auto-scroll chat fullscreen saat terbuka atau ada pesan baru
  useEffect(() => {
    if (isFullscreen && showFullscreenChat) {
      fsChatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      onFullscreenChatOpened?.();
    }
  }, [isFullscreen, showFullscreenChat, messages.length, onFullscreenChatOpened]);

  // Matikan kamera otomatis bila pengguna memilih "Turunkan ke Audio"
  useEffect(() => {
    const room = roomRef.current;
    if (!room || connState !== 'connected') return;
    if (!isVideoSession && camEnabled) {
      cleanupBlurProcessor();
      room.localParticipant
        .setCameraEnabled(false)
        .then(() => syncParticipantsState(room))
        .catch(() => {});
    }
  }, [isVideoSession, camEnabled, connState, cleanupBlurProcessor, syncParticipantsState]);

  // Attach semua remote audio tracks ke elemen <audio> tersembunyi
  useEffect(() => {
    const container = audioContainerRef.current;
    if (!container) return undefined;

    const elements = [];
    for (const item of remoteAudioTracks) {
      const audioEl = item.track.attach();
      audioEl.autoplay = true;
      audioEl.playsInline = true;
      if (activeAudioOutId && typeof audioEl.setSinkId === 'function') {
        audioEl.setSinkId(activeAudioOutId).catch(() => {});
      }
      container.appendChild(audioEl);
      elements.push({ track: item.track, el: audioEl });
    }

    return () => {
      for (const { track, el } of elements) {
        track.detach(el);
        el.remove();
      }
    };
  }, [remoteAudioTracks, activeAudioOutId]);

  const handleJoinCall = async () => {
    if (!sessionId || isClosed || connState === 'connecting' || connState === 'connected') return;

    setCallError('');
    setMediaNotice('');
    setDismissedWeakBanner(false);
    setConnState('connecting');

    try {
      const res = await counselingApi.getCallToken(sessionId);
      const tokenData = res?.data;
      if (!tokenData?.server_url || !tokenData?.token) {
        throw new Error('Token ruang panggilan LiveKit tidak lengkap dari server.');
      }

      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
      });

      const refresh = () => syncParticipantsState(room);

      room
        .on(RoomEvent.ParticipantConnected, (participant) => {
          refresh();
          onRemoteParticipantJoinedRef.current?.(participant?.name || '');
        })
        .on(RoomEvent.ParticipantDisconnected, refresh)
        .on(RoomEvent.TrackSubscribed, refresh)
        .on(RoomEvent.TrackUnsubscribed, refresh)
        .on(RoomEvent.TrackMuted, refresh)
        .on(RoomEvent.TrackUnmuted, refresh)
        .on(RoomEvent.LocalTrackPublished, refresh)
        .on(RoomEvent.LocalTrackUnpublished, refresh)
        .on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
          const ids = new Set(speakers.map((s) => s.identity));
          setIsLocalSpeaking(ids.has(room.localParticipant.identity));
          const remotes = Array.from(room.remoteParticipants.values());
          setIsRemoteSpeaking(remotes.some((r) => ids.has(r.identity)));
        })
        .on(RoomEvent.ConnectionQualityChanged, (quality, participant) => {
          if (participant?.identity === room.localParticipant.identity) {
            setConnectionQuality(quality);
            if (quality === ConnectionQuality.Excellent || quality === ConnectionQuality.Good) {
              setDismissedWeakBanner(false);
            }
          }
        })
        .on(RoomEvent.DataReceived, (payload, _participant, _kind, topic) => {
          if (topic && topic !== DATA_TOPIC) return;
          try {
            const parsed = JSON.parse(textDecoder.decode(payload));
            if (parsed && typeof parsed === 'object') {
              onRemoteDataEventRef.current?.(parsed);
            }
          } catch {
            // Abaikan paket data tak dikenal
          }
        })
        .on(RoomEvent.ConnectionStateChanged, (state) => {
          if (state === ConnectionState.Connected) setConnState('connected');
          else if (state === ConnectionState.Reconnecting) setConnState('reconnecting');
          else if (state === ConnectionState.Disconnected) setConnState('idle');
        })
        .on(RoomEvent.Disconnected, () => {
          if (roomRef.current === room) {
            roomRef.current = null;
          }
          onDataChannelReadyRef.current?.(null);
          syncParticipantsState(null);
          setConnState('idle');
        });

      await room.connect(tokenData.server_url, tokenData.token);
      roomRef.current = room;
      setConnState('connected');
      setConnectionQuality(room.localParticipant.connectionQuality);
      onDataChannelReadyRef.current?.(publishDataEvent);

      try {
        await room.startAudio();
      } catch {
        // Ignore if already unlocked
      }

      const notices = [];

      try {
        await room.localParticipant.setMicrophoneEnabled(true);
      } catch (micErr) {
        notices.push(`Mikrofon belum aktif: ${getFriendlyMediaError(micErr)}`);
      }

      if (!tokenData.audio_only && isVideoSession) {
        try {
          await room.localParticipant.setCameraEnabled(true);
        } catch (camErr) {
          notices.push(getFriendlyMediaError(camErr));
        }
      }

      if (notices.length > 0) {
        setMediaNotice(notices[0]);
      }

      syncParticipantsState(room);
      refreshDevices();

      if (room.remoteParticipants.size > 0) {
        const firstRemote = Array.from(room.remoteParticipants.values())[0];
        onRemoteParticipantJoinedRef.current?.(firstRemote?.name || '');
      }
    } catch (err) {
      await disconnectRoom();
      setCallError(
        err?.message || 'Gagal terhubung ke ruang panggilan. Kamu tetap bisa berkomunikasi lewat chat.'
      );
    }
  };

  const handleToggleMic = async () => {
    const room = roomRef.current;
    if (!room || isTogglingMic) return;
    setIsTogglingMic(true);
    setMediaNotice('');
    try {
      await room.localParticipant.setMicrophoneEnabled(!micEnabled);
      syncParticipantsState(room);
    } catch (err) {
      setMediaNotice(getFriendlyMediaError(err));
    } finally {
      setIsTogglingMic(false);
    }
  };

  const handleToggleCamera = async () => {
    const room = roomRef.current;
    if (!room || !isVideoSession || isTogglingCam) return;
    setIsTogglingCam(true);
    setMediaNotice('');
    try {
      if (camEnabled && blurEnabled) {
        await cleanupBlurProcessor();
      }
      await room.localParticipant.setCameraEnabled(!camEnabled);
      syncParticipantsState(room);
      refreshDevices();
    } catch (err) {
      setMediaNotice(getFriendlyMediaError(err));
    } finally {
      setIsTogglingCam(false);
    }
  };

  const handleToggleBlur = async () => {
    const room = roomRef.current;
    if (!room || !camEnabled || isTogglingBlur) return;

    const camPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
    const camTrack = camPub?.track;
    if (!camTrack) return;

    setIsTogglingBlur(true);
    setMediaNotice('');
    try {
      if (blurEnabled) {
        await camTrack.stopProcessor();
        await cleanupBlurProcessor();
      } else {
        const { BackgroundProcessor, supportsBackgroundProcessors } = await import(
          '@livekit/track-processors'
        );
        if (!supportsBackgroundProcessors()) {
          setMediaNotice('Browser ini belum mendukung efek Background Blur (WebGL/Insertable Streams).');
          return;
        }
        const processor = BackgroundProcessor({
          mode: 'background-blur',
          blurRadius: 12,
        });
        await camTrack.setProcessor(processor);
        blurProcessorRef.current = processor;
        setBlurEnabled(true);
      }
    } catch (err) {
      await cleanupBlurProcessor();
      setMediaNotice(
        err?.message || 'Gagal mengaktifkan Background Blur pada perangkat ini.'
      );
    } finally {
      setIsTogglingBlur(false);
    }
  };

  const handleToggleScreenShare = async () => {
    const room = roomRef.current;
    if (!room || !allowScreenShare || isTogglingScreen) return;
    setIsTogglingScreen(true);
    setMediaNotice('');
    try {
      await room.localParticipant.setScreenShareEnabled(!screenShareEnabled);
      syncParticipantsState(room);
    } catch (err) {
      const msg = String(err?.message || '').toLowerCase();
      if (!msg.includes('cancel') && !msg.includes('denied') && err?.name !== 'NotAllowedError') {
        setMediaNotice('Gagal memulai berbagi layar. Pastikan browser mengizinkan screen share.');
      }
    } finally {
      setIsTogglingScreen(false);
    }
  };

  const handleSwitchDevice = async (kind, deviceId) => {
    const room = roomRef.current;
    if (!room || !deviceId) return;
    setMediaNotice('');
    try {
      await room.switchActiveDevice(kind, deviceId);
      if (kind === 'videoinput') setActiveVideoId(deviceId);
      if (kind === 'audioinput') setActiveAudioInId(deviceId);
      if (kind === 'audiooutput') setActiveAudioOutId(deviceId);
    } catch (err) {
      setMediaNotice(getFriendlyMediaError(err));
    }
  };

  const handleToggleFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // Ignore browser fullscreen restriction
    }
  };

  const handleFsChatSubmit = async (e) => {
    e.preventDefault();
    const clean = fsChatInput.trim();
    if (!clean || isFsSending || isClosed || !onSendChat) return;
    setIsFsSending(true);
    try {
      const ok = await onSendChat(clean);
      if (ok !== false) {
        setFsChatInput('');
        onTypingInput?.('');
      }
    } finally {
      setIsFsSending(false);
    }
  };

  const displayRemoteName = remoteParticipantName || remoteLabel;
  const isConnected = connState === 'connected' || connState === 'reconnecting';
  const qualityMeta = getQualityMeta(connectionQuality);
  const QualityIcon = qualityMeta.icon;

  const activeRemoteTrack = isVideoSession ? remoteVideoTrack : null;
  const activeLocalTrack = isVideoSession ? localVideoTrack : null;
  const activeScreenShare = remoteScreenTrack || localScreenTrack;
  const isLocalSharingScreen = Boolean(localScreenTrack && !remoteScreenTrack);

  const remoteSubtitle = hasRemoteParticipant
    ? activeRemoteTrack
      ? 'Video langsung (LiveKit)'
      : isVideoSession
        ? 'Terhubung · kamera mati'
        : 'Terhubung · panggilan suara'
    : 'Menunggu bergabung...';

  const localSubtitle = activeLocalTrack
    ? blurEnabled
      ? 'Kamera aktif · Blur'
      : 'Kamera aktif'
    : isVideoSession
      ? 'Kamera mati'
      : micEnabled
        ? 'Mikrofon aktif'
        : 'Mikrofon mati';

  // Di mode Fokus: jika ada screen share, tampilkan layar share di utama.
  // Jika tidak, default lawan bicara (atau kamera lokal bila lawan belum menyalakan kamera).
  const defaultLocalOnMain = Boolean(!activeRemoteTrack && activeLocalTrack);
  const localOnMain = swapSpotlight ? !defaultLocalOnMain : defaultLocalOnMain;

  const mainParticipant = activeScreenShare
    ? {
        name: isLocalSharingScreen
          ? `Layar ${localLabel} (Kamu)`
          : `Layar ${displayRemoteName}`,
        subtitle: 'Presentasi layar langsung',
        avatarUrl: null,
        isAnonymous: false,
        track: activeScreenShare,
        isLocal: isLocalSharingScreen,
        fit: 'contain',
        isSpeaking: false,
        isMicMuted: false,
        showMicStatus: false,
      }
    : localOnMain
      ? {
          name: localLabel,
          subtitle: hasRemoteParticipant
            ? `${displayRemoteName} terhubung${activeRemoteTrack ? '' : ' (kamera mati)'}`
            : `Menunggu ${displayRemoteName} bergabung...`,
          avatarUrl: null,
          isAnonymous: false,
          track: activeLocalTrack,
          isLocal: true,
          fit: 'cover',
          isSpeaking: isLocalSpeaking,
          isMicMuted: !micEnabled,
          showMicStatus: true,
        }
      : {
          name: displayRemoteName,
          subtitle: remoteSubtitle,
          avatarUrl: remoteAvatarUrl,
          isAnonymous: remoteIsAnonymous,
          track: activeRemoteTrack,
          isLocal: false,
          fit: 'cover',
          isSpeaking: isRemoteSpeaking,
          isMicMuted: hasRemoteParticipant ? remoteMicMuted : false,
          showMicStatus: hasRemoteParticipant,
        };

  const pipParticipant = activeScreenShare
    ? {
        name: isLocalSharingScreen ? displayRemoteName : localLabel,
        subtitle: isLocalSharingScreen ? remoteSubtitle : localSubtitle,
        avatarUrl: isLocalSharingScreen ? remoteAvatarUrl : null,
        isAnonymous: isLocalSharingScreen ? remoteIsAnonymous : false,
        track: isLocalSharingScreen ? activeRemoteTrack : activeLocalTrack,
        isLocal: !isLocalSharingScreen,
        isSpeaking: isLocalSharingScreen ? isRemoteSpeaking : isLocalSpeaking,
        isMicMuted: isLocalSharingScreen
          ? hasRemoteParticipant
            ? remoteMicMuted
            : false
          : !micEnabled,
        showMicStatus: isLocalSharingScreen ? hasRemoteParticipant : true,
      }
    : localOnMain
      ? {
          name: displayRemoteName,
          subtitle: remoteSubtitle,
          avatarUrl: remoteAvatarUrl,
          isAnonymous: remoteIsAnonymous,
          track: activeRemoteTrack,
          isLocal: false,
          isSpeaking: isRemoteSpeaking,
          isMicMuted: hasRemoteParticipant ? remoteMicMuted : false,
          showMicStatus: hasRemoteParticipant,
        }
      : {
          name: localLabel,
          subtitle: localSubtitle,
          avatarUrl: null,
          isAnonymous: false,
          track: activeLocalTrack,
          isLocal: true,
          isSpeaking: isLocalSpeaking,
          isMicMuted: !micEnabled,
          showMicStatus: true,
        };

  return (
    <div
      ref={stageRef}
      className={`bg-humind-ink text-white relative overflow-hidden flex transition-all duration-300 shadow-soft ${
        isFullscreen
          ? 'w-screen h-screen rounded-none'
          : chatCollapsed
            ? 'rounded-[26px] min-h-[400px] sm:min-h-[470px]'
            : 'rounded-[26px] min-h-[320px] sm:min-h-[370px]'
      }`}
    >
      {/* Hidden container for LiveKit remote audio playback */}
      <div ref={audioContainerRef} className="hidden" aria-hidden="true" />

      {/* Primary Stage Column */}
      <div className="flex-1 min-w-0 flex flex-col justify-between relative">
        {/* Top Status, Signal Quality & View Switcher Bar */}
        <div className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2 relative z-30 bg-gradient-to-b from-humind-ink/85 to-transparent">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-humind-ink/70 backdrop-blur-md border border-white/15 text-[11px] font-semibold">
              <span
                className={`w-2 h-2 rounded-full ${
                  connState === 'connected'
                    ? 'bg-humind-lime animate-pulse'
                    : connState === 'connecting' || connState === 'reconnecting'
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-white/40'
                }`}
                aria-hidden="true"
              />
              <span>
                {connState === 'connected'
                  ? hasRemoteParticipant
                    ? `Terhubung 2 Arah · ${displayRemoteName}`
                    : `Terhubung LiveKit · Menunggu ${displayRemoteName}`
                  : connState === 'connecting'
                    ? 'Menghubungkan LiveKit...'
                    : connState === 'reconnecting'
                      ? 'Menyambungkan ulang...'
                      : isVideoSession
                        ? 'Video Call Terenkripsi (LiveKit)'
                        : 'Voice Call Terenkripsi (LiveKit)'}
              </span>
            </span>

            {/* Signal Quality Pill */}
            {isConnected && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-humind-ink/70 backdrop-blur-md border border-white/15 text-[11px] font-semibold ${qualityMeta.tone}`}
                title={`Kualitas koneksi: ${qualityMeta.label}`}
              >
                <QualityIcon weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{qualityMeta.label}</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Layout Switcher: Fokus (PiP) vs Split Kanan-Kiri */}
            {isConnected && !activeScreenShare && (
              <div
                className="inline-flex items-center p-0.5 rounded-full bg-humind-ink/70 backdrop-blur-md border border-white/15"
                role="group"
                aria-label="Pilih mode tampilan panggilan"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('focus')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    viewMode === 'focus'
                      ? 'bg-white text-humind-ink'
                      : 'text-white/80 hover:text-white'
                  }`}
                  title="Mode Fokus (layar utama + kotak kecil PiP)"
                >
                  <PictureInPicture weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Fokus</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('split')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    viewMode === 'split'
                      ? 'bg-white text-humind-ink'
                      : 'text-white/80 hover:text-white'
                  }`}
                  title="Mode Split (2 layar kanan–kiri)"
                >
                  <Columns weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Split</span>
                </button>
              </div>
            )}

            {/* Audio Fallback Toggle */}
            {counselingMethod === 'video' && onToggleAudioFallback && (
              <button
                type="button"
                onClick={onToggleAudioFallback}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-humind-ink/70 hover:bg-white/20 backdrop-blur-md border border-white/15 text-[11px] font-semibold transition-colors"
              >
                {audioFallbackMode ? (
                  <>
                    <WifiHigh weight="bold" className="w-3.5 h-3.5 text-humind-lime" />
                    <span className="hidden sm:inline">Kembali ke Video</span>
                  </>
                ) : (
                  <>
                    <WifiSlash weight="bold" className="w-3.5 h-3.5 text-amber-300" />
                    <span className="hidden sm:inline">Turunkan ke Audio</span>
                  </>
                )}
              </button>
            )}

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-humind-ink/70 hover:bg-white/20 backdrop-blur-md border border-white/15 text-[11px] font-semibold transition-colors"
              title={isFullscreen ? 'Keluar layar penuh (Esc)' : 'Layar penuh'}
              aria-label={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
            >
              {isFullscreen ? (
                <ArrowsInSimple weight="bold" className="w-3.5 h-3.5 text-humind-lime" />
              ) : (
                <ArrowsOutSimple weight="bold" className="w-3.5 h-3.5 text-white" />
              )}
              <span className="hidden md:inline">{isFullscreen ? 'Kecilkan' : 'Layar Penuh'}</span>
            </button>
          </div>
        </div>

        {/* Weak Signal Auto-Suggestion Banner */}
        {isConnected && isVideoSession && qualityMeta.isWeak && !dismissedWeakBanner && onToggleAudioFallback && (
          <div className="mx-3.5 sm:mx-4 mb-2 p-3 rounded-2xl bg-amber-950/90 border border-amber-400/40 text-amber-100 text-xs flex flex-wrap items-center justify-between gap-2 relative z-30">
            <div className="flex items-center gap-2 min-w-0">
              <WifiLow weight="bold" className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              <span>Sinyal kurang stabil — turunkan ke Audio agar suara tetap jernih?</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleAudioFallback}
                className="px-3 py-1 rounded-full bg-amber-300 text-humind-ink font-semibold hover:bg-white transition-colors"
              >
                Turunkan ke Audio
              </button>
              <button
                type="button"
                onClick={() => setDismissedWeakBanner(true)}
                className="p-1 text-amber-200 hover:text-white"
                aria-label="Tutup saran sinyal"
              >
                <X weight="bold" className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Incoming Chat Toast when Chat Panel is Minimized (non-fullscreen) */}
        <AnimatePresence>
          {!isFullscreen && chatCollapsed && incomingPreviewToast && (
            <motion.div
              key={incomingPreviewToast.id}
              initial={{ opacity: 0, y: -12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.22, ease: EASE_HUMIND }}
              className="mx-4 sm:mx-5 mb-2 relative z-30"
            >
              <div className="p-3 rounded-2xl bg-humind-ink/90 backdrop-blur-md border border-humind-lime/40 shadow-xl flex items-start gap-3">
                <span className="w-8 h-8 rounded-xl bg-humind-cobalt text-white flex items-center justify-center shrink-0">
                  <BellRinging weight="fill" className="w-4 h-4 text-humind-lime" aria-hidden="true" />
                </span>
                <button
                  type="button"
                  onClick={onOpenChatFromNotif}
                  className="flex-1 min-w-0 text-left focus-visible:outline-none"
                >
                  <p className="text-[11px] font-semibold text-humind-lime leading-tight">
                    Pesan baru dari {displayRemoteName}
                  </p>
                  <p className="text-xs text-white/90 line-clamp-2 mt-0.5 leading-snug">
                    {incomingPreviewToast.body}
                  </p>
                </button>
                {onDismissToast && (
                  <button
                    type="button"
                    onClick={onDismissToast}
                    className="text-white/60 hover:text-white p-1 rounded-lg shrink-0"
                    aria-label="Tutup notifikasi"
                  >
                    <X weight="bold" className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Stage Body */}
        {!isConnected ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-5 py-6 space-y-3 relative z-10">
            {remoteAvatarUrl ? (
              <img
                src={remoteAvatarUrl}
                alt={displayRemoteName}
                className="w-16 h-16 rounded-full object-cover object-top ring-2 ring-humind-cobalt/60 bg-white/10"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-humind-cobalt/35 border border-humind-cobalt/50 flex items-center justify-center">
                {remoteIsAnonymous ? (
                  <EyeSlash weight="duotone" className="w-7 h-7 text-humind-lime" aria-hidden="true" />
                ) : (
                  <span className="text-base font-bold text-white">{getInitials(displayRemoteName)}</span>
                )}
              </div>
            )}

            <div className="space-y-1 max-w-md">
              <p className="text-base font-semibold text-white">{displayRemoteName}</p>
              <p className="text-xs text-white/75 leading-relaxed">
                {isClosed
                  ? 'Sesi telah berakhir.'
                  : `Klik tombol di bawah untuk bergabung ke ruang ${
                      isVideoSession ? 'Video Call' : 'Voice Call'
                    } terenkripsi secara 2 arah.`}
              </p>
            </div>

            {!isClosed && (
              <button
                type="button"
                onClick={handleJoinCall}
                disabled={connState === 'connecting'}
                className="mt-1 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-humind-lime text-humind-ink hover:bg-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60 shadow-lg"
              >
                {connState === 'connecting' ? (
                  <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : isVideoSession ? (
                  <VideoCamera weight="fill" className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Phone weight="fill" className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {connState === 'connecting'
                    ? 'Menghubungkan...'
                    : isVideoSession
                      ? 'Gabung Video Call'
                      : 'Gabung Voice Call'}
                </span>
              </button>
            )}
          </div>
        ) : viewMode === 'split' && !activeScreenShare ? (
          /* Mode Split: 2 Layar Kanan–Kiri (50 / 50) */
          <div
            className={`flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 px-3 sm:px-4 py-1 relative z-10 ${
              isFullscreen ? 'min-h-0' : 'min-h-[220px] sm:min-h-[260px]'
            }`}
          >
            <ParticipantTile
              name={displayRemoteName}
              subtitle={remoteSubtitle}
              avatarUrl={remoteAvatarUrl}
              isAnonymous={remoteIsAnonymous}
              track={activeRemoteTrack}
              isLocal={false}
              isSpeaking={isRemoteSpeaking}
              isMicMuted={hasRemoteParticipant ? remoteMicMuted : false}
              showMicStatus={hasRemoteParticipant}
              className="rounded-2xl border border-white/15 min-h-[155px] sm:min-h-[200px] h-full w-full"
            />
            <ParticipantTile
              name={localLabel}
              subtitle={localSubtitle}
              avatarUrl={null}
              isAnonymous={false}
              track={activeLocalTrack}
              isLocal
              mirrored={mirrorLocal}
              isSpeaking={isLocalSpeaking}
              isMicMuted={!micEnabled}
              showMicStatus
              className="rounded-2xl border border-white/15 min-h-[155px] sm:min-h-[200px] h-full w-full"
            />
          </div>
        ) : (
          /* Mode Fokus (Spotlight + PiP yang bisa diklik untuk swap) atau Screen Share */
          <div className="flex-1 relative min-h-[220px] sm:min-h-[260px]">
            <ParticipantTile
              name={mainParticipant.name}
              subtitle={mainParticipant.subtitle}
              avatarUrl={mainParticipant.avatarUrl}
              isAnonymous={mainParticipant.isAnonymous}
              track={mainParticipant.track}
              isLocal={mainParticipant.isLocal}
              mirrored={mirrorLocal}
              fit={mainParticipant.fit}
              isSpeaking={mainParticipant.isSpeaking}
              isMicMuted={mainParticipant.isMicMuted}
              showMicStatus={mainParticipant.showMicStatus}
              className="absolute inset-0 w-full h-full"
            />

            {/* PiP Pojok Kanan Bawah */}
            <ParticipantTile
              name={pipParticipant.name}
              subtitle={pipParticipant.subtitle}
              avatarUrl={pipParticipant.avatarUrl}
              isAnonymous={pipParticipant.isAnonymous}
              track={pipParticipant.track}
              isLocal={pipParticipant.isLocal}
              mirrored={mirrorLocal}
              isSpeaking={pipParticipant.isSpeaking}
              isMicMuted={pipParticipant.isMicMuted}
              showMicStatus={pipParticipant.showMicStatus}
              compact
              onClick={activeScreenShare ? undefined : () => setSwapSpotlight((prev) => !prev)}
              clickTitle={
                activeScreenShare
                  ? undefined
                  : 'Klik untuk tukar tampilan layar utama dan kotak kecil'
              }
              className={`absolute bottom-2.5 right-2.5 sm:bottom-3 sm:right-3 z-20 rounded-2xl border-2 border-white/30 shadow-2xl transition-transform ${
                activeScreenShare ? '' : 'hover:scale-[1.03]'
              } ${isFullscreen ? 'w-28 sm:w-52 aspect-video' : 'w-24 sm:w-40 aspect-video'}`}
            />
          </div>
        )}

        {/* Error / Media Notice Banner */}
        {(callError || mediaNotice) && (
          <div
            role="alert"
            className={`mx-3.5 sm:mx-4 my-2 p-3 rounded-2xl text-xs flex items-start justify-between gap-2.5 relative z-30 ${
              callError
                ? 'bg-rose-950/90 border border-rose-400/40 text-rose-100'
                : 'bg-amber-950/85 border border-amber-400/40 text-amber-100'
            }`}
          >
            <div className="flex items-start gap-2">
              <WarningCircle weight="fill" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="leading-relaxed">{callError || mediaNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setCallError('');
                setMediaNotice('');
              }}
              className="text-white/70 hover:text-white shrink-0"
              aria-label="Tutup pesan"
            >
              <X weight="bold" className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Bottom Controls Bar (when connected) */}
        {isConnected && (
          <div className="p-3.5 sm:p-4 pt-2 flex flex-wrap items-center justify-between gap-2 relative z-30 bg-gradient-to-t from-humind-ink/90 to-transparent">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {/* Mic Toggle */}
              <button
                type="button"
                onClick={handleToggleMic}
                disabled={isTogglingMic}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold transition-colors backdrop-blur-md border disabled:opacity-60 ${
                  micEnabled
                    ? 'bg-humind-cobalt border-humind-cobalt text-white hover:bg-humind-cobalt-dark'
                    : 'bg-humind-ink/70 border-white/20 text-white hover:bg-white/20'
                }`}
              >
                {micEnabled ? (
                  <Microphone weight="fill" className="w-4 h-4" />
                ) : (
                  <MicrophoneSlash weight="fill" className="w-4 h-4" />
                )}
                <span>{micEnabled ? 'Mic Aktif' : 'Mic Mati'}</span>
              </button>

              {/* Camera Toggle */}
              {isVideoSession && (
                <button
                  type="button"
                  onClick={handleToggleCamera}
                  disabled={isTogglingCam}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold transition-colors backdrop-blur-md border disabled:opacity-60 ${
                    camEnabled
                      ? 'bg-humind-cobalt border-humind-cobalt text-white hover:bg-humind-cobalt-dark'
                      : 'bg-humind-ink/70 border-white/20 text-white hover:bg-white/20'
                  }`}
                >
                  {camEnabled ? (
                    <VideoCamera weight="fill" className="w-4 h-4" />
                  ) : (
                    <VideoCameraSlash weight="fill" className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">
                    {camEnabled ? 'Kamera Aktif' : 'Nyalakan Kamera'}
                  </span>
                </button>
              )}

              {/* Background Blur Toggle */}
              {isVideoSession && (
                <button
                  type="button"
                  onClick={handleToggleBlur}
                  disabled={!camEnabled || isTogglingBlur}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold transition-colors backdrop-blur-md border disabled:opacity-45 disabled:cursor-not-allowed ${
                    blurEnabled
                      ? 'bg-white/20 border-humind-lime/60 text-humind-lime'
                      : 'bg-humind-ink/70 border-white/20 text-white/85 hover:bg-white/15'
                  }`}
                  title={
                    camEnabled
                      ? 'Buramkan latar belakang kamera untuk privasi'
                      : 'Nyalakan kamera untuk mengaktifkan Blur'
                  }
                >
                  {isTogglingBlur ? (
                    <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkle weight="fill" className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">{blurEnabled ? 'Blur Aktif' : 'Blur'}</span>
                </button>
              )}

              {/* Mirror Toggle */}
              {isVideoSession && (
                <button
                  type="button"
                  onClick={() => setMirrorLocal((prev) => !prev)}
                  disabled={!camEnabled}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold transition-colors backdrop-blur-md border disabled:opacity-45 disabled:cursor-not-allowed ${
                    camEnabled && mirrorLocal
                      ? 'bg-white/20 border-white/30 text-humind-lime'
                      : 'bg-humind-ink/70 border-white/20 text-white/80 hover:bg-white/15'
                  }`}
                  title={
                    camEnabled
                      ? 'Cerminkan tampilan kamera sendiri'
                      : 'Nyalakan kamera untuk mengatur Mirror'
                  }
                >
                  <FlipHorizontal weight="bold" className="w-4 h-4" />
                  <span className="hidden md:inline">Mirror</span>
                </button>
              )}

              {/* Screen Share (Khusus Psikolog) */}
              {allowScreenShare && (
                <button
                  type="button"
                  onClick={handleToggleScreenShare}
                  disabled={isTogglingScreen}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold transition-colors backdrop-blur-md border disabled:opacity-60 ${
                    screenShareEnabled
                      ? 'bg-humind-lime border-humind-lime text-humind-ink'
                      : 'bg-humind-ink/70 border-white/20 text-white/90 hover:bg-white/15'
                  }`}
                  title="Bagikan layar materi/latihan ke klien"
                >
                  <MonitorArrowUp weight="bold" className="w-4 h-4" />
                  <span className="hidden md:inline">
                    {screenShareEnabled ? 'Stop Share' : 'Bagikan Layar'}
                  </span>
                </button>
              )}

              {/* Device Picker Button + Popover */}
              <div ref={deviceMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    const next = !showDeviceMenu;
                    setShowDeviceMenu(next);
                    if (next) refreshDevices();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold transition-colors backdrop-blur-md border ${
                    showDeviceMenu
                      ? 'bg-white text-humind-ink border-white'
                      : 'bg-humind-ink/70 border-white/20 text-white/90 hover:bg-white/15'
                  }`}
                  title="Pilih Kamera, Mikrofon, & Speaker"
                >
                  <SlidersHorizontal weight="bold" className="w-4 h-4" />
                  <span className="hidden lg:inline">Perangkat</span>
                </button>

                {showDeviceMenu && (
                  <div className="fixed inset-x-3 bottom-20 sm:absolute sm:inset-x-auto sm:bottom-12 sm:left-0 sm:w-80 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-white/15 p-4 shadow-2xl space-y-3 z-50 text-left">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-white">Pengaturan Perangkat</p>
                      <button
                        type="button"
                        onClick={() => setShowDeviceMenu(false)}
                        className="text-white/60 hover:text-white p-0.5"
                        aria-label="Tutup pengaturan perangkat"
                      >
                        <X weight="bold" className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {isVideoSession && (
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-white/70 block">
                          Kamera
                        </label>
                        <select
                          value={activeVideoId}
                          onChange={(e) => handleSwitchDevice('videoinput', e.target.value)}
                          className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-humind-lime"
                        >
                          {videoDevices.length === 0 ? (
                            <option value="" className="text-humind-ink">
                              Kamera default
                            </option>
                          ) : (
                            videoDevices.map((d, idx) => (
                              <option
                                key={d.deviceId || idx}
                                value={d.deviceId}
                                className="text-humind-ink"
                              >
                                {d.label || `Kamera ${idx + 1}`}
                              </option>
                            ))
                          )}
                        </select>
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-white/70 block">
                        Mikrofon
                      </label>
                      <select
                        value={activeAudioInId}
                        onChange={(e) => handleSwitchDevice('audioinput', e.target.value)}
                        className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-humind-lime"
                      >
                        {audioInputDevices.length === 0 ? (
                          <option value="" className="text-humind-ink">
                            Mikrofon default
                          </option>
                        ) : (
                          audioInputDevices.map((d, idx) => (
                            <option
                              key={d.deviceId || idx}
                              value={d.deviceId}
                              className="text-humind-ink"
                            >
                              {d.label || `Mikrofon ${idx + 1}`}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    {audioOutputDevices.length > 0 && (
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-white/70 block">
                          Speaker / Output Audio
                        </label>
                        <select
                          value={activeAudioOutId}
                          onChange={(e) => handleSwitchDevice('audiooutput', e.target.value)}
                          className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-humind-lime"
                        >
                          {audioOutputDevices.map((d, idx) => (
                            <option
                              key={d.deviceId || idx}
                              value={d.deviceId}
                              className="text-humind-ink"
                            >
                              {d.label || `Speaker ${idx + 1}`}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Quick Chat Drawer Button (Hanya saat Mode Fullscreen) */}
              {isFullscreen && onSendChat && (
                <button
                  type="button"
                  onClick={() => setShowFullscreenChat((prev) => !prev)}
                  className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors backdrop-blur-md border ${
                    showFullscreenChat
                      ? 'bg-white text-humind-ink border-white'
                      : 'bg-humind-ink/70 border-white/20 text-white hover:bg-white/20'
                  }`}
                >
                  <ChatCircleText weight="fill" className="w-4 h-4" />
                  <span>Chat</span>
                  {!showFullscreenChat && fullscreenUnreadCount > 0 && (
                    <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-humind-crisis-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums-clean">
                      {fullscreenUnreadCount}
                    </span>
                  )}
                </button>
              )}

              {/* Leave Call Button */}
              <button
                type="button"
                onClick={disconnectRoom}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-humind-crisis-600 hover:bg-humind-crisis-700 text-white text-xs font-semibold transition-colors shadow-sm"
              >
                <PhoneDisconnect weight="fill" className="w-4 h-4" />
                <span>Keluar Call</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Quick Chat Side Drawer (Full overlay on mobile, side panel on tablet/desktop) */}
      {isFullscreen && showFullscreenChat && onSendChat && (
        <aside className="fixed inset-0 sm:static sm:w-96 sm:max-w-[85vw] h-full bg-white text-humind-ink sm:border-l border-humind-neutral-200 flex flex-col shrink-0 z-50">
          <div className="px-4 py-3.5 border-b border-humind-neutral-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ChatCircleText weight="duotone" className="w-4 h-4 text-humind-cobalt shrink-0" />
              <h3 className="font-sans text-sm font-semibold text-humind-ink truncate">
                Chat Terenkripsi
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowFullscreenChat(false)}
              className="w-7 h-7 rounded-full hover:bg-humind-surface text-humind-neutral-500 flex items-center justify-center"
              aria-label="Tutup panel chat"
            >
              <X weight="bold" className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-humind-surface/50">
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
                      className="p-3 rounded-2xl bg-humind-crisis-50 border border-humind-crisis-200 text-xs text-humind-crisis-700 space-y-1"
                    >
                      <p className="font-bold flex items-center gap-1.5">
                        <ShieldWarning weight="fill" className="w-4 h-4 shrink-0" />
                        <span>Kartu Rujukan Krisis</span>
                      </p>
                      <p className="leading-relaxed">{msg.body}</p>
                    </div>
                  );
                }
                const isMe = msg.sender_role === localRole;
                const read = isMe
                  ? isMessageReadByPeer(msg, { peerReadUpToIso, latestPeerMessageIso })
                  : false;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] px-3.5 py-2 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words ${
                        isMe
                          ? 'bg-humind-cobalt text-white rounded-br-md'
                          : 'bg-white text-humind-ink border border-humind-neutral-200/80 rounded-bl-md'
                      }`}
                    >
                      <p>{msg.body}</p>
                    </div>
                    <span className="text-[10px] text-humind-neutral-400 mt-1 px-1 inline-flex items-center tabular-nums-clean">
                      <span>
                        {isMe ? 'Kamu' : displayRemoteName} · {formatMessageTime(msg.sent_at)}
                      </span>
                      {isMe && <MessageReadTicks isRead={read} />}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="py-10 text-center text-xs text-humind-neutral-500">
                Belum ada pesan.
              </div>
            )}
            <div ref={fsChatEndRef} />
          </div>

          {peerTypingName && <TypingIndicatorBanner peerName={peerTypingName} />}

          <form
            onSubmit={handleFsChatSubmit}
            className="p-3 bg-white border-t border-humind-neutral-100 flex items-center gap-2"
          >
            <input
              type="text"
              value={fsChatInput}
              onChange={(e) => {
                setFsChatInput(e.target.value);
                onTypingInput?.(e.target.value);
              }}
              disabled={isClosed || isFsSending}
              placeholder={isClosed ? 'Sesi ditutup.' : 'Tulis pesan...'}
              className="flex-1 min-w-0 px-3.5 py-2 rounded-full border border-humind-neutral-200 text-base sm:text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt disabled:bg-humind-surface"
            />
            <button
              type="submit"
              disabled={isClosed || isFsSending || !fsChatInput.trim()}
              className="w-9 h-9 rounded-full bg-humind-cobalt hover:bg-humind-cobalt-dark text-white flex items-center justify-center shrink-0 disabled:opacity-50 transition-colors"
              aria-label="Kirim pesan"
            >
              <PaperPlaneTilt weight="fill" className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </div>
  );
}
