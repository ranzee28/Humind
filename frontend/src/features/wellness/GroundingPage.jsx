import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowLeft,
  Play,
  Pause,
  ArrowCounterClockwise,
  Wind,
  CheckCircle,
  ArrowUpRight,
  SpeakerHigh,
  SpeakerSlash,
  Heart,
} from '@phosphor-icons/react';
import Button, { ActionPill } from '../../components/common/Button';

const DURATION_OPTIONS = [
  { seconds: 60, label: '60 dtk' },
  { seconds: 120, label: '2 mnt' },
  { seconds: 180, label: '3 mnt' },
];

const BREATHING_PRESETS = [
  {
    id: 'box',
    name: 'Box 4–4–4–4',
    tag: 'Redakan panik & fokus',
    badge: 'Box Breathing 4–4–4–4',
    phases: [
      {
        key: 'inhale',
        short: 'Tarik',
        title: 'Tarik napas perlahan',
        instruction: 'Hirup udara lewat hidung selama 4 hitungan, rasakan dada dan perut mengembang tenang.',
        duration: 4,
        scale: 1.13,
        ringScale: 1.12,
        toneHz: 261.63, // C4
      },
      {
        key: 'hold1',
        short: 'Tahan',
        title: 'Tahan dengan lembut',
        instruction: 'Biarkan bahumu rileks tanpa menegangkan rahang atau pundak.',
        duration: 4,
        scale: 1.13,
        ringScale: 1.14,
        toneHz: 329.63, // E4
      },
      {
        key: 'exhale',
        short: 'Embus',
        title: 'Embuskan perlahan',
        instruction: 'Keluarkan udara lembut lewat mulut, lepaskan ketegangan dari tubuhmu.',
        duration: 4,
        scale: 0.9,
        ringScale: 0.92,
        toneHz: 220.0, // A3
      },
      {
        key: 'hold2',
        short: 'Jeda',
        title: 'Diam sejenak',
        instruction: 'Istirahatkan pikiranmu sejenak sebelum memulai tarikan napas berikutnya.',
        duration: 4,
        scale: 0.9,
        ringScale: 0.9,
        toneHz: 196.0, // G3
      },
    ],
  },
  {
    id: 'calm478',
    name: 'Tenang 4–7–8',
    tag: 'Cemas & sebelum tidur',
    badge: 'Teknik Relaksasi 4–7–8',
    phases: [
      {
        key: 'inhale',
        short: 'Tarik',
        title: 'Tarik napas halus',
        instruction: 'Hirup perlahan lewat hidung selama 4 hitungan dengan bahu tetap turun.',
        duration: 4,
        scale: 1.13,
        ringScale: 1.12,
        toneHz: 261.63,
      },
      {
        key: 'hold1',
        short: 'Tahan',
        title: 'Tahan dengan tenang',
        instruction: 'Tahan 7 hitungan secara rileks — biarkan ritme jantung ikut melambat.',
        duration: 7,
        scale: 1.13,
        ringScale: 1.15,
        toneHz: 329.63,
      },
      {
        key: 'exhale',
        short: 'Embus',
        title: 'Embus panjang perlahan',
        instruction: 'Hembuskan perlahan lewat mulut selama 8 hitungan sampai terasa lega.',
        duration: 8,
        scale: 0.89,
        ringScale: 0.9,
        toneHz: 196.0,
      },
    ],
  },
  {
    id: 'relief',
    name: 'Lega 4–2–6',
    tag: 'Rileks cepat harian',
    badge: 'Napas Lega 4–2–6',
    phases: [
      {
        key: 'inhale',
        short: 'Tarik',
        title: 'Tarik napas nyaman',
        instruction: 'Hirup udara lewat hidung 4 hitungan tanpa perlu dipaksakan terlalu penuh.',
        duration: 4,
        scale: 1.12,
        ringScale: 1.11,
        toneHz: 261.63,
      },
      {
        key: 'hold1',
        short: 'Jeda',
        title: 'Jeda ringan',
        instruction: 'Berhenti sejenak 2 hitungan sambil melemaskan telapak tangan.',
        duration: 2,
        scale: 1.12,
        ringScale: 1.12,
        toneHz: 329.63,
      },
      {
        key: 'exhale',
        short: 'Embus',
        title: 'Embus lebih panjang',
        instruction: 'Keluarkan napas lebih panjang (6 hitungan) untuk mengaktifkan respons tenang tubuh.',
        duration: 6,
        scale: 0.9,
        ringScale: 0.91,
        toneHz: 220.0,
      },
    ],
  },
];

