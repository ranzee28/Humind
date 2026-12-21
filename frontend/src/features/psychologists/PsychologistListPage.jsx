import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  MagnifyingGlass,
  ShieldCheck,
  Briefcase,
  ChatCircleText,
  Phone,
  VideoCamera,
  CalendarBlank,
  ArrowLeft,
  ArrowUpRight,
  X,
  EyeSlash,
  CheckCircle,
  Clock,
  Info,
  GlobeSimple,
  LockSimple,
  Tag,
} from '@phosphor-icons/react';
import Button, { ActionPill } from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import {
  SPECIALTIES,
  MOCK_PSYCHOLOGISTS,
  COUNSELING_DURATION_MINUTES,
  SLOT_BUFFER_MINUTES,
  MIN_LEAD_TIME_HOURS,
  COUNSELING_METHOD_PRICING,
  COUNSELING_BUNDLE_OPTIONS,
  calculatePackagePrice,
  formatRupiah,
  getUpcomingDates,
  getSlotsForPsychologistOnDate,
  getNextAvailableSlotLabel,
} from '../../data/specialties';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const FILTER_TABS = [
  { slug: 'all', label: 'Semua Spesialisasi' },
  ...SPECIALTIES.map((s) => ({
    slug: s.slug,
    label: s.short_label,
  })),
];

const SPECIALTY_MAP = Object.fromEntries(
  SPECIALTIES.map((s) => [s.slug, s.display_name])
);

const METHOD_META = {
  chat: { icon: ChatCircleText, label: 'Chat', fullLabel: 'Chat' },
  call: { icon: Phone, label: 'Voice', fullLabel: 'Voice Call' },
  video: { icon: VideoCamera, label: 'Video', fullLabel: 'Video Call' },
};

