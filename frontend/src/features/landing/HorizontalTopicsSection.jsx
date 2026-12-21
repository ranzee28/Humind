import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useMotionValueEvent,
  useReducedMotion,
} from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
} from '@phosphor-icons/react';

const NAVBAR_HEIGHT = 72;

function TopicCard({ topic, isActive, onActivate }) {
  const Icon = topic.icon;

  return (
    <article
      onMouseEnter={onActivate}
      onFocus={onActivate}
      onClick={onActivate}
      className={`snap-start shrink-0 w-[82vw] max-w-[320px] sm:w-[340px] sm:max-w-none lg:w-[360px] rounded-[24px] sm:rounded-[26px] p-5 sm:p-7 flex flex-col justify-between min-h-[250px] sm:min-h-[300px] lg:min-h-[320px] transition-all duration-300 ease-humind cursor-pointer ${
        isActive
          ? 'bg-humind-cobalt text-white shadow-hero sm:-translate-y-1'
          : 'bg-white text-humind-ink ring-1 ring-humind-ink/[0.06] hover:ring-humind-cobalt/30'
      }`}
    >
      <div className="space-y-4 sm:space-y-6">
        <div
          className={`w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center transition-colors duration-300 ${
            isActive
              ? 'bg-white/15 text-humind-lime'
              : 'bg-humind-primary-50 text-humind-cobalt'
          }`}
        >
          <Icon weight="duotone" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h3
            className={`font-sans text-[17px] sm:text-[19px] font-semibold tracking-[-0.01em] leading-snug ${
              isActive ? 'text-white' : 'text-humind-ink'
            }`}
          >
            {topic.title}
          </h3>
          <p
            className={`text-xs sm:text-sm leading-relaxed ${
              isActive ? 'text-white/85' : 'text-humind-neutral-600'
            }`}
          >
            {topic.desc}
          </p>
        </div>
      </div>

      <div className="pt-4 sm:pt-6 mt-4 sm:mt-6 border-t border-current/10 flex items-center justify-between gap-3">
        <span
          className={`text-[11px] font-semibold tracking-wide tabular-nums-clean ${
            isActive ? 'text-white/70' : 'text-humind-neutral-400'
          }`}
        >
          {topic.tag}
        </span>
        <Link
          to={`/psychologists?specialty=${topic.id}`}
          className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
            isActive
              ? 'text-humind-lime hover:text-white'
              : 'text-humind-cobalt hover:text-humind-ink'
          }`}
        >
          <span>Lihat psikolog</span>
          <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

/**
 * Sticky scroll-driven horizontal pan across all viewport sizes (mobile -> 4K):
 * Vertical scroll pins this section beneath the 72px Navbar and pans smoothly
 * through all 6 topics before releasing into the next vertical section.
 */
function StickyHorizontalDeck({ topics, activeTopicId, setActiveTopicId }) {
  const sectionRef = useRef(null);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const [maxTranslate, setMaxTranslate] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const measure = () => {
      if (!viewportRef.current || !trackRef.current) return;
      const distance = Math.max(
        0,
        trackRef.current.scrollWidth - viewportRef.current.clientWidth
      );
      setMaxTranslate(distance);
    };

    measure();
    const observer = new ResizeObserver(measure);
    if (viewportRef.current) observer.observe(viewportRef.current);
    if (trackRef.current) observer.observe(trackRef.current);
    window.addEventListener('resize', measure);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [topics.length]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 72px', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 30,
    mass: 0.35,
  });

  // Gentle dwell at entry (0..0.06) and exit (0.94..1) so first & last cards settle naturally
  const x = useTransform(smoothProgress, [0.06, 0.94], [0, -maxTranslate]);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const normalized = Math.min(1, Math.max(0, (latest - 0.06) / 0.88));
    const idx = Math.min(topics.length - 1, Math.floor(normalized * topics.length));
    if (idx !== activeIndex) {
      setActiveIndex(idx);
      setActiveTopicId(topics[idx].id);
    }
  });

  const scrollByStep = (direction) => {
    if (!sectionRef.current || maxTranslate <= 0) return;
    const step = (maxTranslate + 220) / Math.max(1, topics.length - 1);
    window.scrollBy({
      top: direction === 'right' ? step : -step,
      behavior: 'smooth',
    });
  };

  // Proportional vertical scroll runway so pan speed stays comfortable on both phones and wide monitors
  const runwayExtra = maxTranslate > 0 ? Math.round(maxTranslate * 0.95 + 220) : 0;
  const runwayHeight =
    maxTranslate > 0
      ? `calc(100dvh - ${NAVBAR_HEIGHT}px + ${runwayExtra}px)`
      : 'auto';

  const isAtEnd = activeIndex >= topics.length - 1;

  return (
    <section
      ref={sectionRef}
      style={{ height: runwayHeight }}
      className="relative bg-humind-surface/70 border-y border-humind-neutral-100"
    >
      <div
        className="sticky flex flex-col justify-center overflow-hidden py-5 sm:py-8"
        style={{
          top: `${NAVBAR_HEIGHT}px`,
          height: `calc(100dvh - ${NAVBAR_HEIGHT}px)`,
        }}
      >
        <div className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-8 lg:space-y-10">
          {/* Header Row — Stacks cleanly on mobile without squeezing controls */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6">
            <div className="space-y-2 sm:space-y-3 max-w-xl">
              <span className="inline-block text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-humind-cobalt">
                Fokus Konseling
              </span>
              <h2 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.015em] leading-[1.15] text-humind-ink">
                Apa yang sedang mengganjal pikiranmu akhir-akhir ini?
              </h2>
              <p className="text-xs sm:text-base text-humind-neutral-600 leading-relaxed max-w-[52ch]">
                Scroll ke bawah untuk menelusuri seluruh 6 topik utama yang paling sering didampingi psikolog kami.
              </p>
            </div>

            <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-humind-ink tabular-nums-clean">
                  {String(activeIndex + 1).padStart(2, '0')} / {String(topics.length).padStart(2, '0')}
                </span>
                <div className="w-20 sm:w-24 h-1 rounded-full bg-humind-neutral-200 overflow-hidden">
                  <motion.div
                    style={{ scaleX: smoothProgress }}
                    className="h-full bg-humind-cobalt origin-left rounded-full"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollByStep('left')}
                  aria-label="Geser topik ke kiri"
                  className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white text-humind-ink border border-humind-neutral-200 hover:border-humind-cobalt hover:text-humind-cobalt flex items-center justify-center transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
                >
                  <ArrowLeft weight="bold" className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollByStep('right')}
                  aria-label="Geser topik ke kanan"
                  className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-humind-ink text-white hover:bg-humind-cobalt flex items-center justify-center transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
                >
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Horizontal Pan Track */}
          <div ref={viewportRef} className="relative overflow-hidden py-1 sm:py-2">
            <motion.div
              ref={trackRef}
              style={{ x }}
              className="flex gap-4 sm:gap-6 w-max pr-4 sm:pr-10 will-change-transform"
            >
              {topics.map((topic) => (
                <TopicCard
                  key={topic.id}
                  topic={topic}
                  isActive={activeTopicId === topic.id}
                  onActivate={() => setActiveTopicId(topic.id)}
                />
              ))}
            </motion.div>
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-20 bg-gradient-to-l from-[#F7F9FC] via-[#F7F9FC]/60 to-transparent transition-opacity duration-300 ${
                isAtEnd ? 'opacity-0' : 'opacity-100'
              }`}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Fallback deck ONLY when user has enabled OS-level prefers-reduced-motion.
 */