const POST_CHECK_OPTIONS = [
  {
    id: 'calm',
    label: 'Lebih Tenang',
    feedback: 'Bagus sekali. Simpan ritme tenang ini untuk melanjutkan aktivitasmu pelan-pelan.',
  },
  {
    id: 'lighter',
    label: 'Cukup Lega',
    feedback: 'Langkah kecil yang berarti. Kamu bisa catat perasaanmu di Mood Tracker atau ulangi 1 siklus lagi.',
  },
  {
    id: 'anxious',
    label: 'Masih Cemas',
    feedback: 'Tidak apa-apa, rasa cemas kadang butuh ruang cerita yang lebih panjang. Kamu bisa mengulangi latihan atau berbincang dengan praktisi kami.',
  },
];

// Rounded-square SVG perimeter path (clockwise starting top-center)
const SQUIRCLE_TRACK_PATH =
  'M 170 26 H 246 Q 314 26 314 94 V 246 Q 314 314 246 314 H 94 Q 26 314 26 246 V 94 Q 26 26 94 26 Z';

function playSoftChime(audioCtxRef, freqHz) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqHz, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.75);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

function getPhaseState(phases, elapsedSeconds) {
  const cycleTotal = phases.reduce((sum, p) => sum + p.duration, 0);
  const cycleNumber = Math.floor(elapsedSeconds / cycleTotal) + 1;
  let secInCycle = elapsedSeconds % cycleTotal;
  let cumulative = 0;

  for (let i = 0; i < phases.length; i += 1) {
    const p = phases[i];
    if (secInCycle < cumulative + p.duration) {
      const elapsedInPhase = secInCycle - cumulative;
      return {
        cycleTotal,
        cycleNumber,
        phaseIndex: i,
        phase: p,
        countdown: p.duration - elapsedInPhase,
        elapsedInPhase,
        cycleStartFraction: cumulative / cycleTotal,
        cycleEndFraction: (cumulative + p.duration) / cycleTotal,
      };
    }
    cumulative += p.duration;
  }

  const last = phases[phases.length - 1];
  return {
    cycleTotal,
    cycleNumber,
    phaseIndex: phases.length - 1,
    phase: last,
    countdown: 1,
    elapsedInPhase: last.duration - 1,
    cycleStartFraction: 0,
    cycleEndFraction: 1,
  };
}

