import React, { useState, useEffect, useMemo } from 'react';
import { Link, Navigate, useParams, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  GraduationCap,
  ShieldCheck,
  Briefcase,
  Clock,
  Info,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  Question,
  Star,
  X,
} from '@phosphor-icons/react';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import ApproachInfoModal from './ApproachInfoModal';
import BookingPreviewModal, {
  PractitionerAvatar,
  METHOD_META,
} from './BookingPreviewModal';
import {
  SPECIALTIES,
  COUNSELING_DURATION_MINUTES,
  MIN_LEAD_TIME_HOURS,
  formatPractitionerLicenses,
  getTierPricing,
  getExperienceTier,
  getExperienceLabel,
  getTierPath,
  getPractitionerProfilePath,
  formatRupiah,
} from '../../data/specialties';
import {
  catalogApi,
  mapBackendPractitioner,
  mapBackendSlotsToUpcomingDates,
} from '../../lib/humindApi';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const SPECIALTY_SHORT_MAP = Object.fromEntries(
  SPECIALTIES.map((s) => [s.slug, s.short_label || s.display_name])
);

const MAX_VISIBLE_PROFILE_TOPICS = 3;

function groupSlotsByTimeOfDay(slots) {
  const groups = {
    morning: { label: 'Pagi', slots: [] },
    afternoon: { label: 'Siang–Sore', slots: [] },
    evening: { label: 'Malam', slots: [] },
  };
  slots.forEach((slot) => {
    const hour = Number(String(slot.start_time || '00:00').split(':')[0]);
    if (hour < 12) groups.morning.slots.push(slot);
    else if (hour < 18) groups.afternoon.slots.push(slot);
    else groups.evening.slots.push(slot);
  });
  return Object.values(groups).filter((g) => g.slots.length > 0);
}

function formatReviewDate(isoDate) {
  if (!isoDate) return '';
  try {
    const safeDate = String(isoDate).includes('T')
      ? new Date(isoDate)
      : new Date(`${isoDate}T00:00:00`);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(safeDate);
  } catch {
    return String(isoDate);
  }
}

