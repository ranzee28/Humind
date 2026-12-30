import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  MagnifyingGlass,
  Briefcase,
  CalendarBlank,
  ArrowLeft,
  ArrowUpRight,
  X,
  EyeSlash,
  Clock,
  Info,
  Tag,
  Compass,
  Stethoscope,
  ChatsCircle,
  Check,
  Question,
} from '@phosphor-icons/react';
import Button, { ActionPill } from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import ApproachInfoModal from './ApproachInfoModal';
import BookingPreviewModal, {
  PractitionerAvatar,
  METHOD_META,
} from './BookingPreviewModal';
import {
  SPECIALTIES,
  COUNSELING_DURATION_MINUTES,
  PROVIDER_TIER_PRICING,
  getTierPricing,
  getExperienceTier,
  getExperienceLabel,
  getPractitionerProfilePath,
  getTierPath,
  formatRupiah,
} from '../../data/specialties';
import {
  catalogApi,
  mapBackendPractitioner,
  mapBackendSlotsToUpcomingDates,
  getFirstAvailableSlotLabelFromDates,
} from '../../lib/humindApi';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const TIER_TABS = [
  { id: 'psychologist', label: 'Psikolog' },
  { id: 'counselor', label: 'Konselor Sebaya' },
];

const TOPIC_FILTER_TABS = [
  { slug: 'all', label: 'Semua Topik' },
  ...SPECIALTIES.map((s) => ({
    slug: s.slug,
    label: s.short_label,
  })),
];

const SPECIALTY_MAP = Object.fromEntries(
  SPECIALTIES.map((s) => [s.slug, s.display_name])
);

const SPECIALTY_SHORT_MAP = Object.fromEntries(
  SPECIALTIES.map((s) => [s.slug, s.short_label || s.display_name])
);

const MAX_VISIBLE_CARD_TOPICS = 2;