function ReducedMotionDeck({ topics, activeTopicId, setActiveTopicId }) {
  const deckRef = useRef(null);

  const scrollDeck = (direction) => {
    if (!deckRef.current) return;
    deckRef.current.scrollBy({
      left: direction === 'left' ? -310 : 310,
      behavior: 'smooth',
    });
  };

  return (
    <section className="py-20 bg-humind-surface/70 border-y border-humind-neutral-100">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="space-y-3 max-w-xl">
            <span className="inline-block text-xs font-semibold uppercase tracking-[0.16em] text-humind-cobalt">
              Fokus Konseling
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.015em] leading-[1.14] text-humind-ink">
              Apa yang sedang mengganjal pikiranmu akhir-akhir ini?
            </h2>
            <p className="text-sm text-humind-neutral-600 leading-relaxed max-w-[52ch]">
              Geser ke samping untuk melihat seluruh 6 topik utama yang didampingi psikolog kami.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollDeck('left')}
              aria-label="Geser topik ke kiri"
              className="w-10 h-10 rounded-full bg-white text-humind-ink border border-humind-neutral-200 flex items-center justify-center active:scale-95"
            >
              <ArrowLeft weight="bold" className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollDeck('right')}
              aria-label="Geser topik ke kanan"
              className="w-10 h-10 rounded-full bg-humind-ink text-white flex items-center justify-center active:scale-95"
            >
              <ArrowRight weight="bold" className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={deckRef}
          className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          {topics.map((topic) => (
            <TopicCard
              key={topic.id}
              topic={topic}
              isActive={activeTopicId === topic.id}
              onActivate={() => setActiveTopicId(topic.id)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function HorizontalTopicsSection({ topics }) {
  const [activeTopicId, setActiveTopicId] = useState(topics[0]?.id || 'burnout-tugas');
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <ReducedMotionDeck
        topics={topics}
        activeTopicId={activeTopicId}
        setActiveTopicId={setActiveTopicId}
      />
    );
  }

  return (
    <StickyHorizontalDeck
      topics={topics}
      activeTopicId={activeTopicId}
      setActiveTopicId={setActiveTopicId}
    />
  );
}
