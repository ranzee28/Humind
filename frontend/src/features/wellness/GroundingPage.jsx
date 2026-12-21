import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Play,
  Pause,
  ArrowCounterClockwise,
  Wind,
  CheckCircle,
  ArrowUpRight,
} from '@phosphor-icons/react';
import Button, { ActionPill } from '../../components/common/Button';

const TOTAL_DURATION = 60;
const PHASE_DURATION = 4;

const PHASES = [
  {
    key: 'inhale',
    short: 'Tarik',
    title: 'Tarik napas perlahan',
    instruction: 'Hirup udara lewat hidung selama 4 hitungan, rasakan paru-parumu mengembang.',
    scale: 1.18,
  },
  {
    key: 'hold1',
    short: 'Tahan',
    title: 'Tahan dengan lembut',
    instruction: 'Biarkan bahumu rileks tanpa menegangkan rahang atau dada.',
    scale: 1.18,
  },
  {
    key: 'exhale',
    short: 'Embus',
    title: 'Embuskan perlahan',
    instruction: 'Keluarkan udara lembut lewat mulut, lepaskan ketegangan dari tubuhmu.',
    scale: 0.84,
  },
  {
    key: 'hold2',
    short: 'Jeda',
    title: 'Diam sejenak',
    instruction: 'Istirahatkan pikiranmu sebelum memulai tarikan napas berikutnya.',
    scale: 0.84,
  },
];

