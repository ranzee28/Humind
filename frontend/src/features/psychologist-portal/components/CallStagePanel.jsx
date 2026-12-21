import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  VideoCamera,
  VideoCameraSlash,
  Microphone,
  MicrophoneSlash,
  SlidersHorizontal,
  FlipHorizontal,
  Sparkle,
  SunDim,
  WifiHigh,
  WifiSlash,
  EyeSlash,
  User,
  BellRinging,
  X,
  WarningCircle,
  Check,
  HighDefinition,
} from '@phosphor-icons/react';

const EASE_HUMIND = [0.22, 1, 0.36, 1];
const MEDIA_PREFS_KEY = 'humind_call_media_prefs_v1';

const VIDEO_QUALITY_PRESETS = {
  sd: { label: 'SD 480p', width: 640, height: 480, frameRate: 24 },
  hd: { label: 'HD 720p', width: 1280, height: 720, frameRate: 30 },
  fhd: { label: 'FHD 1080p', width: 1920, height: 1080, frameRate: 30 },
};

const DEFAULT_PREFS = {
  mirror: true,
  quality: 'hd',
  lowLightBoost: false,
  softTouchUp: false,
  noiseSuppression: true,
  echoCancellation: true,
};

function loadMediaPrefs() {
  try {
    const raw = localStorage.getItem(MEDIA_PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function getFriendlyMediaError(err) {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Izin akses kamera/mikrofon ditolak browser. Klik ikon gembok di address bar lalu ubah izin ke Izinkan.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'Perangkat kamera atau mikrofon tidak terdeteksi. Pastikan webcam/mic sudah terhubung.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Kamera atau mikrofon sedang dipakai aplikasi lain (mis. Zoom/Meet/OBS). Tutup aplikasi lain lalu coba lagi.';
  }
  if (name === 'OverconstrainedError') {
    return 'Resolusi yang dipilih tidak didukung oleh webcam ini. Coba turunkan ke HD 720p atau SD 480p.';
  }
  return 'Tidak dapat mengakses perangkat media. Pastikan Anda membuka aplikasi lewat localhost atau HTTPS.';
}

export default function CallStagePanel({
  session,
  profile,
  isAnon,
  isTimerRunning,
  chatCollapsed,
  audioFallbackMode,
  onToggleAudioFallback,
  incomingPreviewToast,
  onDismissToast,
  onOpenChatFromNotif,
}) {
  const isVideoSession = session.counseling_method === 'video' && !audioFallbackMode;

  const [prefs, setPrefs] = useState(loadMediaPrefs);
  const [micActive, setMicActive] = useState(false);
  const [camActive, setCamActive] = useState(false);
  const [isRequestingCam, setIsRequestingCam] = useState(false);
  const [isRequestingMic, setIsRequestingMic] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  // Detected devices & actual camera stream resolution
  const [videoDevices, setVideoDevices] = useState([]);
  const [audioDevices, setAudioDevices] = useState([]);
  const [selectedVideoId, setSelectedVideoId] = useState('');
  const [selectedAudioId, setSelectedAudioId] = useState('');
  const [actualResolution, setActualResolution] = useState('');
  const [micLevel, setMicLevel] = useState(0); // 0..100

  const videoRef = useRef(null);
  const videoStreamRef = useRef(null);
  const audioStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);
  const settingsRef = useRef(null);

  // Save media preferences locally
  useEffect(() => {
    try {
      localStorage.setItem(MEDIA_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  // Close settings popover on click outside / Escape
  useEffect(() => {
    if (!showSettings) return undefined;
    const onDown = (e) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        setShowSettings(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setShowSettings(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [showSettings]);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const vids = devices.filter((d) => d.kind === 'videoinput');
      const auds = devices.filter((d) => d.kind === 'audioinput');
      setVideoDevices(vids);
      setAudioDevices(auds);
    } catch {
      // Ignore enumeration errors
    }
  }, []);

  const stopVideoStream = useCallback(() => {
    if (videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach((track) => track.stop());
      videoStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setActualResolution('');
    setCamActive(false);
  }, []);

  const stopAudioStream = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    }
    setMicLevel(0);
    setMicActive(false);
  }, []);

  // Stop all hardware tracks cleanly when leaving the room
  useEffect(() => {
    refreshDevices();
    return () => {
      stopVideoStream();
      stopAudioStream();
    };
  }, [refreshDevices, stopVideoStream, stopAudioStream]);

  // Turn off camera if switched to audio fallback mode
  useEffect(() => {
    if (!isVideoSession && camActive) {
      stopVideoStream();
    }
  }, [isVideoSession, camActive, stopVideoStream]);

  // Re-attach live stream to <video> whenever camActive or layout changes
  useEffect(() => {
    if (videoRef.current && videoStreamRef.current && camActive) {
      videoRef.current.srcObject = videoStreamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [camActive, isVideoSession, chatCollapsed]);

  const startCamera = useCallback(
    async ({ quality = prefs.quality, deviceId = selectedVideoId } = {}) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaError('Browser ini tidak mendukung akses kamera lokal. Gunakan localhost atau HTTPS.');
        return;
      }

      setMediaError('');
      setIsRequestingCam(true);
      stopVideoStream();

      const preset = VIDEO_QUALITY_PRESETS[quality] || VIDEO_QUALITY_PRESETS.hd;
      const videoConstraints = {
        width: { ideal: preset.width },
        height: { ideal: preset.height },
        frameRate: { ideal: preset.frameRate },
        ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'user' }),
      };

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });
        videoStreamRef.current = stream;

        const track = stream.getVideoTracks()[0];
        if (track) {
          const settings = track.getSettings?.() || {};
          if (settings.width && settings.height) {
            const fpsText = settings.frameRate ? ` · ${Math.round(settings.frameRate)}fps` : '';
            setActualResolution(`${settings.width}×${settings.height}${fpsText}`);
          }
          if (settings.deviceId && !deviceId) {
            setSelectedVideoId(settings.deviceId);
          }
          track.onended = () => {
            stopVideoStream();
          };
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCamActive(true);
        await refreshDevices();
      } catch (err) {
        setMediaError(getFriendlyMediaError(err));
        stopVideoStream();
      } finally {
        setIsRequestingCam(false);
      }
    },
    [prefs.quality, selectedVideoId, stopVideoStream, refreshDevices]
  );

  const startMic = useCallback(
    async ({
      deviceId = selectedAudioId,
      noiseSuppression = prefs.noiseSuppression,
      echoCancellation = prefs.echoCancellation,
    } = {}) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaError('Browser ini tidak mendukung akses mikrofon lokal. Gunakan localhost atau HTTPS.');
        return;
      }

      setMediaError('');
      setIsRequestingMic(true);
      stopAudioStream();

      const audioConstraints = {
        noiseSuppression,
        echoCancellation,
        autoGainControl: true,
        ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
      };

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: audioConstraints,
          video: false,
        });
        audioStreamRef.current = stream;

        const track = stream.getAudioTracks()[0];
        if (track) {
          const settings = track.getSettings?.() || {};
          if (settings.deviceId && !deviceId) {
            setSelectedAudioId(settings.deviceId);
          }
          track.onended = () => {
            stopAudioStream();
          };
        }

        // Live audio level meter via Web Audio API
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          audioCtxRef.current = ctx;

          const dataArr = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            analyser.getByteFrequencyData(dataArr);
            let sum = 0;
            for (let i = 0; i < dataArr.length; i += 1) {
              sum += dataArr[i];
            }
            const avg = sum / dataArr.length;
            setMicLevel(Math.min(100, Math.round((avg / 90) * 100)));
            rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
        }

        setMicActive(true);
        await refreshDevices();
      } catch (err) {
        setMediaError(getFriendlyMediaError(err));
        stopAudioStream();
      } finally {
        setIsRequestingMic(false);
      }
    },
    [
      selectedAudioId,
      prefs.noiseSuppression,
      prefs.echoCancellation,
      stopAudioStream,
      refreshDevices,
    ]
  );

  const handleToggleCamera = () => {
    if (camActive) stopVideoStream();
    else startCamera();
  };

  const handleToggleMic = () => {
    if (micActive) stopAudioStream();
    else startMic();
  };

  const handleChangeQuality = (nextQuality) => {
    setPrefs((prev) => ({ ...prev, quality: nextQuality }));
    if (camActive) {
      startCamera({ quality: nextQuality, deviceId: selectedVideoId });
    }
  };

  const handleChangeVideoDevice = (deviceId) => {
    setSelectedVideoId(deviceId);
    if (camActive) {
      startCamera({ quality: prefs.quality, deviceId });
    }
  };

  const handleChangeAudioDevice = (deviceId) => {
    setSelectedAudioId(deviceId);
    if (micActive) {
      startMic({ deviceId });
    }
  };

  const handleToggleAudioProcessing = (key) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (micActive) {
        startMic({
          deviceId: selectedAudioId,
          noiseSuppression: next.noiseSuppression,
          echoCancellation: next.echoCancellation,
        });
      }
      return next;
    });
  };

  // Compose natural Zoom-like visual filters for local video preview
  const videoFilter = [
    prefs.lowLightBoost ? 'brightness(1.16) contrast(1.06)' : '',
    prefs.softTouchUp ? 'brightness(1.05) contrast(0.96) saturate(1.06)' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const activeBars = Math.round((micLevel / 100) * 5);

  return (
    <div
      className={`rounded-[26px] bg-humind-ink text-white relative overflow-hidden flex flex-col justify-between shadow-soft transition-all duration-300 ease-humind ${
        chatCollapsed
          ? 'flex-1 min-h-[460px] lg:min-h-[560px]'
          : 'min-h-[300px] sm:min-h-[360px]'
      }`}
    >
      {/* Live Local Webcam Feed (Full Stage when Camera On) */}
      {isVideoSession && camActive && (
        <div className="absolute inset-0 bg-humind-ink">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{
              filter: videoFilter || 'none',
            }}
            className={`w-full h-full object-cover transition-transform duration-200 ${
              prefs.mirror ? '-scale-x-100' : ''
            }`}
          />
          {/* Subtle Top & Bottom Contrast Scrims so Controls Stay Crisp */}
          <div
            className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-humind-ink/70 to-transparent pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-humind-ink/85 via-humind-ink/40 to-transparent pointer-events-none"
            aria-hidden="true"
          />
          {/* Subtle soft touch-up glow */}
          {prefs.softTouchUp && (
            <div
              className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-white/[0.03] via-transparent to-humind-lime/[0.05]"
              aria-hidden="true"
            />
          )}
        </div>
      )}

      {/* Floating Incoming Message Notification while Chat is Minimized */}
      <AnimatePresence>
        {chatCollapsed && incomingPreviewToast && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.22, ease: EASE_HUMIND }}
            className="absolute top-16 right-4 sm:right-6 z-30 max-w-xs sm:max-w-sm rounded-2xl bg-white text-humind-ink p-3.5 shadow-hero ring-1 ring-humind-ink/10 space-y-2"
            role="status"
            aria-live="polite"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt">
                <BellRinging weight="fill" className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Pesan baru · {session.client_display_name}</span>
              </div>
              <button
                type="button"
                onClick={onDismissToast}
                className="text-humind-neutral-400 hover:text-humind-ink"
                aria-label="Tutup notifikasi pesan"
              >
                <X weight="bold" className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-humind-neutral-700 leading-relaxed line-clamp-2">
              “{incomingPreviewToast.body}”
            </p>
            <button
              type="button"
              onClick={onOpenChatFromNotif}
              className="text-[11px] font-semibold text-humind-cobalt hover:text-humind-ink transition-colors"
            >
              Buka ruang pesan →
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Overlay Bar */}
      <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-2 relative z-20">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-humind-ink/55 backdrop-blur-md border border-white/15 text-xs font-medium text-white/95">
            <span
              className={`w-2 h-2 rounded-full ${
                camActive || micActive || isTimerRunning
                  ? 'bg-humind-lime animate-pulse'
                  : 'bg-white/40'
              }`}
            />
            <span>
              {isVideoSession
                ? camActive
                  ? 'Pratinjau Kamera Lokal'
                  : 'Video Call DTLS-SRTP'
                : 'Voice Call (Mode Audio Stabil)'}
            </span>
          </span>

          {camActive && actualResolution && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-humind-ink/55 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-humind-lime tabular-nums-clean">
              <HighDefinition weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{actualResolution}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {session.counseling_method === 'video' && (
            <button
              type="button"
              onClick={onToggleAudioFallback}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-humind-ink/55 backdrop-blur-md border border-white/15 hover:bg-white/20 text-[11px] font-semibold text-white/95 transition-colors"
            >
              {audioFallbackMode ? (
                <>
                  <WifiSlash weight="bold" className="w-3.5 h-3.5 text-humind-lime" />
                  <span>Mode Audio Aktif</span>
                </>
              ) : (
                <>
                  <WifiHigh weight="bold" className="w-3.5 h-3.5 text-humind-lime" />
                  <span>Turunkan ke Audio</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Center Stage Content (When Camera Off: Calm Avatar + Real Mic Meter) */}
      {!(isVideoSession && camActive) ? (
        <div className="px-5 py-6 flex flex-col items-center justify-center text-center space-y-3 relative z-10 my-auto">
          <div className="relative">
            <div className="w-20 h-20 rounded-full bg-humind-cobalt ring-4 ring-humind-lime/25 flex items-center justify-center">
              {isAnon ? (
                <EyeSlash weight="duotone" className="w-9 h-9 text-humind-lime" aria-hidden="true" />
              ) : (
                <User weight="duotone" className="w-9 h-9 text-white" aria-hidden="true" />
              )}
            </div>
            {micActive && micLevel > 12 && (
              <span
                className="absolute -inset-2 rounded-full border-2 border-humind-lime/60 animate-ping pointer-events-none"
                aria-hidden="true"
              />
            )}
          </div>

          <div>
            <p className="text-base font-semibold text-white">
              {session.client_display_name}
            </p>
            <p className="text-xs text-white/70 mt-0.5 max-w-sm">
              {isAnon
                ? 'Mode Anonim melindungi identitas legal klien. Klik Nyalakan Kamera / Mic di bawah untuk mengecek perangkat Anda.'
                : 'Klik Nyalakan Kamera atau Mikrofon di bawah untuk memeriksa kesiapan perangkat Anda sebelum sesi dimulai.'}
            </p>
          </div>
        </div>
      ) : (
        /* When Camera On: Compact Client Identity Chip Top-Left Corner inside Video */
        <div className="px-4 sm:px-5 relative z-10 mt-auto pb-2 flex items-end justify-between gap-3">
          <div className="inline-flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-humind-ink/60 backdrop-blur-md border border-white/15">
            <span className="w-7 h-7 rounded-full bg-humind-cobalt flex items-center justify-center shrink-0">
              {isAnon ? (
                <EyeSlash weight="duotone" className="w-4 h-4 text-humind-lime" aria-hidden="true" />
              ) : (
                <User weight="duotone" className="w-4 h-4 text-white" aria-hidden="true" />
              )}
            </span>
            <div className="text-left">
              <p className="text-xs font-semibold text-white leading-tight">
                {session.client_display_name}
              </p>
              <p className="text-[10px] text-white/70 leading-tight mt-0.5">
                Menunggu aliran 2 arah (WebRTC)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Friendly Device Permission / Error Notice */}
      {mediaError && (
        <div
          role="alert"
          className="mx-4 sm:mx-5 mb-2 p-3 rounded-2xl bg-rose-950/90 border border-rose-400/40 text-xs text-rose-100 flex items-start justify-between gap-2.5 relative z-20"
        >
          <div className="flex items-start gap-2">
            <WarningCircle weight="duotone" className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{mediaError}</span>
          </div>
          <button
            type="button"
            onClick={() => setMediaError('')}
            className="text-rose-200 hover:text-white shrink-0"
            aria-label="Tutup pesan error perangkat"
          >
            <X weight="bold" className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Bottom Controls Bar (Zoom-Style) */}
      <div className="p-4 sm:p-5 pt-2 flex flex-wrap items-center justify-between gap-2.5 relative z-20">
        <div className="flex flex-wrap items-center gap-2">
          {/* Mic Toggle + Live Audio Bars */}
          <button
            type="button"
            onClick={handleToggleMic}
            disabled={isRequestingMic}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors backdrop-blur-md border disabled:opacity-60 ${
              micActive
                ? 'bg-humind-cobalt border-humind-cobalt text-white hover:bg-humind-cobalt-dark'
                : 'bg-humind-ink/60 border-white/20 text-white hover:bg-white/20'
            }`}
          >
            {micActive ? (
              <Microphone weight="fill" className="w-4 h-4" />
            ) : (
              <MicrophoneSlash weight="fill" className="w-4 h-4" />
            )}
            <span>
              {isRequestingMic
                ? 'Membuka Mic...'
                : micActive
                  ? 'Mikrofon Aktif'
                  : 'Nyalakan Mic'}
            </span>
            {micActive && (
              <span className="inline-flex items-end gap-[2px] h-3.5 ml-0.5" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((bar) => (
                  <span
                    key={bar}
                    className={`w-[3px] rounded-full transition-all duration-75 ${
                      bar <= activeBars ? 'bg-humind-lime' : 'bg-white/25'
                    }`}
                    style={{ height: `${bar * 2 + 4}px` }}
                  />
                ))}
              </span>
            )}
          </button>

          {/* Camera Toggle */}
          {isVideoSession && (
            <button
              type="button"
              onClick={handleToggleCamera}
              disabled={isRequestingCam}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors backdrop-blur-md border disabled:opacity-60 ${
                camActive
                  ? 'bg-humind-cobalt border-humind-cobalt text-white hover:bg-humind-cobalt-dark'
                  : 'bg-humind-ink/60 border-white/20 text-white hover:bg-white/20'
              }`}
            >
              {camActive ? (
                <VideoCamera weight="fill" className="w-4 h-4" />
              ) : (
                <VideoCameraSlash weight="fill" className="w-4 h-4" />
              )}
              <span>
                {isRequestingCam
                  ? 'Membuka Kamera...'
                  : camActive
                    ? 'Kamera Aktif'
                    : 'Nyalakan Kamera'}
              </span>
            </button>
          )}

          {/* Quick Mirror Toggle */}
          {isVideoSession && (
            <button
              type="button"
              onClick={() => setPrefs((p) => ({ ...p, mirror: !p.mirror }))}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold transition-colors backdrop-blur-md border ${
                prefs.mirror
                  ? 'bg-white/20 border-humind-lime/60 text-humind-lime'
                  : 'bg-humind-ink/60 border-white/20 text-white/85 hover:bg-white/20'
              }`}
              title="Balik tampilan kamera secara horizontal (Mirror)"
            >
              <FlipHorizontal weight="duotone" className="w-4 h-4" />
              <span className="hidden sm:inline">Mirror</span>
            </button>
          )}

          {/* Zoom-like Video & Audio Settings Popover */}
          <div className="relative" ref={settingsRef}>
            <button
              type="button"
              onClick={() => setShowSettings((prev) => !prev)}
              aria-expanded={showSettings}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold transition-colors backdrop-blur-md border ${
                showSettings
                  ? 'bg-white text-humind-ink border-white'
                  : 'bg-humind-ink/60 border-white/20 text-white/90 hover:bg-white/20'
              }`}
            >
              <SlidersHorizontal weight="duotone" className="w-4 h-4" />
              <span className="hidden sm:inline">Pengaturan</span>
            </button>

            <AnimatePresence>
              {showSettings && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97 }}
                  transition={{ duration: 0.18, ease: EASE_HUMIND }}
                  className="absolute bottom-full left-0 mb-2.5 w-[290px] sm:w-[320px] rounded-[22px] bg-white text-humind-ink p-4 shadow-hero ring-1 ring-humind-ink/10 space-y-4 z-40"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-humind-ink">
                      Pengaturan Kamera & Audio
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowSettings(false)}
                      className="w-6 h-6 rounded-full bg-humind-surface text-humind-neutral-500 hover:text-humind-ink flex items-center justify-center"
                      aria-label="Tutup pengaturan"
                    >
                      <X weight="bold" className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Resolution Preset */}
                  {isVideoSession && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-humind-neutral-500">
                        Kualitas Video
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {Object.entries(VIDEO_QUALITY_PRESETS).map(([key, meta]) => {
                          const active = prefs.quality === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handleChangeQuality(key)}
                              className={`py-1.5 px-2 rounded-xl text-[11px] font-semibold border transition-colors ${
                                active
                                  ? 'bg-humind-cobalt border-humind-cobalt text-white'
                                  : 'bg-humind-surface border-transparent text-humind-neutral-700 hover:border-humind-neutral-200'
                              }`}
                            >
                              {meta.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Appearance Toggles (Low Light, Touch-up, Mirror) */}
                  {isVideoSession && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-humind-neutral-500">
                        Tampilan Kamera
                      </p>
                      <div className="space-y-1.5">
                        {[
                          {
                            key: 'mirror',
                            label: 'Mirror (Cermin Horizontal)',
                            icon: FlipHorizontal,
                          },
                          {
                            key: 'lowLightBoost',
                            label: 'Cahaya Lembut (Low-Light)',
                            icon: SunDim,
                          },
                          {
                            key: 'softTouchUp',
                            label: 'Haluskan Tampilan (Touch-Up)',
                            icon: Sparkle,
                          },
                        ].map((item) => {
                          const Icon = item.icon;
                          const active = Boolean(prefs[item.key]);
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() =>
                                setPrefs((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                              }
                              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-humind-surface hover:bg-humind-primary-50 text-xs font-medium text-humind-ink transition-colors"
                            >
                              <span className="inline-flex items-center gap-2">
                                <Icon weight="duotone" className="w-4 h-4 text-humind-cobalt" />
                                <span>{item.label}</span>
                              </span>
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center ${
                                  active
                                    ? 'bg-humind-cobalt text-white'
                                    : 'bg-white border border-humind-neutral-200 text-transparent'
                                }`}
                              >
                                <Check weight="bold" className="w-3 h-3" />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Audio Processing */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-humind-neutral-500">
                      Kejernihan Audio
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { key: 'noiseSuppression', label: 'Redam Bising' },
                        { key: 'echoCancellation', label: 'Hapus Gema' },
                      ].map((item) => {
                        const active = Boolean(prefs[item.key]);
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => handleToggleAudioProcessing(item.key)}
                            className={`py-1.5 px-2.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                              active
                                ? 'bg-humind-primary-50 border-humind-cobalt/40 text-humind-cobalt'
                                : 'bg-humind-surface border-transparent text-humind-neutral-600'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Device Selectors (populated after browser grants permission) */}
                  {(videoDevices.length > 0 || audioDevices.length > 0) && (
                    <div className="space-y-2 pt-2 border-t border-humind-neutral-100">
                      {isVideoSession && videoDevices.length > 0 && (
                        <div className="space-y-1">
                          <label
                            htmlFor="cam-device-select"
                            className="block text-[11px] font-semibold text-humind-neutral-500"
                          >
                            Sumber Kamera
                          </label>
                          <select
                            id="cam-device-select"
                            value={selectedVideoId}
                            onChange={(e) => handleChangeVideoDevice(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-xl border border-humind-neutral-200 text-xs text-humind-ink bg-white focus:outline-none focus:ring-2 focus:ring-humind-cobalt"
                          >
                            {videoDevices.map((d, idx) => (
                              <option key={d.deviceId || idx} value={d.deviceId}>
                                {d.label || `Kamera ${idx + 1}`}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {audioDevices.length > 0 && (
                        <div className="space-y-1">
                          <label
                            htmlFor="mic-device-select"
                            className="block text-[11px] font-semibold text-humind-neutral-500"
                          >
                            Sumber Mikrofon
                          </label>
                          <select
                            id="mic-device-select"
                            value={selectedAudioId}
                            onChange={(e) => handleChangeAudioDevice(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-xl border border-humind-neutral-200 text-xs text-humind-ink bg-white focus:outline-none focus:ring-2 focus:ring-humind-cobalt"
                          >
                            {audioDevices.map((d, idx) => (
                              <option key={d.deviceId || idx} value={d.deviceId}>
                                {d.label || `Mikrofon ${idx + 1}`}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Practitioner Chip */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-humind-ink/55 backdrop-blur-md border border-white/15 text-[11px] text-white/90">
          <img
            src={profile.avatar_url}
            alt=""
            className="w-5 h-5 rounded-full object-cover"
          />
          <span className="truncate max-w-[140px]">
            {profile.full_name_with_title.split(',')[0]}
          </span>
        </div>
      </div>
    </div>
  );
}