function StarRow({ rating = 5, size = 'sm' }) {
  const iconCls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`Rating ${rating} dari 5`}
    >
      {[1, 2, 3, 4, 5].map((num) => (
        <Star
          key={num}
          weight="fill"
          className={`${iconCls} ${
            num <= rating ? 'text-amber-400' : 'text-humind-neutral-200'
          }`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

function ReviewsModal({ isOpen, title, reviews, onClose }) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-humind-ink/60 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reviews-modal-title"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ duration: 0.24, ease: EASE_HUMIND }}
          className="bg-white rounded-[28px] max-w-xl w-full p-6 sm:p-7 shadow-hero ring-1 ring-humind-ink/10 relative max-h-[85vh] flex flex-col gap-5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 hover:text-humind-ink hover:bg-humind-neutral-100 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
            aria-label="Tutup semua ulasan"
          >
            <X weight="bold" className="w-4 h-4" />
          </button>

          <div className="space-y-1 pr-10">
            <h2
              id="reviews-modal-title"
              className="font-display text-xl sm:text-2xl font-bold text-humind-ink"
            >
              {title}
            </h2>
            <p className="text-xs text-humind-neutral-500 tabular-nums-clean">
              {reviews.length} ulasan klien
            </p>
          </div>

          <div className="space-y-3 overflow-y-auto pr-1">
            {reviews.map((review) => (
              <div
                key={review.id}
                className="rounded-2xl border border-humind-neutral-100 bg-humind-surface/40 p-4 space-y-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-full bg-humind-cobalt text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {review.client_initial}
                  </span>
                  <div className="space-y-0.5">
                    <StarRow rating={review.rating} />
                    <p className="text-[11px] text-humind-neutral-500 tabular-nums-clean">
                      {formatReviewDate(review.created_at)}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-humind-neutral-700 leading-relaxed">
                  {review.comment}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default function PractitionerProfilePage({ expectedTier = null }) {
  const { practitionerId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, isPsychologist } = useAuth();

  const [practitioner, setPractitioner] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [upcomingDates, setUpcomingDates] = useState([]);

  const [bioExpanded, setBioExpanded] = useState(false);
  const [showAllTopics, setShowAllTopics] = useState(false);
  const [dateWindowStart, setDateWindowStart] = useState(0);
  const [selectedDateIso, setSelectedDateIso] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isReviewsOpen, setIsReviewsOpen] = useState(false);
  const [isApproachInfoOpen, setIsApproachInfoOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setPractitioner(null);
    setReviews([]);
    setUpcomingDates([]);

    catalogApi
      .getPractitionerDetail(practitionerId)
      .then(async (res) => {
        if (!active) return;
        const mapped = mapBackendPractitioner(res?.data);
        setPractitioner(mapped);
        if (!mapped?.id) return;

        const [slotsRes, reviewsRes] = await Promise.allSettled([
          catalogApi.getPractitionerSlots(mapped.id, { days: 7 }),
          catalogApi.getPractitionerReviews(mapped.id),
        ]);

        if (!active) return;
        if (slotsRes.status === 'fulfilled') {
          setUpcomingDates(mapBackendSlotsToUpcomingDates(slotsRes.value?.data?.dates || []));
        }
        if (reviewsRes.status === 'fulfilled') {
          setReviews(Array.isArray(reviewsRes.value?.data) ? reviewsRes.value.data : []);
        }
      })
      .catch(() => {
        if (active) setPractitioner(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [practitionerId]);

  const previewReviews = reviews.slice(0, 2);

  // Nearest 4 open slots across the 7-day window (for "Jadwal Tercepat" row)
  const quickestSlots = useMemo(() => {
    const list = [];
    for (const dateItem of upcomingDates) {
      for (const slot of dateItem.slots) {
        if (slot.status === 'available') {
          list.push({
            dateIso: dateItem.isoDate,
            dateIndex: upcomingDates.indexOf(dateItem),
            slotId: slot.id,
            label: `${dateItem.relativeLabel}, ${slot.start_time} WIB`,
          });
          if (list.length >= 4) return list;
        }
      }
    }
    return list;
  }, [upcomingDates]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setBioExpanded(false);
    setShowAllTopics(false);
    setDateWindowStart(0);
    if (!practitioner || upcomingDates.length === 0) return;

    const firstWithOpen =
      upcomingDates.find((d) => d.availableCount > 0) || upcomingDates[0];
    setSelectedDateIso(firstWithOpen.isoDate);
    const firstSlot = firstWithOpen.slots.find((s) => s.status === 'available');
    setSelectedSlotId(firstSlot?.id || null);
  }, [practitioner, upcomingDates]);

  // Resume pending booking after login redirect
  useEffect(() => {
    const pendingBooking = location.state?.resumeBooking;
    if (isAuthenticated && pendingBooking && practitioner) {
      if (pendingBooking.dateIso) setSelectedDateIso(pendingBooking.dateIso);
      if (pendingBooking.slotId) setSelectedSlotId(pendingBooking.slotId);
      setIsBookingOpen(true);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [isAuthenticated, location.state, location.pathname, navigate, practitioner]);

  if (isLoading) {
    return (
      <div className="bg-white py-16 px-4">
        <div className="max-w-[1200px] mx-auto space-y-6 animate-pulse">
          <div className="h-5 w-40 rounded-full bg-humind-neutral-100" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 h-96 rounded-[28px] bg-humind-surface" />
            <div className="lg:col-span-5 h-96 rounded-[28px] bg-humind-surface" />
          </div>
        </div>
      </div>
    );
  }

  if (!practitioner) {
    return (
      <div className="bg-white py-20 px-4">
        <div className="max-w-lg mx-auto rounded-[28px] bg-humind-surface p-10 text-center space-y-4">
          <h1 className="font-display text-2xl font-semibold text-humind-ink">
            Profil tidak ditemukan
          </h1>
          <p className="text-sm text-humind-neutral-600">
            Halaman praktisi yang kamu cari tidak tersedia atau tautannya sudah berubah.
          </p>
          <div className="pt-2">
            <Link to="/konseling">
              <Button variant="primary" size="md">
                Kembali ke Pilihan Layanan
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (expectedTier && practitioner.provider_type !== expectedTier) {
    return <Navigate to={getPractitionerProfilePath(practitioner)} replace />;
  }

  const isCounselor = practitioner.provider_type === 'counselor';
  const roleLabel = isCounselor ? 'Konselor Sebaya' : 'Psikolog';
  const experienceTier = getExperienceTier(practitioner);
  const experienceLabel = getExperienceLabel(practitioner);
  const tierPricing = getTierPricing(practitioner.provider_type, experienceTier);
  const activeDate =
    upcomingDates.find((d) => d.isoDate === selectedDateIso) || upcomingDates[0];
  const activeSlot =
    activeDate?.slots?.find((s) => s.id === selectedSlotId && s.status === 'available') ||
    null;
  const slotGroups = groupSlotsByTimeOfDay(activeDate?.slots || []);
  const visibleDates = upcomingDates.slice(dateWindowStart, dateWindowStart + 4);
  const canShiftLeft = dateWindowStart > 0;
  const canShiftRight = dateWindowStart + 4 < upcomingDates.length;

  const fullBio = practitioner.bio_full || practitioner.bio_summary;
  const isLongBio = fullBio.length > 220;
  const displayedBio =
    !isLongBio || bioExpanded ? fullBio : `${fullBio.slice(0, 220).trimEnd()}...`;

  const handleSelectDate = (dateItem) => {
    setSelectedDateIso(dateItem.isoDate);
    const firstOpen = dateItem.slots.find((s) => s.status === 'available');
    setSelectedSlotId(firstOpen?.id || null);
  };

  const handlePickQuickSlot = (quick) => {
    setSelectedDateIso(quick.dateIso);
    setSelectedSlotId(quick.slotId);
    if (quick.dateIndex < dateWindowStart) {
      setDateWindowStart(quick.dateIndex);
    } else if (quick.dateIndex >= dateWindowStart + 4) {
      setDateWindowStart(Math.max(0, quick.dateIndex - 3));
    }
  };

  const handleOpenBooking = () => {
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
          from: location.pathname,
          resumeBooking: {
            dateIso: activeDate?.isoDate || null,
            slotId: activeSlot?.id || null,
          },
          notice: `Masuk atau daftar terlebih dahulu untuk menjadwalkan sesi bersama ${practitioner.full_name_with_title}.`,
        },
      });
      return;
    }
    setIsBookingOpen(true);
  };

  return (
    <div className="bg-white pb-16">
      {/* Soft Light-Blue Editorial Top Band (inspired by Bicarakan.id, tuned to Humind palette) */}
      <div className="bg-humind-primary-50/75 border-b border-humind-primary-100/80">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-20 sm:pb-24 space-y-3">
          <Link
            to={getTierPath(practitioner.provider_type)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-neutral-600 hover:text-humind-cobalt transition-colors"
          >
            <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali ke Daftar {roleLabel}</span>
          </Link>

          <h1 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-[-0.02em] text-humind-ink">
            Profil {roleLabel} {practitioner.short_name || practitioner.full_name_with_title}
          </h1>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 -mt-14 sm:-mt-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT COLUMN: Profile Details */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: EASE_HUMIND }}
            className="lg:col-span-8 space-y-9"
          >
            {/* Identity Header Overlapping Top Band */}
            <div className="flex flex-col sm:flex-row sm:items-start gap-5 sm:gap-6">
              <PractitionerAvatar
                practitioner={practitioner}
                size="lg"
                className="ring-4 ring-white shadow-soft"
              />

              <div className="space-y-2.5 sm:pt-[76px] min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-humind-ink leading-snug">
                  {practitioner.full_name_with_title}
                </h2>

                {/* Topic Pills (capped at 3 with expandable +X lainnya chip) */}
                {(() => {
                  const allTopics = practitioner.specialty_slugs || [];
                  const hasMore = allTopics.length > MAX_VISIBLE_PROFILE_TOPICS;
                  const visibleTopics =
                    showAllTopics || !hasMore
                      ? allTopics
                      : allTopics.slice(0, MAX_VISIBLE_PROFILE_TOPICS);
                  const hiddenCount = allTopics.length - MAX_VISIBLE_PROFILE_TOPICS;

                  return (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {visibleTopics.map((slug) => (
                        <Link
                          key={slug}
                          to={`${getTierPath(practitioner.provider_type)}?specialty=${slug}`}
                          className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-humind-primary-50 text-humind-cobalt hover:bg-humind-primary-100 transition-colors"
                        >
                          {SPECIALTY_SHORT_MAP[slug] || slug}
                        </Link>
                      ))}
                      {hasMore && (
                        <button
                          type="button"
                          onClick={() => setShowAllTopics((prev) => !prev)}
                          className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-humind-surface text-humind-neutral-700 hover:bg-humind-primary-50 hover:text-humind-cobalt transition-colors tabular-nums-clean"
                        >
                          {showAllTopics ? 'Ringkas' : `+${hiddenCount} lainnya`}
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Section: Tentang [Nama] */}
            <section className="space-y-5 pt-2">
              <h3 className="font-display text-lg sm:text-xl font-bold text-humind-ink">
                Tentang {practitioner.short_name || practitioner.full_name_with_title}
              </h3>

              {/* Credentials Grid (Psychologist shows Education + License; Konselor Sebaya shows Education only) */}
              <div
                className={`grid grid-cols-1 ${
                  isCounselor ? '' : 'sm:grid-cols-2'
                } gap-5 pb-5 border-b border-humind-neutral-100`}
              >
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-humind-ink">
                    <GraduationCap
                      weight="fill"
                      className="w-5 h-5 text-humind-cobalt shrink-0"
                      aria-hidden="true"
                    />
                    <span>Pendidikan</span>
                  </div>
                  <ul className="space-y-1.5 pl-4 text-xs sm:text-sm text-humind-neutral-600 list-disc marker:text-humind-neutral-400">
                    {(practitioner.education_history || [practitioner.education]).map(
                      (edu) => (
                        <li key={edu}>{edu}</li>
                      )
                    )}
                  </ul>
                </div>

                {!isCounselor && (
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 text-sm font-semibold text-humind-ink">
                      <ShieldCheck
                        weight="fill"
                        className="w-5 h-5 text-humind-cobalt shrink-0"
                        aria-hidden="true"
                      />
                      <span>Nomor Izin Praktik</span>
                    </div>
                    <p className="text-xs sm:text-sm text-humind-neutral-600 leading-relaxed tabular-nums-clean break-words">
                      {formatPractitionerLicenses(practitioner) || 'Belum dicantumkan'}
                    </p>
                    {experienceLabel && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-humind-neutral-500 pt-0.5 tabular-nums-clean">
                        <span className="inline-flex items-center gap-1">
                          <Briefcase weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                          <span>{experienceLabel}</span>
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Bio with Expand Toggle */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-xs font-semibold text-humind-cobalt">
                    {practitioner.approach}
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsApproachInfoOpen(true)}
                    className="inline-flex items-center justify-center rounded-full text-humind-cobalt/80 hover:text-humind-cobalt transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
                    aria-label="Penjelasan jenis pendekatan konseling"
                    title="Lihat penjelasan pendekatan"
                  >
                    <Question weight="fill" className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-sm sm:text-[15px] text-humind-neutral-700 leading-relaxed">
                  {displayedBio}{' '}
                  {isLongBio && (
                    <button
                      type="button"
                      onClick={() => setBioExpanded((prev) => !prev)}
                      className="font-semibold text-humind-cobalt hover:underline ml-0.5"
                    >
                      {bioExpanded ? 'Tampilkan lebih ringkas' : 'Lihat lebih banyak'}
                    </button>
                  )}
                </p>
              </div>
            </section>

            {/* Section: Jadwal Tercepat & Metode */}
            <section className="space-y-4 pt-5 border-t border-humind-neutral-100">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base sm:text-lg font-bold text-humind-ink">
                  Jadwal Tercepat
                </h3>
                <span className="text-xs text-humind-neutral-500">
                  Klik slot untuk memilih
                </span>
              </div>

              {quickestSlots.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {quickestSlots.map((quick) => {
                    const isPicked =
                      activeDate?.isoDate === quick.dateIso &&
                      selectedSlotId === quick.slotId;
                    return (
                      <button
                        key={`${quick.dateIso}-${quick.slotId}`}
                        type="button"
                        onClick={() => handlePickQuickSlot(quick)}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-semibold tabular-nums-clean transition-all text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                          isPicked
                            ? 'bg-humind-primary-50 border-humind-cobalt text-humind-cobalt shadow-soft'
                            : 'bg-white border-humind-neutral-200 text-humind-neutral-700 hover:border-humind-cobalt/50 hover:text-humind-cobalt'
                        }`}
                      >
                        {quick.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-humind-neutral-500">
                  Belum ada slot terbuka dalam 7 hari ke depan.
                </p>
              )}

              {/* Supported Methods Row (follows methods enabled on practitioner profile) */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs sm:text-sm text-humind-neutral-700">
                <span className="text-humind-neutral-500 font-medium">Melayani via:</span>
                {practitioner.methods.map((method) => {
                  const meta = METHOD_META[method];
                  const Icon = meta.icon;
                  return (
                    <span
                      key={method}
                      className="inline-flex items-center gap-1.5 font-semibold text-humind-ink"
                    >
                      <Icon
                        weight="fill"
                        className="w-4 h-4 text-humind-cobalt shrink-0"
                        aria-hidden="true"
                      />
                      <span>{meta.fullLabel}</span>
                    </span>
                  );
                })}
              </div>
            </section>

            {/* Section: Reviews [Role] [Nama] */}
            {reviews.length > 0 && (
              <section className="space-y-4 pt-5 border-t border-humind-neutral-100">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg sm:text-xl font-bold text-humind-ink">
                    Reviews {roleLabel} {practitioner.short_name || practitioner.full_name_with_title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsReviewsOpen(true)}
                    className="text-xs sm:text-sm font-semibold text-humind-cobalt hover:underline whitespace-nowrap"
                  >
                    Lihat Semua
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {previewReviews.map((review) => {
                    const isLong = review.comment.length > 96;
                    const shortComment = isLong
                      ? `${review.comment.slice(0, 96).trimEnd()}...`
                      : review.comment;
                    return (
                      <article
                        key={review.id}
                        className="rounded-2xl border border-humind-neutral-100 bg-white p-5 space-y-3 hover:border-humind-cobalt/25 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-10 h-10 rounded-full bg-humind-cobalt text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {review.client_initial}
                          </span>
                          <StarRow rating={review.rating} />
                        </div>
                        <p className="text-xs sm:text-sm text-humind-neutral-600 leading-relaxed">
                          {shortComment}{' '}
                          {isLong && (
                            <button
                              type="button"
                              onClick={() => setIsReviewsOpen(true)}
                              className="font-semibold text-humind-cobalt hover:underline"
                            >
                              Lihat lebih banyak
                            </button>
                          )}
                        </p>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Calm Scope-of-Care Box */}
            <div className="rounded-2xl bg-humind-surface/80 border border-humind-neutral-200/70 p-4 flex items-start gap-3 text-xs text-humind-neutral-600 leading-relaxed">
              <Info
                weight="fill"
                className="w-4 h-4 text-humind-cobalt shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-humind-ink mb-0.5">
                  Cakupan &amp; Batasan Layanan
                </p>
                <p>{practitioner.scope_summary}</p>
              </div>
            </div>
          </motion.div>

          {/* RIGHT STICKY COLUMN: Jadwal Praktik Widget */}
          <motion.aside
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.06, ease: EASE_HUMIND }}
            className="lg:col-span-4 lg:sticky lg:top-24"
          >
            <div className="rounded-[26px] bg-white ring-1 ring-humind-ink/[0.08] shadow-soft p-6 space-y-5">
              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-humind-ink">
                  Jadwal Praktik
                </h3>
                <p className="text-xs font-medium text-humind-neutral-500">
                  Pilih Tanggal dan Waktu Online (WIB)
                </p>
              </div>

              {/* Date Selector Strip with Prev/Next */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-humind-neutral-500">
                  <span className="inline-flex items-center gap-1.5 text-humind-ink">
                    <CalendarBlank weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                    <span>{activeDate?.fullLabel}</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={!canShiftLeft}
                      onClick={() => setDateWindowStart((prev) => Math.max(0, prev - 1))}
                      aria-label="Tanggal sebelumnya"
                      className="w-6 h-6 rounded-full flex items-center justify-center border border-humind-neutral-200 text-humind-neutral-600 hover:border-humind-cobalt hover:text-humind-cobalt disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                    >
                      <CaretLeft weight="bold" className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={!canShiftRight}
                      onClick={() =>
                        setDateWindowStart((prev) =>
                          Math.min(upcomingDates.length - 4, prev + 1)
                        )
                      }
                      aria-label="Tanggal berikutnya"
                      className="w-6 h-6 rounded-full flex items-center justify-center border border-humind-neutral-200 text-humind-neutral-600 hover:border-humind-cobalt hover:text-humind-cobalt disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                    >
                      <CaretRight weight="bold" className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Pilih tanggal praktik">
                  {visibleDates.map((dateItem) => {
                    const isSelected = activeDate?.isoDate === dateItem.isoDate;
                    const hasOpen = dateItem.availableCount > 0;
                    return (
                      <button
                        key={dateItem.isoDate}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleSelectDate(dateItem)}
                        className={`flex flex-col items-center justify-center py-2.5 px-1.5 rounded-xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                          isSelected
                            ? 'border-2 border-humind-cobalt bg-humind-primary-50/75 text-humind-cobalt shadow-soft'
                            : hasOpen
                            ? 'border-humind-neutral-200 bg-white text-humind-ink hover:border-humind-cobalt/40'
                            : 'border-humind-neutral-100 bg-humind-surface/60 text-humind-neutral-400'
                        }`}
                      >
                        <span className="text-[11px] font-medium truncate max-w-full">
                          {dateItem.relativeLabel}
                        </span>
                        <span className="text-xs font-bold tabular-nums-clean mt-0.5">
                          {dateItem.dateNumber} {dateItem.monthShort}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Grouped Time Slots (Pagi / Siang-Sore / Malam) */}
              <div className="space-y-4">
                {slotGroups.length > 0 ? (
                  slotGroups.map((group) => (
                    <div key={group.label} className="space-y-2">
                      <p className="text-xs font-semibold text-humind-ink">{group.label}</p>
                      <div className="grid grid-cols-2 gap-2">
                        {group.slots.map((slot) => {
                          const isAvailable = slot.status === 'available';
                          const isPicked = activeSlot?.id === slot.id;
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              disabled={!isAvailable}
                              onClick={() => setSelectedSlotId(slot.id)}
                              className={`py-2 px-3 rounded-xl border text-xs font-semibold tabular-nums-clean transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                                isPicked
                                  ? 'border-2 border-humind-cobalt bg-humind-primary-50/80 text-humind-cobalt'
                                  : isAvailable
                                  ? 'border-humind-neutral-200 bg-white text-humind-ink hover:border-humind-cobalt/50 hover:text-humind-cobalt'
                                  : 'border-humind-neutral-100 bg-humind-surface/70 text-humind-neutral-400 cursor-not-allowed'
                              }`}
                            >
                              <span className={!isAvailable ? 'line-through' : ''}>
                                {slot.start_time} WIB
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl bg-humind-surface/70 border border-dashed border-humind-neutral-200 p-4 text-xs text-humind-neutral-500 text-center">
                    Tidak ada jadwal praktik pada tanggal ini. Silakan pilih tanggal lain.
                  </div>
                )}

                {activeDate && activeDate.slots.length > 0 && activeDate.availableCount === 0 && (
                  <p className="text-[11px] text-humind-neutral-500 leading-relaxed">
                    Slot di tanggal ini sudah terisi atau kurang dari batas pesan {MIN_LEAD_TIME_HOURS} jam.
                  </p>
                )}
              </div>

              {/* Compact Pricing & Duration Meta */}
              <div className="pt-3 border-t border-humind-neutral-100 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-humind-neutral-500 tabular-nums-clean">
                  <Clock weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                  <span>{COUNSELING_DURATION_MINUTES} menit</span>
                </span>
                <span className="font-bold text-humind-ink tabular-nums-clean">
                  {formatRupiah(tierPricing.chat.base_price_idr)} / sesi
                </span>
              </div>

              {/* Full-Width Cobalt Primary CTA */}
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                disabled={!activeSlot && !isPsychologist}
                onClick={handleOpenBooking}
              >
                {isPsychologist
                  ? user?.psychologistId === practitioner.id
                    ? 'Kelola Jadwal Saya'
                    : 'Buka Portal Praktisi'
                  : 'Pilih Jadwal'}
              </Button>
            </div>
          </motion.aside>
        </div>
      </div>

      <ReviewsModal
        isOpen={isReviewsOpen}
        title={`Reviews ${roleLabel} ${practitioner.short_name || practitioner.full_name_with_title}`}
        reviews={reviews}
        onClose={() => setIsReviewsOpen(false)}
      />

      <ApproachInfoModal
        isOpen={isApproachInfoOpen}
        providerType={practitioner.provider_type}
        onClose={() => setIsApproachInfoOpen(false)}
      />

      {isAuthenticated && isBookingOpen && (
        <BookingPreviewModal
          psychologist={practitioner}
          initialDateIso={activeDate?.isoDate || null}
          initialSlotId={activeSlot?.id || null}
          onClose={() => setIsBookingOpen(false)}
        />
      )}
    </div>
  );
}