function PractitionerCard({
  practitioner,
  index = 0,
  nextSlotLabel,
  onBook,
  onOpenApproachInfo,
  isPsychologistUser,
  userPsychologistId,
}) {
  const isCounselor = practitioner.provider_type === 'counselor';
  const experienceTier = getExperienceTier(practitioner);
  const experienceLabel = getExperienceLabel(practitioner);
  const tierPricing = getTierPricing(practitioner.provider_type, experienceTier);
  const profileHref = getPractitionerProfilePath(practitioner);

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, delay: Math.min(index * 0.06, 0.24), ease: EASE_HUMIND }}
      className="group p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06] hover:ring-humind-cobalt/25 hover:shadow-soft-hover hover:-translate-y-1 transition-all duration-300 ease-humind flex flex-col"
    >
      <div className="bg-white rounded-[22px] p-6 flex-1 flex flex-col justify-between gap-6">
        <div className="space-y-4">
          {/* Profile Header — Factual credentials only, zero star ratings */}
          <div className="flex items-start gap-4">
            <Link
              to={profileHref}
              className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-2xl"
              aria-label={`Lihat profil ${practitioner.full_name_with_title}`}
            >
              <PractitionerAvatar practitioner={practitioner} size="md" />
            </Link>
            <div className="min-w-0 space-y-1.5">
              <Link
                to={profileHref}
                className="block font-sans text-base font-semibold text-humind-ink hover:text-humind-cobalt transition-colors leading-snug"
              >
                {practitioner.full_name_with_title}
              </Link>
              {/* Student Topic Tags (capped at 2 with +X lainnya link to keep card heights even) */}
              {(() => {
                const allTopics = practitioner.specialty_slugs || [];
                const visibleTopics = allTopics.slice(0, MAX_VISIBLE_CARD_TOPICS);
                const hiddenTopics = allTopics.slice(MAX_VISIBLE_CARD_TOPICS);
                const hiddenTooltip = hiddenTopics
                  .map((slug) => SPECIALTY_MAP[slug] || slug)
                  .join(', ');

                return (
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1.5 pt-0.5">
                    {visibleTopics.map((slug) => (
                      <span
                        key={slug}
                        className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-humind-surface text-humind-neutral-700 leading-snug"
                      >
                        {SPECIALTY_SHORT_MAP[slug] || slug}
                      </span>
                    ))}
                    {hiddenTopics.length > 0 && (
                      <Link
                        to={profileHref}
                        title={hiddenTooltip}
                        className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-humind-primary-50 text-humind-cobalt hover:bg-humind-primary-100 transition-colors tabular-nums-clean leading-snug whitespace-nowrap"
                      >
                        +{hiddenTopics.length} lainnya
                      </Link>
                    )}
                    {experienceLabel && (
                      <span className="inline-flex items-center gap-1 text-xs text-humind-neutral-500 tabular-nums-clean whitespace-nowrap ml-0.5">
                        <Briefcase
                          weight="fill"
                          className="w-3.5 h-3.5 text-humind-cobalt shrink-0"
                          aria-hidden="true"
                        />
                        <span>{experienceLabel}</span>
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Approach & Bio */}
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 max-w-full">
              <p className="text-xs font-semibold text-humind-cobalt truncate">
                {practitioner.approach}
              </p>
              <button
                type="button"
                onClick={onOpenApproachInfo}
                aria-label="Penjelasan jenis pendekatan konseling"
                title="Lihat penjelasan pendekatan"
                className="text-humind-neutral-400 hover:text-humind-cobalt transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-full"
              >
                <Question weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-sm text-humind-neutral-600 leading-relaxed">
              {practitioner.bio_summary}
            </p>
          </div>
        </div>

        {/* Metadata & Bottom-Aligned Actions */}
        <div className="space-y-3.5 pt-4 border-t border-humind-neutral-100">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-humind-neutral-600">
              <CalendarBlank
                weight="fill"
                className="w-4 h-4 text-humind-cobalt shrink-0"
                aria-hidden="true"
              />
              <span className="font-medium text-humind-ink tabular-nums-clean">
                {nextSlotLabel || 'Lihat jadwal tersedia'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-humind-surface text-humind-ink font-semibold text-[11px] tabular-nums-clean">
              <span>{formatRupiah(tierPricing.chat.base_price_idr)} / sesi</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-humind-neutral-500">
            <span className="inline-flex items-center gap-1 tabular-nums-clean">
              <Clock
                weight="fill"
                className="w-3.5 h-3.5 text-humind-neutral-400"
                aria-hidden="true"
              />
              <span>{COUNSELING_DURATION_MINUTES} menit</span>
            </span>
            <div className="flex items-center gap-1.5">
              {practitioner.methods.map((method) => {
                const meta = METHOD_META[method];
                const Icon = meta.icon;
                return (
                  <span
                    key={method}
                    title={meta.fullLabel}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-humind-primary-50 text-humind-cobalt text-[11px] font-medium"
                  >
                    <Icon weight="fill" className="w-3 h-3" aria-hidden="true" />
                    <span>{meta.label}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={profileHref}
              className="px-4 py-2.5 rounded-full text-xs font-semibold text-humind-ink bg-humind-surface hover:bg-humind-primary-50 hover:text-humind-cobalt transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
            >
              Lihat Profil
            </Link>
            <button
              type="button"
              onClick={() => onBook(practitioner)}
              className="flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-full"
            >
              <ActionPill tone="ink" size="md" className="w-full" icon={ArrowUpRight}>
                {isPsychologistUser
                  ? userPsychologistId === practitioner.id
                    ? 'Kelola Jadwal'
                    : 'Portal Praktisi'
                  : 'Pilih Jadwal'}
              </ActionPill>
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export default function PsychologistListPage({ defaultTier = null }) {
  const navigate = useNavigate();
  const location = useLocation();
  const directoryRef = useRef(null);
  const { user, isAuthenticated, isPsychologist } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTopic = searchParams.get('specialty') || 'all';
  const validInitialTopic = TOPIC_FILTER_TABS.some((t) => t.slug === initialTopic)
    ? initialTopic
    : 'all';

  const selectedTier = TIER_TABS.some((t) => t.id === defaultTier) ? defaultTier : null;
  const [selectedTopic, setSelectedTopic] = useState(validInitialTopic);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBooking, setActiveBooking] = useState(null);
  const [isApproachInfoOpen, setIsApproachInfoOpen] = useState(false);
  const [practitioners, setPractitioners] = useState([]);
  const [slotLabels, setSlotLabels] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError('');

    catalogApi
      .getPractitioners()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data.map(mapBackendPractitioner) : [];
        setPractitioners(rows);

        // Fetch nearest available slot label per practitioner asynchronously
        rows.forEach((p) => {
          catalogApi
            .getPractitionerSlots(p.id, { days: 7 })
            .then((slotRes) => {
              if (!active) return;
              const upcoming = mapBackendSlotsToUpcomingDates(slotRes?.data?.dates || []);
              const label = getFirstAvailableSlotLabelFromDates(upcoming);
              setSlotLabels((prev) => ({ ...prev, [p.id]: label }));
            })
            .catch(() => {});
        });
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err?.message || 'Gagal memuat daftar praktisi dari server.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const paramTopic = searchParams.get('specialty');
    if (paramTopic && TOPIC_FILTER_TABS.some((t) => t.slug === paramTopic)) {
      setSelectedTopic(paramTopic);
    } else if (!paramTopic) {
      setSelectedTopic('all');
    }
  }, [searchParams]);

  // Resume pending booking automatically after user signs in or registers
  useEffect(() => {
    const pendingId = location.state?.pendingPsychologistId;
    if (isAuthenticated && pendingId && practitioners.length > 0) {
      const matched = practitioners.find((p) => p.id === pendingId || p.slug === pendingId);
      if (matched) {
        setActiveBooking(matched);
      }
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
  }, [isAuthenticated, practitioners, location.state, location.pathname, location.search, navigate]);

  const syncTopicParam = (topic) => {
    const next = new URLSearchParams(searchParams);
    next.delete('tier');
    if (topic && topic !== 'all') next.set('specialty', topic);
    else next.delete('specialty');
    setSearchParams(next, { replace: true });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTier = (tier, shouldScroll = false) => {
    const basePath = getTierPath(tier);
    const next = new URLSearchParams();
    if (selectedTopic && selectedTopic !== 'all') {
      next.set('specialty', selectedTopic);
    }
    const query = next.toString();
    navigate(query ? `${basePath}?${query}` : basePath);
    if (shouldScroll) scrollToTop();
  };

  const handleBackToTierSelection = () => {
    setSearchQuery('');
    navigate('/konseling');
    scrollToTop();
  };

  const handleSelectTopic = (slug) => {
    setSelectedTopic(slug);
    syncTopicParam(slug);
  };

  const handleSelectBooking = (practitioner) => {
    if (isPsychologist) {
      navigate(
        user?.psychologistId === practitioner.id
          ? '/psychologist/schedules'
          : '/psychologist'
      );
      return;
    }
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: location.pathname + location.search,
          pendingPsychologistId: practitioner.id,
          notice: `Masuk atau daftar terlebih dahulu untuk menjadwalkan sesi bersama ${practitioner.full_name_with_title}.`,
        },
      });
      return;
    }
    setActiveBooking(practitioner);
  };

  const filterList = (list) => {
    const q = searchQuery.trim().toLowerCase();
    return list.filter((item) => {
      if (!item.is_active) return false;
      const matchesTopic =
        selectedTopic === 'all' || item.specialty_slugs.includes(selectedTopic);
      const matchesSearch =
        !q ||
        item.full_name_with_title.toLowerCase().includes(q) ||
        item.bio_summary.toLowerCase().includes(q) ||
        item.approach.toLowerCase().includes(q) ||
        item.specialty_slugs.some((slug) =>
          (SPECIALTY_MAP[slug] || '').toLowerCase().includes(q)
        );
      return matchesTopic && matchesSearch;
    });
  };

  const allPsychologists = practitioners.filter((p) => p.provider_type !== 'counselor');
  const allCounselors = practitioners.filter((p) => p.provider_type === 'counselor');
  const filteredPsychologists = filterList(allPsychologists);
  const filteredCounselors = filterList(allCounselors);
  const activeList =
    selectedTier === 'psychologist'
      ? filteredPsychologists
      : selectedTier === 'counselor'
      ? filteredCounselors
      : [];
  const isPsychologistTier = selectedTier === 'psychologist';
  const isCounselorTier = selectedTier === 'counselor';

  return (
    <div className="bg-white pb-16">
      {/* Framed Cobalt Header Card */}
      <section className="px-3 sm:px-5 lg:px-6 pt-1 pb-8">
        <div className="max-w-[1400px] mx-auto rounded-[28px] sm:rounded-[36px] bg-humind-cobalt text-white p-7 sm:p-10 lg:p-14 shadow-hero">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-10">
            <div className="max-w-2xl space-y-4">
              {selectedTier ? (
                <button
                  type="button"
                  onClick={handleBackToTierSelection}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
                >
                  <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ganti Pilihan Layanan</span>
                </button>
              ) : (
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
                >
                  <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Kembali ke Beranda</span>
                </Link>
              )}

              <div className="space-y-3">
                {!selectedTier ? (
                  <>
                    <h1 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold tracking-[-0.015em] leading-[1.2] text-white">
                      Pilih layanan yang{' '}
                      <span className="text-humind-lime">sesuai kebutuhanmu.</span>
                    </h1>
                    <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-[54ch]">
                      Bingung mulai dari <strong>Konselor Sebaya</strong> atau <strong>Psikolog</strong>? Jawab 4 pertanyaan singkat (&lt; 1 menit) untuk dapat saran langkah awal — tanpa skor dan tanpa diagnosis.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Link
                        to="/konseling/panduan"
                        className="group/guide inline-flex items-center gap-2 px-6 py-3 rounded-full bg-humind-lime text-humind-ink hover:bg-[#5fe2d3] active:scale-[0.98] text-sm font-semibold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-humind-cobalt"
                      >
                        <span>Mulai Panduan 4 Pertanyaan</span>
                        <ArrowUpRight
                          weight="bold"
                          className="w-4 h-4 transition-transform duration-200 group-hover/guide:translate-x-0.5 group-hover/guide:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  </>
                ) : isPsychologistTier ? (
                  <>
                    <h1 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold tracking-[-0.015em] leading-[1.12] text-white">
                      Daftar{' '}
                      <span className="text-humind-lime">Psikolog.</span>
                    </h1>
                    <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-[56ch]">
                      Pendampingan lebih mendalam untuk mengurai pola emosi, pikiran, dan masalah yang terasa berat. Pilih sesuai topik dan pendekatan yang paling nyaman untukmu.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-medium text-white/90 tabular-nums-clean">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/15">
                        <Clock weight="fill" className="w-3.5 h-3.5 text-humind-lime" aria-hidden="true" />
                        <span>{COUNSELING_DURATION_MINUTES} menit</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/15">
                        <EyeSlash weight="fill" className="w-3.5 h-3.5 text-humind-lime" aria-hidden="true" />
                        <span>Klien boleh anonim · Praktisi wajib asli</span>
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <h1 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold tracking-[-0.015em] leading-[1.12] text-white">
                      Daftar{' '}
                      <span className="text-humind-lime">Konselor Sebaya.</span>
                    </h1>
                    <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-[56ch]">
                      Ruang bimbingan ringan, perencanaan aksi, dan <em>screening</em> awal dengan biaya ramah mahasiswa. Bukan layanan diagnosis — kasus lebih dalam akan diarahkan ke Psikolog.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-medium text-white/90 tabular-nums-clean">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/15">
                        <Clock weight="fill" className="w-3.5 h-3.5 text-humind-lime" aria-hidden="true" />
                        <span>{COUNSELING_DURATION_MINUTES} menit</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/15">
                        <EyeSlash weight="fill" className="w-3.5 h-3.5 text-humind-lime" aria-hidden="true" />
                        <span>Klien boleh anonim · Praktisi wajib asli</span>
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {!selectedTier && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_HUMIND }}
                className="flex items-center justify-center lg:justify-end lg:pr-4 shrink-0"
              >
                <img
                  src="/images/guide-banner-illustration.png"
                  alt="Ilustrasi mahasiswa tenang sebelum memilih layanan konseling Humind"
                  className="w-[190px] sm:w-[225px] lg:w-[255px] h-auto object-contain select-none transition-transform duration-500 ease-humind hover:-translate-y-1"
                />
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <AnimatePresence mode="wait">
          {!selectedTier ? (
            /* STEP 1: Choose Psychologist vs Counselor (practitioner list hidden until chosen) */
            <motion.div
              key="tier-selection-step"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: EASE_HUMIND }}
              className="space-y-5"
            >
              {selectedTopic !== 'all' && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-humind-primary-50 border border-humind-primary-100 text-xs font-semibold text-humind-cobalt">
                  <Tag weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Topik pilihanmu: {SPECIALTY_MAP[selectedTopic] || selectedTopic} (akan diterapkan setelah memilih layanan)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectTopic('all')}
                    className="ml-1 text-humind-neutral-500 hover:text-humind-ink"
                    aria-label="Hapus topik pilihan"
                  >
                    <X weight="bold" className="w-3 h-3" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Tier 1: Psikolog */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.04, ease: EASE_HUMIND }}
                  className="group p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06] hover:ring-humind-cobalt/30 hover:shadow-soft-hover hover:-translate-y-1 transition-all duration-300 ease-humind"
                >
                  <div className="bg-white rounded-[22px] p-7 sm:p-8 h-full flex flex-col justify-between gap-7">
                    <div className="space-y-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <div className="w-11 h-11 rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center shrink-0">
                            <Stethoscope weight="fill" className="w-6 h-6" aria-hidden="true" />
                          </div>
                          <div>
                            <h2 className="font-display text-2xl font-semibold text-humind-ink leading-tight">
                              Psikolog
                            </h2>
                            <p className="text-xs font-semibold text-humind-cobalt mt-0.5">
                              Asesmen &amp; Pendampingan Mendalam
                            </p>
                          </div>
                        </div>
                        <span className="text-right shrink-0 tabular-nums-clean">
                          <span className="block text-[11px] text-humind-neutral-500">Mulai dari</span>
                          <span className="text-sm font-bold text-humind-ink">
                            {formatRupiah(PROVIDER_TIER_PRICING.psychologist.chat.base_price_idr)}
                          </span>
                        </span>
                      </div>

                      <p className="text-sm text-humind-neutral-600 leading-relaxed lg:min-h-[46px]">
                        Pendampingan lebih spesifik &amp; mendalam bersama psikolog untuk membantu mengurai keluhan yang sedang kamu hadapi.
                      </p>

                      <ul className="space-y-2.5 pt-4 border-t border-humind-neutral-100 text-xs text-humind-neutral-700 leading-relaxed">
                        {[
                          'Cemas/stres berat, insomnia berkepanjangan, trauma, atau konflik dalam',
                          'Termasuk inventori awal (DASS-21) — hasil hanya dibaca psikologmu',
                          'Asesmen & pendampingan profesional sesuai kompetensi resmi (tanpa resep obat)',
                        ].map((point) => (
                          <li key={point} className="flex items-start gap-2.5">
                            <Check
                              weight="bold"
                              className="w-3.5 h-3.5 text-humind-cobalt shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-4 border-t border-humind-neutral-100">
                      <span className="text-xs font-medium text-humind-neutral-500 tabular-nums-clean">
                        {allPsychologists.length} psikolog tersedia
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectTier('psychologist', true)}
                        className="group/cta inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-humind-cobalt text-white hover:bg-humind-cobalt-dark active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
                      >
                        <span>Lihat Psikolog</span>
                        <ArrowUpRight
                          weight="bold"
                          className="w-3.5 h-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                </motion.div>

                {/* Tier 2: Konselor Sebaya */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.1, ease: EASE_HUMIND }}
                  className="group p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06] hover:ring-humind-ink/25 hover:shadow-soft-hover hover:-translate-y-1 transition-all duration-300 ease-humind"
                >
                  <div className="bg-white rounded-[22px] p-7 sm:p-8 h-full flex flex-col justify-between gap-7">
                    <div className="space-y-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <div className="w-11 h-11 rounded-2xl bg-humind-wellness-50 text-humind-wellness-700 flex items-center justify-center shrink-0">
                            <ChatsCircle weight="fill" className="w-6 h-6" aria-hidden="true" />
                          </div>
                          <div>
                            <h2 className="font-display text-2xl font-semibold text-humind-ink leading-tight">
                              Konselor Sebaya
                            </h2>
                            <p className="text-xs font-semibold text-humind-wellness-700 mt-0.5">
                              Bimbingan &amp; Screening Awal
                            </p>
                          </div>
                        </div>
                        <span className="text-right shrink-0 tabular-nums-clean">
                          <span className="block text-[11px] text-humind-neutral-500">Per sesi</span>
                          <span className="text-sm font-bold text-humind-ink">
                            {formatRupiah(PROVIDER_TIER_PRICING.counselor.chat.base_price_idr)}
                          </span>
                        </span>
                      </div>

                      <p className="text-sm text-humind-neutral-600 leading-relaxed lg:min-h-[46px]">
                        Bimbingan ringan untuk menata pikiran, menyusun <em>action plan</em>, dan <em>screening</em> awal dengan biaya ramah mahasiswa.
                      </p>

                      <ul className="space-y-2.5 pt-4 border-t border-humind-neutral-100 text-xs text-humind-neutral-700 leading-relaxed">
                        {[
                          'Tugas/skripsi buntu ringan, manajemen waktu, arah karier & adaptasi kampus',
                          'Pertemanan, rasa kurang percaya diri, atau butuh teman cerita terarah',
                          'Tidak mendiagnosis gangguan klinis — kasus berat akan dirujuk ke Psikolog',
                        ].map((point) => (
                          <li key={point} className="flex items-start gap-2.5">
                            <Check
                              weight="bold"
                              className="w-3.5 h-3.5 text-humind-wellness-700 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-4 border-t border-humind-neutral-100">
                      <span className="text-xs font-medium text-humind-neutral-500 tabular-nums-clean">
                        {allCounselors.length} konselor sebaya tersedia
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectTier('counselor', true)}
                        className="group/cta inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-humind-cobalt text-white hover:bg-humind-cobalt-dark active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
                      >
                        <span>Lihat Konselor Sebaya</span>
                        <ArrowUpRight
                          weight="bold"
                          className="w-3.5 h-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          ) : (
            /* STEP 2: Filtered Practitioner Directory (only shown after choosing Psikolog or Konselor Sebaya) */
            <motion.div
              key={`directory-step-${selectedTier}`}
              ref={directoryRef}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: EASE_HUMIND }}
              className="space-y-6"
            >
              {/* Controls: Quick Tier Switcher + Search */}
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleBackToTierSelection}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-humind-neutral-600 bg-white border border-humind-neutral-200 hover:text-humind-ink hover:border-humind-neutral-300 transition-colors"
                    >
                      <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ringkasan</span>
                    </button>
                    <div className="flex items-center gap-1.5" role="tablist" aria-label="Pindah tipe layanan">
                      {TIER_TABS.map((tab) => {
                        const active = selectedTier === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => handleSelectTier(tab.id, false)}
                            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                              active
                                ? 'bg-humind-ink text-white shadow-soft'
                                : 'bg-humind-surface text-humind-neutral-700 hover:bg-humind-primary-50 hover:text-humind-cobalt'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="relative w-full md:w-80">
                    <label htmlFor="practitioner-search" className="sr-only">
                      Cari {isPsychologistTier ? 'psikolog' : 'konselor sebaya'}
                    </label>
                    <MagnifyingGlass
                      weight="bold"
                      className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-humind-neutral-400 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="practitioner-search"
                      type="text"
                      placeholder={`Cari ${isPsychologistTier ? 'psikolog, pendekatan, atau topik' : 'konselor sebaya, pendekatan, atau topik'}...`}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-11 pr-10 py-2.5 rounded-full bg-humind-surface border border-humind-neutral-200/80 text-xs sm:text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:bg-white"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Hapus kata pencarian"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white text-humind-neutral-600 hover:text-humind-ink flex items-center justify-center"
                      >
                        <X weight="bold" className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Topic Filter Pills */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-humind-neutral-500 mr-1">
                    Topik Keluhan:
                  </span>
                  {TOPIC_FILTER_TABS.map((tab) => {
                    const active = selectedTopic === tab.slug;
                    return (
                      <button
                        key={tab.slug}
                        type="button"
                        onClick={() => handleSelectTopic(tab.slug)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                          active
                            ? 'bg-humind-cobalt text-white'
                            : 'bg-humind-surface text-humind-neutral-700 hover:bg-humind-primary-50 hover:text-humind-cobalt'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <p className="font-medium text-humind-neutral-500 tabular-nums-clean">
                    {isLoading
                      ? 'Memuat daftar praktisi...'
                      : `Menampilkan ${activeList.length} ${isPsychologistTier ? 'psikolog' : 'konselor sebaya'}`}
                  </p>
                  <Link
                    to="/konseling/panduan"
                    className="inline-flex items-center gap-1.5 font-semibold text-humind-cobalt hover:underline"
                  >
                    <Compass weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Masih ragu? Bantu aku pilih</span>
                  </Link>
                </div>
              </div>

              {loadError && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700">
                  {loadError}
                </div>
              )}

              {/* Directory Grid */}
              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-72 rounded-[30px] bg-humind-surface animate-pulse"
                    />
                  ))}
                </div>
              ) : activeList.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {activeList.map((item, idx) => (
                    <PractitionerCard
                      key={item.id}
                      practitioner={item}
                      index={idx}
                      nextSlotLabel={slotLabels[item.id]}
                      onBook={handleSelectBooking}
                      onOpenApproachInfo={() => setIsApproachInfoOpen(true)}
                      isPsychologistUser={isPsychologist}
                      userPsychologistId={user?.psychologistId}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-[28px] bg-humind-surface p-10 text-center space-y-4">
                  <h3 className="font-sans text-lg font-semibold text-humind-ink">
                    Belum ada {isCounselorTier ? 'konselor sebaya' : 'psikolog'} yang cocok dengan filter ini
                  </h3>
                  <p className="text-sm text-humind-neutral-600 max-w-md mx-auto">
                    Coba hapus filter bidang/topik atau pindah ke layanan {isCounselorTier ? 'Psikolog' : 'Konselor Sebaya'}.
                  </p>
                  <div className="pt-1 flex flex-wrap justify-center gap-2.5">
                    <Button
                      variant="ink"
                      size="md"
                      onClick={() => {
                        setSearchQuery('');
                        handleSelectTopic('all');
                      }}
                    >
                      Reset Filter
                    </Button>
                    <Button
                      variant="outline"
                      size="md"
                      onClick={handleBackToTierSelection}
                    >
                      Kembali ke Pilihan Layanan
                    </Button>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Calm Scope-of-Care & Ethics Notice */}
        <div className="rounded-2xl bg-humind-surface/80 border border-humind-neutral-200/70 p-4 flex items-start gap-3 text-xs text-humind-neutral-600 leading-relaxed">
          <Info
            weight="fill"
            className="w-4 h-4 text-humind-cobalt shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p>
            <strong className="text-humind-ink">Batasan layanan &amp; etika profesi:</strong>{' '}
            <strong>Konselor Sebaya</strong> melayani bimbingan biasa dan <em>screening</em> awal tanpa diagnosis.{' '}
            <strong>Psikolog</strong> melayani asesmen dan pendampingan psikologis sesuai bidang kompetensi dan kewenangan izin resmi yang dimiliki, namun <strong>tidak meresepkan obat</strong> (farmakoterapi adalah ranah psikiater/dokter).
          </p>
        </div>
      </section>

      <ApproachInfoModal
        isOpen={isApproachInfoOpen}
        providerType={isCounselorTier ? 'counselor' : 'psychologist'}
        onClose={() => setIsApproachInfoOpen(false)}
      />

      {isAuthenticated && (
        <BookingPreviewModal
          psychologist={activeBooking}
          onClose={() => setActiveBooking(null)}
        />
      )}
    </div>
  );
}