export default function GroundingPage() {
  const [isActive, setIsActive] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const isCompleted = elapsed >= TOTAL_DURATION;
  const remaining = Math.max(0, TOTAL_DURATION - elapsed);

  // Deterministic Box Breathing calculation (immune to StrictMode double-updater skips)
  const cycleSecond = elapsed % (PHASE_DURATION * PHASES.length);
  const phaseIndex = Math.floor(cycleSecond / PHASE_DURATION);
  const currentPhase = PHASES[phaseIndex];
  const phaseCountdown = PHASE_DURATION - (cycleSecond % PHASE_DURATION);

  useEffect(() => {
    if (!isActive || isCompleted) return;
    const id = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= TOTAL_DURATION) {
          setIsActive(false);
          return TOTAL_DURATION;
        }
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [isActive, isCompleted]);

  const handleToggle = () => {
    if (isCompleted) {
      setElapsed(0);
      setIsActive(true);
      return;
    }
    setIsActive((prev) => !prev);
  };

  const handleReset = () => {
    setIsActive(false);
    setElapsed(0);
  };

  const visualScale = isActive ? currentPhase.scale : 1;

  return (
    <div className="bg-white pb-16">
      <section className="px-3 sm:px-5 lg:px-6 pt-1">
        <div className="max-w-[1400px] mx-auto rounded-[28px] sm:rounded-[36px] bg-humind-cobalt-deep text-white px-6 sm:px-10 lg:px-14 py-8 sm:py-12 shadow-hero min-h-[calc(100dvh-116px)] flex flex-col justify-between gap-10">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>

            <div className="inline-flex items-center gap-2 text-xs font-semibold text-humind-lime">
              <Wind weight="duotone" className="w-4 h-4" aria-hidden="true" />
              <span>Metode Box Breathing 4-4-4-4</span>
            </div>
          </div>

          {/* Center Sanctuary */}
          <div className="max-w-2xl mx-auto w-full text-center space-y-8">
            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold tracking-[-0.015em] leading-[1.12] text-white">
                Panic Grounding{' '}
                <span className="text-humind-lime">60 Detik.</span>
              </h1>
              <p className="text-sm sm:text-base text-white/75 leading-relaxed max-w-[46ch] mx-auto">
                Ikuti ritme kotak napas di bawah ini. Tidak perlu terburu-buru, cukup selaraskan napasmu dengan gerakan yang tenang.
              </p>
            </div>

            {/* Concentric Squircle Breathing Visualizer (echoes grounding-calm.jpg) */}
            <div className="py-6 flex items-center justify-center min-h-[270px] sm:min-h-[300px]">
              <div className="relative flex items-center justify-center">
                {/* Outer ripple */}
                <motion.div
                  aria-hidden="true"
                  animate={{
                    scale: visualScale * 1.06,
                    opacity: isActive ? 0.3 : 0.16,
                  }}
                  transition={{ duration: 3.6, ease: [0.4, 0, 0.2, 1] }}
                  className="absolute w-64 h-64 sm:w-72 sm:h-72 rounded-[56px] border border-humind-primary-300/60"
                />

                {/* Middle ripple */}
                <motion.div
                  aria-hidden="true"
                  animate={{
                    scale: visualScale,
                    opacity: isActive ? 0.55 : 0.3,
                  }}
                  transition={{ duration: 3.6, ease: [0.4, 0, 0.2, 1] }}
                  className="absolute w-52 h-52 sm:w-60 sm:h-60 rounded-[44px] bg-humind-cobalt/45 border border-white/20"
                />

                {/* Core Breathing Box */}
                <motion.div
                  animate={{ scale: visualScale }}
                  transition={{ duration: 3.6, ease: [0.4, 0, 0.2, 1] }}
                  className="relative z-10 w-40 h-40 sm:w-44 sm:h-44 rounded-[34px] bg-humind-cobalt border border-white/25 shadow-hero flex flex-col items-center justify-center gap-1"
                >
                  {isCompleted ? (
                    <>
                      <CheckCircle weight="duotone" className="w-10 h-10 text-humind-lime" aria-hidden="true" />
                      <span className="text-xs font-semibold text-white/90 mt-1">
                        Selesai 60s
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-display text-5xl font-semibold text-white tabular-nums-clean leading-none">
                        {isActive ? phaseCountdown : '4'}
                      </span>
                      <span className="text-xs font-semibold tracking-wider uppercase text-humind-lime mt-1">
                        {isActive ? currentPhase.short : 'Siap'}
                      </span>
                    </>
                  )}
                </motion.div>
              </div>
            </div>

            {/* Phase Step Indicators */}
            <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
              {PHASES.map((p, idx) => {
                const isCurrent = isActive && idx === phaseIndex;
                return (
                  <div
                    key={p.key}
                    className={`py-2 px-2 rounded-full text-xs font-semibold transition-colors duration-300 ${
                      isCurrent
                        ? 'bg-humind-lime text-humind-ink'
                        : 'bg-white/10 text-white/65'
                    }`}
                  >
                    {p.short} · 4s
                  </div>
                );
              })}
            </div>

            {/* Guidance Text */}
            <div className="space-y-1.5 min-h-[60px]">
              <h2 className="font-sans text-lg sm:text-xl font-semibold text-white">
                {isCompleted
                  ? 'Satu menit penuh telah selesai.'
                  : isActive
                    ? currentPhase.title
                    : 'Tekan mulai saat kamu siap'}
              </h2>
              <p className="text-xs sm:text-sm text-white/75 max-w-[48ch] mx-auto leading-relaxed">
                {isCompleted
                  ? 'Rasakan bahumu yang mulai turun. Kamu boleh mengulangi sesi ini atau mencatat kondisimu hari ini.'
                  : isActive
                    ? currentPhase.instruction
                    : 'Duduk dengan nyaman, sandarkan punggungmu, dan lemaskan kedua bahu.'}
              </p>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Button
                size="lg"
                variant="white"
                iconLeft={isActive ? Pause : Play}
                onClick={handleToggle}
                className="min-w-[170px]"
              >
                {isCompleted ? 'Ulangi 60 Detik' : isActive ? 'Jeda Latihan' : 'Mulai Latihan'}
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

          {/* Bottom Progress & Next Calm Action */}
          <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/75">
            <span className="tabular-nums-clean">
              Sisa waktu sesi: <strong className="text-white">{remaining} detik</strong>
            </span>

            <div className="flex flex-wrap items-center gap-5">
              <Link
                to="/wellness"
                className="inline-flex items-center gap-1 font-semibold text-white/85 hover:text-humind-lime transition-colors"
              >
                <span>Buka Daily Mood Tracker</span>
                <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
              <Link
                to="/psychologists"
                className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-full"
              >
                <ActionPill tone="white" size="sm">
                  Mulai Konseling
                </ActionPill>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