function BookingPreviewModal({ psychologist, onClose }) {
  const { user } = useAuth();
  const [selectedMethod, setSelectedMethod] = useState(psychologist?.methods?.[0] || 'chat');
  const [sessionCount, setSessionCount] = useState(1);
  const [selectedDateIso, setSelectedDateIso] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [useAnonymous, setUseAnonymous] = useState(user?.isAnonymous ?? true);
  const [alias, setAlias] = useState(user?.alias || '');
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const upcomingDates = useMemo(() => {
    if (!psychologist) return [];
    const now = new Date();
    return getUpcomingDates(7, now).map((dateItem) => {
      const slots = getSlotsForPsychologistOnDate(psychologist.id, dateItem, now);
      return {
        ...dateItem,
        slots,
        availableCount: slots.filter((s) => s.status === 'available').length,
      };
    });
  }, [psychologist]);

  useEffect(() => {
    if (!psychologist) return;
    setSelectedMethod(psychologist.methods[0]);
    setSessionCount(1);
    setUseAnonymous(user?.isAnonymous ?? true);
    setAlias(user?.alias || '');
    setConsentChecked(false);
    setSubmitted(false);

    const firstDateWithSlot =
      upcomingDates.find((d) => d.availableCount > 0) || upcomingDates[0];
    if (firstDateWithSlot) {
      setSelectedDateIso(firstDateWithSlot.isoDate);
      const firstOpenSlot = firstDateWithSlot.slots.find((s) => s.status === 'available');
      setSelectedSlotId(firstOpenSlot?.id || null);
    }

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [psychologist, user, upcomingDates, onClose]);

  if (!psychologist || !user) return null;

  const activeDate =
    upcomingDates.find((d) => d.isoDate === selectedDateIso) || upcomingDates[0];
  const selectedSlot =
    activeDate?.slots?.find((s) => s.id === selectedSlotId && s.status === 'available') || null;
  const selectedMethodLabel = METHOD_META[selectedMethod]?.fullLabel || 'Chat';
  const selectedMethodMeta = COUNSELING_METHOD_PRICING[selectedMethod] || COUNSELING_METHOD_PRICING.chat;
  const pricing = calculatePackagePrice(selectedMethod, sessionCount);

  const handleSelectDate = (dateItem) => {
    setSelectedDateIso(dateItem.isoDate);
    const firstOpen = dateItem.slots.find((s) => s.status === 'available');
    setSelectedSlotId(firstOpen?.id || null);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-humind-ink/60 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ duration: 0.26, ease: EASE_HUMIND }}
          className="bg-white rounded-[28px] max-w-lg w-full p-6 sm:p-7 shadow-hero ring-1 ring-humind-ink/10 relative max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 hover:text-humind-ink hover:bg-humind-neutral-100 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
            aria-label="Tutup jendela reservasi"
          >
            <X weight="bold" className="w-4 h-4" />
          </button>

          {!submitted ? (
            <div className="space-y-5">
              <div className="space-y-1 pr-10">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-humind-cobalt">
                  Atur Layanan Konseling
                </p>
                <div className="flex items-center gap-3.5 pt-1">
                  <img
                    src={psychologist.avatar_url}
                    alt={psychologist.full_name_with_title}
                    className="w-12 h-12 rounded-2xl object-cover object-top ring-1 ring-humind-ink/10 shrink-0 bg-humind-surface"
                  />
                  <div className="min-w-0">
                    <h2
                      id="booking-modal-title"
                      className="font-sans text-base sm:text-lg font-semibold text-humind-ink leading-snug"
                    >
                      {psychologist.full_name_with_title}
                    </h2>
                    <p className="text-xs text-humind-neutral-500 mt-0.5 tabular-nums-clean">
                      {psychologist.sipp_number} · {getNextAvailableSlotLabel(psychologist.id)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Method Selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-humind-ink">
                    1. Pilih metode konseling
                  </label>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-humind-surface text-humind-neutral-600 text-[11px] font-semibold tabular-nums-clean">
                    <LockSimple weight="bold" className="w-3 h-3 text-humind-cobalt" aria-hidden="true" />
                    <span>Durasi {COUNSELING_DURATION_MINUTES} menit (Tetap)</span>
                  </span>
                </div>
                <div className={`grid gap-2 ${psychologist.methods.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                  {psychologist.methods.map((method) => {
                    const meta = METHOD_META[method];
                    const pricingMeta = COUNSELING_METHOD_PRICING[method];
                    const Icon = meta.icon;
                    const active = selectedMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setSelectedMethod(method)}
                        className={`flex flex-col items-center gap-1 py-3 px-2 rounded-2xl border text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                          active
                            ? 'bg-humind-cobalt text-white border-humind-cobalt shadow-soft'
                            : 'bg-humind-surface text-humind-ink border-humind-neutral-200 hover:border-humind-cobalt/40'
                        }`}
                      >
                        <Icon weight="duotone" className="w-4 h-4" aria-hidden="true" />
                        <span>{meta.label}</span>
                        <span
                          className={`text-[10px] font-medium tabular-nums-clean ${
                            active ? 'text-white/80' : 'text-humind-neutral-500'
                          }`}
                        >
                          {formatRupiah(pricingMeta.base_price_idr)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-humind-neutral-500 px-0.5">
                  {selectedMethodMeta.desc}
                </p>
              </div>

              {/* Session Count Selection (Bundling) */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-humind-ink">
                  2. Pilih jumlah sesi (diskon bundling otomatis)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {COUNSELING_BUNDLE_OPTIONS.map((bundle) => {
                    const active = sessionCount === bundle.session_count;
                    const hasDiscount = bundle.discount_percentage > 0;
                    return (
                      <button
                        key={bundle.session_count}
                        type="button"
                        onClick={() => setSessionCount(bundle.session_count)}
                        className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-2xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                          active
                            ? 'bg-humind-ink text-white border-humind-ink shadow-soft'
                            : 'bg-white text-humind-ink border-humind-neutral-200 hover:border-humind-cobalt/40'
                        }`}
                      >
                        <span className="text-xs font-semibold tabular-nums-clean">{bundle.label}</span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full tabular-nums-clean ${
                            hasDiscount
                              ? active
                                ? 'bg-humind-lime text-humind-ink'
                                : 'bg-humind-primary-50 text-humind-cobalt'
                              : active
                              ? 'text-white/75'
                              : 'text-humind-neutral-500'
                          }`}
                        >
                          {bundle.helper}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {sessionCount > 1 && (
                  <p className="text-[11px] text-humind-neutral-500 px-0.5 leading-relaxed">
                    Kamu memilih jadwal <strong className="text-humind-ink">Sesi 1</strong> di bawah ini. Sisa <strong className="text-humind-ink">{sessionCount - 1} sesi</strong> tersimpan sebagai kuota aktif di menu Jadwal Saya.
                  </p>
                )}
              </div>

              {/* Date & Available Time Slot Selection */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-humind-ink">
                    3. Pilih tanggal & slot jam tersedia
                  </label>
                  <span className="text-[11px] font-medium text-humind-neutral-500">
                    Zona WIB
                  </span>
                </div>

                {/* 7-Day Date Strip */}
                <div
                  className="grid grid-cols-4 sm:grid-cols-7 gap-1.5"
                  role="radiogroup"
                  aria-label="Pilih tanggal konseling"
                >
                  {upcomingDates.map((dateItem) => {
                    const isSelected = activeDate?.isoDate === dateItem.isoDate;
                    const hasOpen = dateItem.availableCount > 0;
                    return (
                      <button
                        key={dateItem.isoDate}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleSelectDate(dateItem)}
                        className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-2xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                          isSelected
                            ? 'bg-humind-cobalt text-white border-humind-cobalt shadow-soft'
                            : hasOpen
                            ? 'bg-humind-surface text-humind-ink border-humind-neutral-200 hover:border-humind-cobalt/40'
                            : 'bg-humind-surface/50 text-humind-neutral-400 border-humind-neutral-100'
                        }`}
                      >
                        <span
                          className={`text-[10px] font-medium ${
                            isSelected ? 'text-white/80' : 'text-humind-neutral-500'
                          }`}
                        >
                          {dateItem.shortDay}
                        </span>
                        <span className="text-sm font-bold leading-tight tabular-nums-clean mt-0.5">
                          {dateItem.dateNumber}
                        </span>
                        <span
                          className={`mt-1 w-1.5 h-1.5 rounded-full ${
                            hasOpen
                              ? isSelected
                                ? 'bg-humind-lime'
                                : 'bg-humind-cobalt'
                              : 'bg-transparent'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Slot Chips for Active Date */}
                {activeDate && activeDate.slots.length > 0 ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      {activeDate.slots.map((slot) => {
                        const isAvailable = slot.status === 'available';
                        const isPicked = selectedSlot?.id === slot.id;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            disabled={!isAvailable}
                            onClick={() => setSelectedSlotId(slot.id)}
                            className={`px-3.5 py-2 rounded-xl border text-xs font-semibold tabular-nums-clean transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                              isPicked
                                ? 'bg-humind-ink text-white border-humind-ink shadow-soft'
                                : isAvailable
                                ? 'bg-white text-humind-ink border-humind-neutral-200 hover:border-humind-cobalt hover:text-humind-cobalt'
                                : 'bg-humind-surface/70 text-humind-neutral-400 border-humind-neutral-200/70 cursor-not-allowed'
                            }`}
                          >
                            <span className={!isAvailable ? 'line-through' : ''}>{slot.range_label}</span>
                            {slot.status === 'booked' && (
                              <span className="ml-1.5 inline-block text-[10px] font-medium text-humind-neutral-400">
                                (Terisi)
                              </span>
                            )}
                            {slot.status === 'lead_time' && (
                              <span className="ml-1.5 inline-block text-[10px] font-medium text-humind-neutral-400">
                                (&lt;{MIN_LEAD_TIME_HOURS}j)
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {activeDate.availableCount === 0 && (
                      <p className="text-[11px] text-humind-neutral-500 px-0.5">
                        Seluruh slot pada {activeDate.fullLabel} sudah terisi atau melewati batas pesan {MIN_LEAD_TIME_HOURS} jam. Silakan pilih tanggal lain yang bertanda titik biru.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-humind-surface/70 border border-dashed border-humind-neutral-200 px-4 py-3 text-xs text-humind-neutral-500">
                    Tidak ada jam praktik pada {activeDate?.fullLabel}. Pilih tanggal lain yang bertanda titik biru.
                  </div>
                )}

                <p className="text-[11px] text-humind-neutral-500 px-0.5 leading-relaxed">
                  Jadwal mengikuti slot praktik psikolog · Jeda antar-sesi {SLOT_BUFFER_MINUTES} menit · Pesan maks. {MIN_LEAD_TIME_HOURS} jam sebelum sesi.
                </p>
              </div>

              {/* Identity Mode */}
              <div className="rounded-2xl bg-humind-surface p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <EyeSlash weight="duotone" className="w-5 h-5 text-humind-cobalt shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-semibold text-humind-ink">Mode Curhat Anonim</p>
                      <p className="text-[11px] text-humind-neutral-500">
                        Psikolog hanya melihat nama samaran yang kamu pilih.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={useAnonymous}
                    onClick={() => setUseAnonymous((prev) => !prev)}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                      useAnonymous ? 'bg-humind-cobalt' : 'bg-humind-neutral-300'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                        useAnonymous ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {useAnonymous && (
                  <div className="space-y-1.5 pt-1">
                    <label htmlFor="alias-input" className="block text-xs font-medium text-humind-neutral-700">
                      Nama samaran (Alias)
                    </label>
                    <input
                      id="alias-input"
                      type="text"
                      value={alias}
                      onChange={(e) => setAlias(e.target.value)}
                      placeholder="Contoh: Kawan Biru"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-humind-neutral-200 bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent"
                    />
                  </div>
                )}
              </div>

              {/* Informed Consent Acknowledgement */}
              <label className="flex items-start gap-2.5 cursor-pointer select-none px-1">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-humind-neutral-300 text-humind-cobalt focus:ring-humind-cobalt"
                />
                <span className="text-[11px] text-humind-neutral-600 leading-relaxed">
                  Saya memahami bahwa sesi ini adalah konseling psikologis non-medis (bukan layanan IGD atau psikiatri) dan tunduk pada persetujuan <strong className="text-humind-ink">Informed Consent</strong> serta batas kerahasiaan sesuai kode etik profesi.
                </span>
              </label>

              {/* Real-Time Standardized Fee Calculator Summary */}
              <div className="rounded-2xl bg-humind-surface/90 border border-humind-neutral-200/70 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between text-humind-neutral-600">
                  <span>
                    Paket {selectedMethodLabel} ({sessionCount} × {COUNSELING_DURATION_MINUTES} menit)
                  </span>
                  <span
                    className={`tabular-nums-clean ${
                      pricing.discount_amount_idr > 0
                        ? 'line-through text-humind-neutral-400'
                        : 'font-medium text-humind-ink'
                    }`}
                  >
                    {formatRupiah(pricing.original_price_idr)}
                  </span>
                </div>

                {pricing.discount_amount_idr > 0 && (
                  <div className="flex items-center justify-between text-humind-cobalt font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <Tag weight="duotone" className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Potongan bundling ({pricing.discount_percentage}%)</span>
                    </span>
                    <span className="tabular-nums-clean">
                      -{formatRupiah(pricing.discount_amount_idr)}
                    </span>
                  </div>
                )}

                <div className="flex items-end justify-between pt-2 border-t border-humind-neutral-200/80">
                  <div>
                    <p className="font-semibold text-humind-ink text-sm">Total Bayar</p>
                    {sessionCount > 1 && (
                      <p className="text-[11px] text-humind-neutral-500 tabular-nums-clean">
                        Setara {formatRupiah(pricing.price_per_session_idr)} per sesi
                      </p>
                    )}
                  </div>
                  <span className="text-lg font-bold text-humind-ink tabular-nums-clean">
                    {formatRupiah(pricing.final_price_idr)}
                  </span>
                </div>
                <p className="text-[10px] text-humind-neutral-500 pt-0.5">
                  Estimasi tarif terstandar sebelum finalisasi model finansial Humind.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Button
                  variant="ink"
                  size="md"
                  className="flex-1"
                  disabled={!consentChecked || !selectedSlot}
                  onClick={() => setSubmitted(true)}
                >
                  Konfirmasi Slot Sesi
                </Button>
                <Button variant="outline" size="md" onClick={onClose}>
                  Batal
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
                <CheckCircle weight="duotone" className="w-7 h-7" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-sans text-lg font-semibold text-humind-ink">
                  Ringkasan jadwal siap dilanjutkan
                </h3>
                <p className="text-xs sm:text-sm text-humind-neutral-600 leading-relaxed max-w-sm mx-auto">
                  Paket <strong>{sessionCount} sesi {selectedMethodLabel} ({COUNSELING_DURATION_MINUTES} menit/sesi)</strong> bersama{' '}
                  {psychologist.full_name_with_title} pada{' '}
                  <strong>
                    {activeDate?.fullLabel}, {selectedSlot?.range_label} WIB
                  </strong>
                  {useAnonymous
                    ? ` sebagai "${alias.trim() || 'Kawan Biru'}".`
                    : ` sebagai "${user.fullName}".`}
                </p>
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-humind-surface text-xs font-semibold text-humind-ink tabular-nums-clean">
                  <span>Total: {formatRupiah(pricing.final_price_idr)}</span>
                  {pricing.discount_percentage > 0 && (
                    <span className="text-humind-cobalt">
                      (Hemat {pricing.discount_percentage}%)
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-humind-neutral-500 max-w-xs mx-auto leading-relaxed">
                  Saat melanjutkan ke pembayaran, slot ini dikunci sementara selama 15 menit agar tidak terpesan pengguna lain.
                </p>
              </div>
              <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
                <Link to="/my-schedules" onClick={onClose} className="w-full sm:w-auto">
                  <Button variant="primary" size="md" className="w-full">
                    Lihat Jadwal Saya
                  </Button>
                </Link>
                <Button variant="outline" size="md" onClick={onClose}>
                  Tutup
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default function PsychologistListPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, isPsychologist } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSpecialty = searchParams.get('specialty') || 'all';
  const validInitial = FILTER_TABS.some((t) => t.slug === initialSpecialty)
    ? initialSpecialty
    : 'all';

  const [selectedSpecialty, setSelectedSpecialty] = useState(validInitial);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBooking, setActiveBooking] = useState(null);

  useEffect(() => {
    const param = searchParams.get('specialty');
    if (param && FILTER_TABS.some((t) => t.slug === param)) {
      setSelectedSpecialty(param);
    }
  }, [searchParams]);

  // Resume pending booking automatically after user signs in or registers
  useEffect(() => {
    const pendingId = location.state?.pendingPsychologistId;
    if (isAuthenticated && pendingId) {
      const matched = MOCK_PSYCHOLOGISTS.find((p) => p.id === pendingId);
      if (matched) {
        setActiveBooking(matched);
      }
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
  }, [isAuthenticated, location.state, location.pathname, location.search, navigate]);

  const handleSelectSpecialty = (slug) => {
    setSelectedSpecialty(slug);
    if (slug === 'all') {
      searchParams.delete('specialty');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ specialty: slug }, { replace: true });
    }
  };

  const handleSelectBooking = (psy) => {
    if (isPsychologist) {
      navigate(user?.psychologistId === psy.id ? '/psychologist/schedules' : '/psychologist');
      return;
    }
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: location.pathname + location.search,
          pendingPsychologistId: psy.id,
          notice: `Masuk atau daftar terlebih dahulu untuk menjadwalkan sesi bersama ${psy.full_name_with_title}.`,
        },
      });
      return;
    }
    setActiveBooking(psy);
  };

  const filteredPsychologists = MOCK_PSYCHOLOGISTS.filter((psy) => {
    if (!psy.is_active) return false;
    const matchesFilter =
      selectedSpecialty === 'all' || psy.specialty_slugs.includes(selectedSpecialty);
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      psy.full_name_with_title.toLowerCase().includes(q) ||
      psy.bio_summary.toLowerCase().includes(q) ||
      psy.approach.toLowerCase().includes(q) ||
      psy.specialty_slugs.some((slug) =>
        (SPECIALTY_MAP[slug] || '').toLowerCase().includes(q)
      );
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="bg-white pb-16">
      {/* Framed Cobalt Header Card */}
      <section className="px-3 sm:px-5 lg:px-6 pt-1 pb-8">
        <div className="max-w-[1400px] mx-auto rounded-[28px] sm:rounded-[36px] bg-humind-cobalt text-white p-7 sm:p-10 lg:p-14 shadow-hero">
          <div className="max-w-3xl space-y-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold tracking-[-0.015em] leading-[1.12] text-white">
                Pilih psikolog{' '}
                <span className="text-humind-lime">berlisensi resmi.</span>
              </h1>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-[54ch]">
                Seluruh psikolog klinis di Humind terverifikasi Surat Izin Praktik Psikologi (SIPP) aktif. Informasi disajikan secara faktual tanpa peringkat bintang agar pemilihan terasa lebih tenang dan objektif.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-medium text-white/90 tabular-nums-clean">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/15">
                  <Clock weight="duotone" className="w-3.5 h-3.5 text-humind-lime" aria-hidden="true" />
                  <span>{COUNSELING_DURATION_MINUTES} menit per sesi</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/15">
                  <Tag weight="duotone" className="w-3.5 h-3.5 text-humind-lime" aria-hidden="true" />
                  <span>Tarif terstandar mulai {formatRupiah(COUNSELING_METHOD_PRICING.chat.base_price_idr)}</span>
                </span>
              </div>
            </div>

            {/* Search Input inside Framed Header */}
            <div className="pt-2 max-w-xl">
              <label htmlFor="psychologist-search" className="sr-only">
                Cari psikolog berdasarkan nama, pendekatan, atau topik
              </label>
              <div className="relative">
                <MagnifyingGlass
                  weight="bold"
                  className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-humind-neutral-400 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="psychologist-search"
                  type="text"
                  placeholder="Cari nama, pendekatan (CBT), atau topik seperti burnout, insomnia..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-11 pr-10 py-3.5 rounded-full bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 shadow-soft focus:outline-none focus:ring-2 focus:ring-humind-lime"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Hapus kata pencarian"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-humind-surface text-humind-neutral-600 hover:text-humind-ink flex items-center justify-center"
                  >
                    <X weight="bold" className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Directory Content */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        {/* Specialty Filter Pills — Wraps cleanly so ZERO pills are clipped */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {FILTER_TABS.map((tab) => {
              const active = selectedSpecialty === tab.slug;
              return (
                <button
                  key={tab.slug}
                  type="button"
                  onClick={() => handleSelectSpecialty(tab.slug)}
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

          <p className="text-xs font-medium text-humind-neutral-500 tabular-nums-clean">
            Menampilkan {filteredPsychologists.length} dari {MOCK_PSYCHOLOGISTS.length} psikolog klinis
          </p>
        </div>

        {/* Psychologist Cards or Composed Empty State */}
        {filteredPsychologists.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPsychologists.map((psy) => (
              <article
                key={psy.id}
                className="p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06] flex flex-col"
              >
                <div className="bg-white rounded-[22px] p-6 flex-1 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    {/* Profile Header — Factual credentials only, zero star ratings */}
                    <div className="flex items-start gap-4">
                      <img
                        src={psy.avatar_url}
                        alt={psy.full_name_with_title}
                        className="w-16 h-16 rounded-2xl object-cover object-top ring-1 ring-humind-ink/10 shrink-0 bg-humind-surface"
                      />
                      <div className="min-w-0 space-y-1.5">
                        <h3 className="font-sans text-base font-semibold text-humind-ink leading-snug">
                          {psy.full_name_with_title}
                        </h3>
                        <Badge variant="sipp" size="sm" icon={ShieldCheck}>
                          {psy.sipp_number}
                        </Badge>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-humind-neutral-500 tabular-nums-clean">
                          <span className="inline-flex items-center gap-1">
                            <Briefcase weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt shrink-0" aria-hidden="true" />
                            <span>{psy.years_of_experience} tahun praktik</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <GlobeSimple weight="duotone" className="w-3.5 h-3.5 text-humind-neutral-400 shrink-0" aria-hidden="true" />
                            <span>{psy.languages}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Approach & Bio */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-humind-cobalt">
                        {psy.approach}
                      </p>
                      <p className="text-sm text-humind-neutral-600 leading-relaxed">
                        {psy.bio_summary}
                      </p>
                    </div>

                    {/* Specialties */}
                    <div className="flex flex-wrap gap-1.5">
                      {psy.specialty_slugs.map((slug) => (
                        <span
                          key={slug}
                          className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-humind-surface text-humind-neutral-700"
                        >
                          {SPECIALTY_MAP[slug] || slug}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Metadata & Bottom-Aligned Action */}
                  <div className="space-y-4 pt-4 border-t border-humind-neutral-100">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-humind-neutral-600">
                        <CalendarBlank weight="duotone" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
                        <span className="font-medium text-humind-ink tabular-nums-clean">
                          {getNextAvailableSlotLabel(psy.id)}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-humind-surface text-humind-neutral-700 font-semibold text-[11px] tabular-nums-clean">
                        <span>Mulai {formatRupiah(COUNSELING_METHOD_PRICING.chat.base_price_idr)}</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs text-humind-neutral-500">
                      <span className="inline-flex items-center gap-1 tabular-nums-clean">
                        <Clock weight="duotone" className="w-3.5 h-3.5 text-humind-neutral-400" aria-hidden="true" />
                        <span>{COUNSELING_DURATION_MINUTES} menit</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        {psy.methods.map((method) => {
                          const meta = METHOD_META[method];
                          const Icon = meta.icon;
                          return (
                            <span
                              key={method}
                              title={meta.fullLabel}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-humind-primary-50 text-humind-cobalt text-[11px] font-medium"
                            >
                              <Icon weight="duotone" className="w-3 h-3" aria-hidden="true" />
                              <span>{meta.label}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectBooking(psy)}
                      className="w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-full"
                    >
                      <ActionPill tone="ink" size="md" className="w-full" icon={ArrowUpRight}>
                        {isPsychologist
                          ? user?.psychologistId === psy.id
                            ? 'Kelola Jadwal Saya'
                            : 'Buka Portal Praktisi'
                          : 'Pilih Jadwal Sesi'}
                      </ActionPill>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-[28px] bg-humind-surface p-10 text-center space-y-4">
            <h3 className="font-sans text-lg font-semibold text-humind-ink">
              Belum ada psikolog yang cocok dengan pencarianmu
            </h3>
            <p className="text-sm text-humind-neutral-600 max-w-md mx-auto">
              Coba kata kunci lain atau lihat kembali seluruh psikolog berizin SIPP yang tersedia hari ini.
            </p>
            <div className="pt-1">
              <Button
                variant="ink"
                size="md"
                onClick={() => {
                  setSearchQuery('');
                  handleSelectSpecialty('all');
                }}
              >
                Tampilkan Semua Psikolog
              </Button>
            </div>
          </div>
        )}

        {/* Calm Scope-of-Care & Ethics Notice */}
        <div className="rounded-2xl bg-humind-surface/80 border border-humind-neutral-200/70 p-4 flex items-start gap-3 text-xs text-humind-neutral-600 leading-relaxed">
          <Info weight="duotone" className="w-4 h-4 text-humind-cobalt shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong className="text-humind-ink">Batasan layanan & etika profesi:</strong> Seluruh jadwal merupakan layanan konseling psikologis non-medis (tidak termasuk diagnosis psikiatri atau peresepan obat). Setiap sesi didahului persetujuan <em>Informed Consent</em> dan menjaga kerahasiaan sesuai kode etik profesi psikologi. Data profil di atas adalah pratinjau sebelum validasi akhir praktisi.
          </p>
        </div>
      </section>

      {isAuthenticated && (
        <BookingPreviewModal
          psychologist={activeBooking}
          onClose={() => setActiveBooking(null)}
        />
      )}
    </div>
  );
}