export default function GroundingPage() {
  const [presetId, setPresetId] = useState('box');
  const [totalDuration, setTotalDuration] = useState(60);
  const [isActive, setIsActive] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [postMood, setPostMood] = useState(null);

  const containerRef = useRef(null);
  const coreRef = useRef(null);
  const outerRingRef = useRef(null);
  const midRingRef = useRef(null);
  const waveArcRef = useRef(null);
  const trackPathRef = useRef(null);
  const orbRef = useRef(null);
  const orbHaloRef = useRef(null);
  const activeTweensRef = useRef([]);
  const audioCtxRef = useRef(null);

  const preset = useMemo(
    () => BREATHING_PRESETS.find((p) => p.id === presetId) || BREATHING_PRESETS[0],
    [presetId]
  );

  const isCompleted = elapsed >= totalDuration;
  const remaining = Math.max(0, totalDuration - elapsed);
  const sessionProgressPct = Math.min(100, (elapsed / totalDuration) * 100);

  const phaseState = useMemo(
    () => getPhaseState(preset.phases, isCompleted ? 0 : elapsed),
    [preset.phases, elapsed, isCompleted]
  );

  // Subtle entrance animation with GSAP
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !containerRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.gs-enter',
        { y: 14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  // Initialize SVG track stroke & orb at top-center
  useEffect(() => {
    const pathEl = trackPathRef.current;
    if (!pathEl) return;
    const totalLen = pathEl.getTotalLength();
    pathEl.style.strokeDasharray = `${totalLen}`;
    if (!isActive && elapsed === 0) {
      pathEl.style.strokeDashoffset = `${totalLen}`;
      const pt = pathEl.getPointAtLength(0);
      if (orbRef.current) {
        orbRef.current.setAttribute('cx', pt.x);
        orbRef.current.setAttribute('cy', pt.y);
      }
      if (orbHaloRef.current) {
        orbHaloRef.current.setAttribute('cx', pt.x);
        orbHaloRef.current.setAttribute('cy', pt.y);
      }
    }
  }, [presetId, isActive, elapsed]);

  // Timer tick (deterministic 1s step)
  useEffect(() => {
    if (!isActive || isCompleted) return undefined;
    const id = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= totalDuration) {
          setIsActive(false);
          return totalDuration;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isActive, isCompleted, totalDuration]);

  // GSAP Breathing & Vector Path Tracer Engine
  useEffect(() => {
    // Kill previous phase tweens cleanly
    activeTweensRef.current.forEach((tw) => tw && tw.kill());
    activeTweensRef.current = [];

    const pathEl = trackPathRef.current;
    const totalLen = pathEl ? pathEl.getTotalLength() : 0;

    if (!isActive) {
      if (elapsed === 0 || isCompleted) {
        const settleTw = gsap.to(
          [coreRef.current, midRingRef.current, outerRingRef.current].filter(Boolean),
          {
            scale: 1,
            rotation: 0,
            duration: 0.6,
            ease: 'power2.out',
          }
        );
        activeTweensRef.current.push(settleTw);
        if (isCompleted && pathEl && totalLen > 0) {
          gsap.to(pathEl, { strokeDashoffset: 0, duration: 0.5, ease: 'power2.out' });
        }
      }
      return undefined;
    }

    // Play soft harmonic cue on phase boundary if audio enabled
    if (soundEnabled && phaseState.elapsedInPhase === 0) {
      playSoftChime(audioCtxRef, phaseState.phase.toneHz);
    }

    // Only trigger smooth phase tween at start of phase OR when resuming mid-phase
    const remainingPhaseSecs = Math.max(0.2, phaseState.countdown);
    const { phase, cycleStartFraction, cycleEndFraction, elapsedInPhase } = phaseState;
    const currentFrac =
      cycleStartFraction +
      (elapsedInPhase / phase.duration) * (cycleEndFraction - cycleStartFraction);

    const coreTw = gsap.to(coreRef.current, {
      scale: phase.scale,
      duration: remainingPhaseSecs,
      ease: 'sine.inOut',
    });

    const midTw = gsap.to(midRingRef.current, {
      scale: phase.ringScale,
      rotation: phase.key === 'inhale' ? 12 : phase.key === 'exhale' ? 0 : 12,
      duration: remainingPhaseSecs,
      ease: 'sine.inOut',
    });

    const outerTw = gsap.to(outerRingRef.current, {
      scale: phase.ringScale * 1.04,
      rotation: phase.key === 'inhale' ? -10 : phase.key === 'exhale' ? 0 : -10,
      opacity: phase.key === 'inhale' || phase.key === 'hold1' ? 0.55 : 0.25,
      duration: remainingPhaseSecs,
      ease: 'sine.inOut',
    });

    const waveTw = waveArcRef.current
      ? gsap.to(waveArcRef.current, {
          rotation: phase.key === 'inhale' ? '+=18' : '+=10',
          transformOrigin: '50% 50%',
          duration: remainingPhaseSecs,
          ease: 'none',
        })
      : null;

    activeTweensRef.current.push(coreTw, midTw, outerTw, waveTw);

    // Smoothly trace the SVG squircle perimeter & move the mint orb along the vector path
    if (pathEl && totalLen > 0) {
      const proxy = { frac: currentFrac };
      const updateAlongPath = () => {
        const clamped = Math.min(1, Math.max(0, proxy.frac));
        pathEl.style.strokeDashoffset = `${totalLen * (1 - clamped)}`;
        const pt = pathEl.getPointAtLength(totalLen * clamped);
        if (orbRef.current) {
          orbRef.current.setAttribute('cx', pt.x);
          orbRef.current.setAttribute('cy', pt.y);
        }
        if (orbHaloRef.current) {
          orbHaloRef.current.setAttribute('cx', pt.x);
          orbHaloRef.current.setAttribute('cy', pt.y);
        }
      };
      updateAlongPath();

      const tracerTw = gsap.to(proxy, {
        frac: cycleEndFraction,
        duration: remainingPhaseSecs,
        ease: 'none',
        onUpdate: updateAlongPath,
      });
      activeTweensRef.current.push(tracerTw);
    }

    return () => {
      activeTweensRef.current.forEach((tw) => tw && tw.kill());
    };
    // Re-trigger whenever phase transitions, preset changes, or active toggles
  }, [isActive, phaseState.phaseIndex, phaseState.cycleNumber, presetId, isCompleted, soundEnabled]);

  // Subtle celebration bloom on completion
  useEffect(() => {
    if (!isCompleted || !coreRef.current) return;
    if (soundEnabled) {
      playSoftChime(audioCtxRef, 392.0); // G4 gentle resolution
    }
    gsap.fromTo(
      coreRef.current,
      { scale: 0.94 },
      { scale: 1.03, duration: 0.45, ease: 'back.out(1.7)', yoyo: true, repeat: 1 }
    );
  }, [isCompleted, soundEnabled]);

  const handleToggle = () => {
    if (isCompleted) {
      setPostMood(null);
      setElapsed(0);
      setIsActive(true);
      return;
    }
    setIsActive((prev) => !prev);
  };

  const handleReset = () => {
    setIsActive(false);
    setElapsed(0);
    setPostMood(null);
  };

  const handleSelectPreset = (id) => {
    if (id === presetId) return;
    setIsActive(false);
    setElapsed(0);
    setPostMood(null);
    setPresetId(id);
  };

  const handleSelectDuration = (secs) => {
    if (secs === totalDuration) return;
    setIsActive(false);
    setElapsed(0);
    setPostMood(null);
    setTotalDuration(secs);
  };

  const durationLabel =
    totalDuration === 60 ? '60 Detik.' : totalDuration === 120 ? '2 Menit.' : '3 Menit.';

  const selectedPostOption = POST_CHECK_OPTIONS.find((o) => o.id === postMood);

  return (
    <div ref={containerRef} className="bg-white pb-10">
      <section className="px-3 sm:px-5 lg:px-6 pt-1">
        <div className="relative overflow-hidden max-w-[1380px] mx-auto rounded-[28px] sm:rounded-[34px] bg-humind-cobalt-deep text-white px-5 sm:px-9 lg:px-12 py-5 sm:py-7 shadow-hero flex flex-col justify-between gap-5 lg:min-h-[calc(100dvh-106px)]">
          {/* Calm Decorative Vector Contours (Background, Zero Noise) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 800 500"
            fill="none"
            className="pointer-events-none absolute -right-24 -top-24 w-[620px] h-[420px] opacity-[0.14]"
          >
            <circle cx="520" cy="220" r="240" stroke="#93EADF" strokeWidth="1" strokeDasharray="6 8" />
            <circle cx="520" cy="220" r="180" stroke="#FFFFFF" strokeWidth="1" />
            <path
              d="M120 420 C 260 310, 420 450, 620 260 C 700 185, 760 150, 820 120"
              stroke="#4ED7C7"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>

          {/* Top Bar: Compact Single Row */}
          <div className="gs-enter relative z-10 flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              {/* Duration Segmented Pill */}
              <div
                className="inline-flex items-center p-0.5 rounded-full bg-white/10 ring-1 ring-white/15"
                role="radiogroup"
                aria-label="Durasi latihan napas"
              >
                {DURATION_OPTIONS.map((opt) => {
                  const active = totalDuration === opt.seconds;
                  return (
                    <button
                      key={opt.seconds}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleSelectDuration(opt.seconds)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold tabular-nums-clean transition-colors ${
                        active
                          ? 'bg-white text-humind-ink'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Gentle Audio Cue Toggle */}
              <button
                type="button"
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (next) playSoftChime(audioCtxRef, 261.63);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold ring-1 transition-colors ${
                  soundEnabled
                    ? 'bg-humind-lime text-humind-ink ring-humind-lime'
                    : 'bg-white/10 text-white/80 hover:text-white ring-white/15'
                }`}
                aria-pressed={soundEnabled}
                title="Bunyi lonceng lembut saat pergantian fase napas"
              >
                {soundEnabled ? (
                  <SpeakerHigh weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <SpeakerSlash weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{soundEnabled ? 'Suara Aktif' : 'Suara Mati'}</span>
              </button>
            </div>
          </div>

          {/* Main Above-the-Fold 2-Column Sanctuary */}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center my-auto">
            {/* LEFT 6 COLS: Title + Presets + Live Guidance + Primary Controls (Zero Scroll!) */}
            <div className="lg:col-span-6 space-y-5 order-2 lg:order-1">
              <div className="gs-enter space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-lime">
                  <Wind weight="fill" className="w-4 h-4" aria-hidden="true" />
                  <span>{preset.badge}</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.015em] leading-[1.1] text-white">
                  Latihan Napas{' '}
                  <span className="text-humind-lime">{durationLabel}</span>
                </h1>
                <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-[46ch]">
                  Pilih ritme yang paling nyaman, lalu selaraskan napasmu dengan gerakan titik vektor di samping.
                </p>
              </div>

              {/* 3 Interactive Technique Presets */}
              <div className="gs-enter grid grid-cols-3 gap-2" role="tablist" aria-label="Pilih teknik napas">
                {BREATHING_PRESETS.map((item) => {
                  const active = item.id === presetId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectPreset(item.id)}
                      className={`text-left px-3 py-2.5 rounded-2xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime ${
                        active
                          ? 'bg-white text-humind-ink border-white shadow-soft'
                          : 'bg-white/[0.07] text-white border-white/15 hover:bg-white/[0.13]'
                      }`}
                    >
                      <span className="block text-xs font-bold leading-snug tabular-nums-clean">
                        {item.name}
                      </span>
                      <span
                        className={`block text-[10.5px] mt-0.5 leading-tight ${
                          active ? 'text-humind-neutral-600' : 'text-white/65'
                        }`}
                      >
                        {item.tag}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Live Phase Guidance Card + Phase Pills */}
              <div className="gs-enter rounded-2xl bg-white/[0.08] ring-1 ring-white/15 p-4 space-y-3.5">
                <div
                  className={`grid gap-1.5 ${
                    preset.phases.length === 4 ? 'grid-cols-4' : 'grid-cols-3'
                  }`}
                >
                  {preset.phases.map((p, idx) => {
                    const isCurrent = isActive && !isCompleted && idx === phaseState.phaseIndex;
                    return (
                      <div
                        key={p.key}
                        className={`py-1.5 px-2 rounded-xl text-center text-[11px] font-semibold tabular-nums-clean transition-all duration-300 ${
                          isCurrent
                            ? 'bg-humind-lime text-humind-ink shadow-soft'
                            : 'bg-white/10 text-white/70'
                        }`}
                      >
                        {p.short} · {p.duration}s
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-1 min-h-[54px]">
                  <h2 className="font-sans text-base sm:text-lg font-semibold text-white">
                    {isCompleted
                      ? 'Latihan selesai — terima kasih sudah berhenti sejenak.'
                      : isActive
                        ? phaseState.phase.title
                        : 'Tekan Mulai saat kamu siap'}
                  </h2>
                  <p className="text-xs sm:text-[13px] text-white/80 leading-relaxed">
                    {isCompleted
                      ? selectedPostOption
                        ? selectedPostOption.feedback
                        : 'Rasakan bahumu yang mulai turun. Bagaimana perasaanmu sekarang?'
                      : isActive
                        ? phaseState.phase.instruction
                        : 'Duduk dengan nyaman, sandarkan punggungmu, dan lemaskan kedua bahu.'}
                  </p>
                </div>

                {/* Quick Post-Session Reflection (appears only after completion) */}
                {isCompleted && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {POST_CHECK_OPTIONS.map((opt) => {
                      const picked = postMood === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPostMood(opt.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                            picked
                              ? 'bg-humind-lime text-humind-ink'
                              : 'bg-white/12 text-white/90 hover:bg-white/20'
                          }`}
                        >
                          <Heart weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Primary Action Controls — ALWAYS visible above the fold! */}
              <div className="gs-enter flex flex-wrap items-center gap-3">
                <Button
                  size="lg"
                  variant="white"
                  iconLeft={isActive ? Pause : Play}
                  onClick={handleToggle}
                  className="min-w-[178px]"
                >
                  {isCompleted
                    ? 'Ulangi Latihan'
                    : isActive
                      ? 'Jeda Latihan'
                      : elapsed > 0
                        ? 'Lanjutkan'
                        : 'Mulai Latihan'}
                </Button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full text-sm font-semibold text-white/90 hover:text-white bg-white/10 hover:bg-white/20 ring-1 ring-white/20 transition-colors active:scale-[0.98]"
                >
                  <ArrowCounterClockwise weight="bold" className="w-4 h-4" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* RIGHT 6 COLS: Interactive Custom SVG Vector + GSAP Breathing Instrument */}
            <div className="lg:col-span-6 flex flex-col items-center justify-center order-1 lg:order-2">
              <div className="gs-enter relative w-[264px] h-[264px] sm:w-[324px] sm:h-[324px] flex items-center justify-center select-none">
                {/* Custom SVG Vector Layer: Ambient Arcs + Squircle Perimeter Path + Traveling Orb */}
                <svg
                  viewBox="0 0 340 340"
                  fill="none"
                  className="absolute inset-0 w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="humindTraceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#4ED7C7" />
                      <stop offset="100%" stopColor="#93EADF" />
                    </linearGradient>
                    <radialGradient id="humindCoreGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#4ED7C7" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#1353B4" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* Soft radial aura */}
                  <circle cx="170" cy="170" r="154" fill="url(#humindCoreGlow)" />

                  {/* Rotating calm dotted arc vector */}
                  <g ref={waveArcRef}>
                    <circle
                      cx="170"
                      cy="170"
                      r="160"
                      stroke="rgba(255,255,255,0.14)"
                      strokeWidth="1.2"
                      strokeDasharray="4 10"
                    />
                  </g>

                  {/* Static faint perimeter track */}
                  <path
                    d={SQUIRCLE_TRACK_PATH}
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />

                  {/* Subtle corner markers */}
                  <circle cx="170" cy="26" r="3" fill="rgba(255,255,255,0.35)" />
                  <circle cx="314" cy="170" r="3" fill="rgba(255,255,255,0.22)" />
                  <circle cx="170" cy="314" r="3" fill="rgba(255,255,255,0.22)" />
                  <circle cx="26" cy="170" r="3" fill="rgba(255,255,255,0.22)" />

                  {/* Live GSAP-traced mint stroke */}
                  <path
                    ref={trackPathRef}
                    d={SQUIRCLE_TRACK_PATH}
                    stroke="url(#humindTraceGrad)"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  {/* Traveling Vector Orb following exact SVG path */}
                  <circle
                    ref={orbHaloRef}
                    cx="170"
                    cy="26"
                    r="11"
                    fill="#4ED7C7"
                    opacity={isActive ? '0.32' : '0.18'}
                  />
                  <circle
                    ref={orbRef}
                    cx="170"
                    cy="26"
                    r="5.5"
                    fill="#FFFFFF"
                    stroke="#4ED7C7"
                    strokeWidth="2.5"
                  />
                </svg>

                {/* GSAP Organic Concentric Breathing Layers */}
                <div
                  ref={outerRingRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute w-[204px] h-[204px] sm:w-[244px] sm:h-[244px] rounded-[52px] border border-humind-lime/30 bg-white/[0.03]"
                />
                <div
                  ref={midRingRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute w-[170px] h-[170px] sm:w-[202px] sm:h-[202px] rounded-[42px] bg-humind-cobalt/65 border border-white/20"
                />

                {/* Clickable Core Breathing Button */}
                <button
                  ref={coreRef}
                  type="button"
                  onClick={handleToggle}
                  aria-label={
                    isCompleted
                      ? 'Ulangi latihan napas'
                      : isActive
                        ? 'Jeda latihan napas'
                        : 'Mulai latihan napas'
                  }
                  className="group relative z-10 w-[134px] h-[134px] sm:w-[158px] sm:h-[158px] rounded-[34px] bg-humind-cobalt border border-white/30 hover:border-humind-lime/80 shadow-hero flex flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime focus-visible:ring-offset-2 focus-visible:ring-offset-humind-cobalt-deep cursor-pointer"
                >
                  {isCompleted ? (
                    <>
                      <CheckCircle
                        weight="fill"
                        className="w-10 h-10 text-humind-lime"
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-white mt-1">
                        Selesai
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-display text-4xl sm:text-5xl font-semibold text-white tabular-nums-clean leading-none">
                        {isActive || elapsed > 0
                          ? phaseState.countdown
                          : preset.phases[0].duration}
                      </span>
                      <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-humind-lime mt-1">
                        {isActive
                          ? phaseState.phase.short
                          : elapsed > 0
                            ? 'Jeda'
                            : 'Mulai'}
                      </span>
                      <span className="text-[10px] text-white/55 mt-0.5 tabular-nums-clean">
                        {isActive
                          ? `Siklus ${phaseState.cycleNumber}`
                          : 'Klik untuk mulai'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Compact Bottom Bar with Live Session Progress */}
          <div className="gs-enter relative z-10 pt-4 border-t border-white/10 space-y-3">
            {/* Thin Real-Time Progress Line */}
            <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-humind-lime transition-[width] duration-700 ease-out"
                style={{ width: `${sessionProgressPct}%` }}
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/75">
              <div className="flex items-center gap-3 tabular-nums-clean">
                <span>
                  Sisa waktu sesi: <strong className="text-white">{remaining} detik</strong>
                </span>
                {isActive && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-humind-lime text-[11px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-humind-lime animate-pulse" aria-hidden="true" />
                    <span>Sedang berlangsung</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 sm:gap-5">
                <Link
                  to="/self-care/mood-tracker"
                  className="inline-flex items-center gap-1 font-semibold text-white/85 hover:text-humind-lime transition-colors"
                >
                  <span>Buka Daily Mood Tracker</span>
                  <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/konseling"
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-full"
                >
                  <ActionPill tone="white" size="sm">
                    Mulai Konseling
                  </ActionPill>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
