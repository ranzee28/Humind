import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';

const SLIDE_DURATION_MS = 5500;
const EASE_HUMIND = [0.22, 1, 0.36, 1];

const AUTH_SLIDES = [
  {
    id: 'safe-space',
    image: '/images/auth-slide-safe.jpg',
    alt: 'Ilustrasi editorial mahasiswa menulis jurnal dengan tenang di ruang aman bernuansa biru cobalt',
    tag: 'Ruang Aman Pikiran',
    title: 'Cerita tanpa takut dihakimi.',
    desc: 'Semua psikolog klinis Humind terverifikasi izin praktik aktif (SIPP) dari HIMPSI dan menjunjung penuh kode etik kerahasiaan.',
  },
  {
    id: 'anonymous-mode',
    image: '/images/auth-slide-anon.jpg',
    alt: 'Ilustrasi editorial percakapan telekonseling yang hangat dan terlindungi dengan mode anonim',
    tag: 'Mode Curhat Anonim',
    title: 'Privasi terjaga dengan nama samaran.',
    desc: 'Aktifkan nama alias kapan saja. Psikolog hanya melihat nama samaranmu sementara data administratif tetap aman terenkripsi.',
  },
  {
    id: 'gentle-growth',
    image: '/images/auth-slide-grow.jpg',
    alt: 'Ilustrasi editorial seseorang merawat tanaman yang mulai tumbuh sebagai simbol pemulihan bertahap',
    tag: 'Pulih Sesuai Ritmemu',
    title: 'Langkah kecil tetap berarti.',
    desc: 'Mulai dari sesi chat, suara, atau video 50 menit penuh. Kamu bebas mengatur tempo perjalanan pemulihanmu sendiri.',
  },
];

export default function AuthIllustrationSlider() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const current = AUTH_SLIDES[index];

  useEffect(() => {
    if (isPaused || prefersReducedMotion) return;
    const timer = setInterval(() => {
      setDirection(1);
      setIndex((prev) => (prev + 1) % AUTH_SLIDES.length);
    }, SLIDE_DURATION_MS);

    return () => clearInterval(timer);
  }, [isPaused, prefersReducedMotion]);

  const goToSlide = (nextIdx) => {
    setDirection(nextIdx > index ? 1 : -1);
    setIndex(nextIdx);
  };

  const handlePrev = () => {
    setDirection(-1);
    setIndex((prev) => (prev - 1 + AUTH_SLIDES.length) % AUTH_SLIDES.length);
  };

  const handleNext = () => {
    setDirection(1);
    setIndex((prev) => (prev + 1) % AUTH_SLIDES.length);
  };

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="relative h-full rounded-[28px] sm:rounded-[34px] bg-humind-cobalt text-white p-7 sm:p-10 lg:p-12 flex flex-col justify-between overflow-hidden shadow-hero ring-1 ring-humind-cobalt/20"
      aria-roledescription="carousel"
      aria-label="Nilai utama ruang aman Humind"
    >
      {/* Top Progress Pills + Prev/Next */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-1 max-w-[220px]" role="tablist" aria-label="Pilih ilustrasi">
          {AUTH_SLIDES.map((slide, idx) => {
            const isActive = idx === index;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Slide ${idx + 1}: ${slide.tag}`}
                onClick={() => goToSlide(idx)}
                className="relative h-1.5 flex-1 rounded-full bg-white/20 overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime"
              >
                {isActive && (
                  <motion.span
                    key={`${slide.id}-${isPaused}`}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: isPaused || prefersReducedMotion ? 1 : 1 }}
                    transition={
                      isPaused || prefersReducedMotion
                        ? { duration: 0.2 }
                        : { duration: SLIDE_DURATION_MS / 1000, ease: 'linear' }
                    }
                    className="absolute inset-0 bg-humind-lime origin-left rounded-full"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Ilustrasi sebelumnya"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime"
          >
            <ArrowLeft weight="bold" className="w-3.5 h-3.5 text-white" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Ilustrasi berikutnya"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime"
          >
            <ArrowRight weight="bold" className="w-3.5 h-3.5 text-white" />
          </button>
        </div>
      </div>

      {/* Middle Bespoke Seamless Editorial Illustration */}
      <div className="relative flex-1 flex items-center justify-center my-2 min-h-[280px] sm:min-h-[340px]">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={current.id}
            custom={direction}
            initial={{ opacity: 0, x: direction * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -24 }}
            transition={{ duration: 0.45, ease: EASE_HUMIND }}
            className="w-full max-w-[600px] aspect-[4/3] overflow-hidden"
            style={{
              maskImage: 'radial-gradient(ellipse 92% 92% at 50% 52%, black 66%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 92% 92% at 50% 52%, black 66%, transparent 100%)',
            }}
          >
            <img
              src={current.image}
              alt={current.alt}
              className="w-full h-full object-cover object-[50%_54%] scale-[1.36] sm:scale-[1.4] select-none pointer-events-none"
              draggable={false}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Editorial Copy */}
      <div className="relative z-10 min-h-[126px] flex flex-col justify-end">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: EASE_HUMIND }}
            className="space-y-2.5 max-w-md"
          >
            <span className="inline-block text-xs font-semibold text-humind-lime">
              {current.tag}
            </span>
            <h2 className="font-display text-2xl sm:text-[30px] font-semibold tracking-[-0.015em] leading-[1.16] text-white">
              {current.title}
            </h2>
            <p className="text-sm text-white/80 leading-relaxed">
              {current.desc}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
