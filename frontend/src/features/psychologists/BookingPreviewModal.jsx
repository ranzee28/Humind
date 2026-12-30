import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChatCircleText,
  Phone,
  VideoCamera,
  X,
  EyeSlash,
  LockSimple,
  Tag,
  ClipboardText,
} from '@phosphor-icons/react';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import {
  CHECKOUT_HOLD_SECONDS,
  generateOrderRefs,
  savePendingCheckout,
} from '../../utils/pendingCheckout';
import { getSavedPractitionerAvatar } from '../../utils/practitionerAvatars';
import {
  COUNSELING_DURATION_MINUTES,
  SLOT_BUFFER_MINUTES,
  MIN_LEAD_TIME_HOURS,
  COUNSELING_BUNDLE_OPTIONS,
  getTierPricing,
  getExperienceTier,
  calculateTierPackagePrice,
  formatPractitionerLicenses,
  formatRupiah,
  formatSlotTime,
} from '../../data/specialties';
import {
  bookingApi,
  catalogApi,
  findMatchingPackage,
  getFirstAvailableSlotLabelFromDates,
  mapBackendSlotsToUpcomingDates,
} from '../../lib/humindApi';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

export const METHOD_META = {
  chat: { icon: ChatCircleText, label: 'Chat', fullLabel: 'Chat' },
  call: { icon: Phone, label: 'Voice', fullLabel: 'Voice Call' },
  video: { icon: VideoCamera, label: 'Video', fullLabel: 'Video Call' },
};

function addMinutesToTimeStr(timeStr, minutesToAdd) {
  const [h, m] = String(timeStr || '00:00').split(':').map(Number);
  const total = Math.min(23 * 60 + 59, h * 60 + m + minutesToAdd);
  const outH = String(Math.floor(total / 60)).padStart(2, '0');
  const outM = String(total % 60).padStart(2, '0');
  return formatSlotTime(`${outH}:${outM}`);
}

export function PractitionerAvatar({ practitioner, size = 'md', className = '' }) {
  const dims = {
    sm: 'w-12 h-12 text-sm rounded-2xl',
    md: 'w-16 h-16 text-lg rounded-2xl',
    lg: 'w-28 h-28 sm:w-36 sm:h-36 text-3xl rounded-[26px]',
  };
  const dim = dims[size] || dims.md;
  const resolvedAvatar = getSavedPractitionerAvatar(
    practitioner?.id,
    practitioner?.avatar_url
  );

  if (resolvedAvatar) {
    return (
      <img
        src={resolvedAvatar}
        alt={practitioner.full_name_with_title}
        className={`${dim} object-cover object-top ring-1 ring-humind-ink/10 shrink-0 bg-humind-surface ${className}`}
      />
    );
  }
  return (
    <div
      className={`${dim} flex items-center justify-center font-display font-bold ring-1 ring-humind-ink/10 shrink-0 ${
        practitioner.avatar_tone || 'bg-humind-primary-50 text-humind-cobalt'
      } ${className}`}
      aria-hidden="true"
    >
      {practitioner.initials}
    </div>
  );
}

export default function BookingPreviewModal({
  psychologist,
  initialDateIso = null,
  initialSlotId = null,
  onClose,
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isCounselor = psychologist?.provider_type === 'counselor';
  const [selectedMethod, setSelectedMethod] = useState(psychologist?.methods?.[0] || 'chat');
  const [sessionCount, setSessionCount] = useState(1);
  const [twoSessionMode, setTwoSessionMode] = useState('consecutive'); // 'consecutive' | 'split'
  const [selectedDateIso, setSelectedDateIso] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [useAnonymous, setUseAnonymous] = useState(user?.isAnonymous ?? true);
  const [alias, setAlias] = useState(user?.alias || '');
  const [consentChecked, setConsentChecked] = useState(false);
  const [upcomingDates, setUpcomingDates] = useState([]);
  const [packages, setPackages] = useState([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (!psychologist?.id) return undefined;
    let active = true;
    setIsLoadingSlots(true);
    setSubmitError('');

    Promise.all([
      catalogApi.getPractitionerSlots(psychologist.id, { days: 7 }),
      catalogApi.getPackages(),
    ])
      .then(([slotsRes, pkgRes]) => {
        if (!active) return;
        const dates = mapBackendSlotsToUpcomingDates(slotsRes?.data?.dates || []);
        setUpcomingDates(dates);
        setPackages(Array.isArray(pkgRes?.data) ? pkgRes.data : []);

        const matchedInitialDate = initialDateIso
          ? dates.find((d) => d.isoDate === initialDateIso)
          : null;
        const targetDate =
          matchedInitialDate || dates.find((d) => d.availableCount > 0) || dates[0];

        if (targetDate) {
          setSelectedDateIso(targetDate.isoDate);
          const matchedSlot = initialSlotId
            ? targetDate.slots.find((s) => s.id === initialSlotId && s.status === 'available')
            : null;
          const firstOpenSlot =
            matchedSlot || targetDate.slots.find((s) => s.status === 'available');
          setSelectedSlotId(firstOpenSlot?.id || null);
        }
      })
      .catch((err) => {
        if (!active) return;
        setSubmitError(err?.message || 'Gagal memuat jadwal dan paket dari server.');
      })
      .finally(() => {
        if (active) setIsLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [psychologist?.id, initialDateIso, initialSlotId]);

  useEffect(() => {
    if (!psychologist) return;
    setSelectedMethod(psychologist.methods?.[0] || 'chat');
    setSessionCount(1);
    setTwoSessionMode('consecutive');
    setUseAnonymous(user?.isAnonymous ?? true);
    setAlias(user?.alias || '');
    setConsentChecked(false);
    setSubmitError('');

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [psychologist, user, onClose]);

  if (!psychologist || !user) return null;

  const activeDate =
    upcomingDates.find((d) => d.isoDate === selectedDateIso) || upcomingDates[0];
  const selectedSlot =
    activeDate?.slots?.find((s) => s.id === selectedSlotId && s.status === 'available') || null;
  const isConsecutiveDouble = sessionCount === 2 && twoSessionMode === 'consecutive';
  const selectedMethodLabel = METHOD_META[selectedMethod]?.fullLabel || 'Chat';
  const experienceTier = getExperienceTier(psychologist);
  const tierPricing = getTierPricing(psychologist.provider_type, experienceTier);
  const selectedMethodMeta = tierPricing[selectedMethod] || tierPricing.chat;
  const pricing = calculateTierPackagePrice(
    psychologist.provider_type,
    selectedMethod,
    sessionCount,
    experienceTier
  );

  const displayedRangeLabel = selectedSlot
    ? isConsecutiveDouble
      ? `${formatSlotTime(selectedSlot.start_time)} - ${addMinutesToTimeStr(
          selectedSlot.start_time,
          COUNSELING_DURATION_MINUTES * 2
        )}`
      : selectedSlot.range_label
    : '';

  const credentialSummary = isCounselor
    ? ''
    : formatPractitionerLicenses(psychologist) || 'Psikolog';

  const handleSelectDate = (dateItem) => {
    setSelectedDateIso(dateItem.isoDate);
    const firstOpen = dateItem.slots.find((s) => s.status === 'available');
    setSelectedSlotId(firstOpen?.id || null);
  };

  const handleProceedToPayment = async () => {
    if (!consentChecked || !selectedSlot || !activeDate || isSubmitting) return;
    setSubmitError('');

    const matchedPkg = findMatchingPackage(packages, {
      practitioner: psychologist,
      method: selectedMethod,
      sessionCount,
    });

    if (!matchedPkg?.id) {
      setSubmitError('Paket layanan belum tersedia di server. Silakan muat ulang halaman.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await bookingApi.createOrder({
        package_id: matchedPkg.id,
        psychologist_id: psychologist.id,
        scheduled_date: activeDate.isoDate,
        start_time: selectedSlot.start_time,
        identity_mode: useAnonymous ? 'anonymous' : 'real_name',
        alias_name: useAnonymous ? alias.trim() || 'Kawan Biru' : undefined,
        informed_consent_accepted: true,
      });

      const orderData = res?.data?.order;
      const sessionData = res?.data?.session;
      const lockExpiresAt =
        res?.data?.lock_expires_at ||
        new Date(Date.now() + CHECKOUT_HOLD_SECONDS * 1000).toISOString();

      const totalDurationMinutes = isConsecutiveDouble
        ? COUNSELING_DURATION_MINUTES * 2
        : COUNSELING_DURATION_MINUTES;
      const endTime =
        String(sessionData?.end_time || '').slice(0, 5) ||
        addMinutesToTimeStr(selectedSlot.start_time, totalDurationMinutes).replace('.', ':');
      const clientDisplayName =
        sessionData?.client_display_name ||
        (useAnonymous ? alias.trim() || 'Kawan Biru' : user.fullName);

      const resolvedPricing = orderData?.package
        ? {
            ...pricing,
            original_price_idr: Number(orderData.package.original_price_idr),
            discount_percentage: Number(orderData.package.discount_percentage),
            discount_amount_idr:
              Number(orderData.package.original_price_idr) -
              Number(orderData.package.final_price_idr),
            final_price_idr: Number(orderData.package.final_price_idr),
            price_per_session_idr: Math.round(
              Number(orderData.package.final_price_idr) / Number(orderData.package.session_count || 1)
            ),
          }
        : pricing;

      const refs = generateOrderRefs();
      savePendingCheckout({
        orderId: orderData?.id || null,
        sessionId: sessionData?.id || null,
        packageId: matchedPkg.id,
        orderNumber: orderData?.order_number || refs.orderNumber,
        invoiceRef: refs.invoiceRef,
        expiresAtIso: lockExpiresAt,
        selectedMethod,
        sessionCount,
        isConsecutiveDouble,
        totalDurationMinutes,
        dateIso: activeDate.isoDate,
        dateFullLabel: activeDate.fullLabel,
        startTime: selectedSlot.start_time,
        endTime,
        displayedRangeLabel,
        useAnonymous,
        clientDisplayName,
        credentialSummary,
        pricing: resolvedPricing,
        practitioner: {
          id: psychologist.id,
          slug: psychologist.slug || psychologist.id,
          provider_type: psychologist.provider_type,
          full_name_with_title: psychologist.full_name_with_title,
          avatar_url: psychologist.avatar_url || null,
          initials: psychologist.initials || '',
        },
      });

      onClose();
      navigate('/pembayaran/ringkasan');
    } catch (err) {
      setSubmitError(err?.message || 'Gagal mengunci slot sesi. Silakan pilih slot lain.');
    } finally {
      setIsSubmitting(false);
    }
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

          <div className="space-y-5">
              <div className="space-y-1 pr-10">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-humind-cobalt">
                  Atur {isCounselor ? 'Sesi Konselor Sebaya' : 'Layanan Psikolog'}
                </p>
                <div className="flex items-center gap-3.5 pt-1">
                  <PractitionerAvatar practitioner={psychologist} size="sm" />
                  <div className="min-w-0">
                    <h2
                      id="booking-modal-title"
                      className="font-sans text-base sm:text-lg font-semibold text-humind-ink leading-snug"
                    >
                      {psychologist.full_name_with_title}
                    </h2>
                    <p className="text-xs text-humind-neutral-500 mt-0.5 tabular-nums-clean">
                      {credentialSummary ? `${credentialSummary} · ` : ''}
                      {isLoadingSlots
                        ? 'Memuat jadwal...'
                        : getFirstAvailableSlotLabelFromDates(upcomingDates)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Method Selection */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-humind-ink">
                    1. Pilih metode sesi
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-humind-primary-50 text-humind-cobalt text-[11px] font-semibold">
                      Bebas pilih · Tarif sama
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-humind-surface text-humind-neutral-600 text-[11px] font-semibold tabular-nums-clean">
                      <LockSimple weight="bold" className="w-3 h-3 text-humind-cobalt" aria-hidden="true" />
                      <span>{COUNSELING_DURATION_MINUTES} menit</span>
                    </span>
                  </div>
                </div>
                <div
                  className={`grid gap-2 ${
                    psychologist.methods.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                  }`}
                >
                  {psychologist.methods.map((method) => {
                    const meta = METHOD_META[method];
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
                        <Icon weight="fill" className="w-4 h-4" aria-hidden="true" />
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-humind-neutral-500 px-0.5">
                  {selectedMethodMeta.desc}
                </p>
              </div>

              {/* Session Count Selection (Bundling) */}
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-humind-ink">
                  2. Pilih jumlah sesi (diskon bundling otomatis)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {COUNSELING_BUNDLE_OPTIONS.map((bundle) => {
                    const active = sessionCount === bundle.session_count;
                    const hasDiscount = bundle.discount_percentage > 0;
                    const bundlePricing = calculateTierPackagePrice(
                      psychologist.provider_type,
                      selectedMethod,
                      bundle.session_count,
                      experienceTier
                    );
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
                        <span className="text-xs font-semibold tabular-nums-clean">
                          {bundle.label}
                        </span>
                        <span
                          className={`text-[11px] font-bold tabular-nums-clean ${
                            active ? 'text-white' : 'text-humind-ink'
                          }`}
                        >
                          {formatRupiah(bundlePricing.final_price_idr)}
                        </span>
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

                {sessionCount === 2 && (
                  <div className="rounded-2xl bg-humind-surface/80 border border-humind-neutral-200/70 p-3 space-y-2">
                    <p className="text-[11px] font-semibold text-humind-ink">
                      Atur pelaksanaan 2 sesi:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        {
                          id: 'consecutive',
                          title: '2 Sesi Langsung (100 mnt)',
                          desc: 'Berlanjut tanpa istirahat.',
                        },
                        {
                          id: 'split',
                          title: '2 Sesi Terpisah',
                          desc: 'Sisa 1 sesi dijadwalkan nanti.',
                        },
                      ].map((opt) => {
                        const active = twoSessionMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setTwoSessionMode(opt.id)}
                            className={`text-left px-3 py-2 rounded-xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                              active
                                ? 'bg-white border-humind-cobalt shadow-soft'
                                : 'bg-transparent border-humind-neutral-200/80 hover:bg-white/60'
                            }`}
                          >
                            <span className="block text-[11px] font-semibold text-humind-ink">
                              {opt.title}
                            </span>
                            <span className="block text-[10px] text-humind-neutral-500 mt-0.5">
                              {opt.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {sessionCount === 4 && (
                  <p className="text-[11px] text-humind-neutral-500 px-0.5 leading-relaxed">
                    Kamu memilih jadwal <strong className="text-humind-ink">Sesi 1</strong> di bawah ini. Sisa <strong className="text-humind-ink">3 sesi</strong> tersimpan sebagai kuota aktif di menu Jadwal Saya.
                  </p>
                )}
              </div>

              {/* Date & Available Time Slot Selection */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-humind-ink">
                    3. Pilih tanggal &amp; slot jam tersedia
                  </label>
                  <span className="text-[11px] font-medium text-humind-neutral-500">
                    Zona WIB
                  </span>
                </div>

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

                {activeDate && activeDate.slots.length > 0 ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      {activeDate.slots.map((slot) => {
                        const isAvailable = slot.status === 'available';
                        const isPicked = selectedSlot?.id === slot.id;
                        const label = isConsecutiveDouble
                          ? `${formatSlotTime(slot.start_time)} - ${addMinutesToTimeStr(
                              slot.start_time,
                              COUNSELING_DURATION_MINUTES * 2
                            )}`
                          : slot.range_label;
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
                            <span className={!isAvailable ? 'line-through' : ''}>{label}</span>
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
                  Jeda buffer antar klien berbeda {SLOT_BUFFER_MINUTES} menit · Pesan maks. {MIN_LEAD_TIME_HOURS} jam sebelum sesi.
                </p>
              </div>

              {/* Identity Mode */}
              <div className="rounded-2xl bg-humind-surface p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <EyeSlash
                      weight="fill"
                      className="w-5 h-5 text-humind-cobalt shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-semibold text-humind-ink">Mode Curhat Anonim</p>
                      <p className="text-[11px] text-humind-neutral-500">
                        Praktisi tetap beridentitas asli; hanya kamu yang dapat memakai nama samaran.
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
                    <label
                      htmlFor="alias-input"
                      className="block text-xs font-medium text-humind-neutral-700"
                    >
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
                    <p className="text-[10px] text-humind-neutral-500 leading-relaxed">
                      Kontak darurat di profilmu tetap disimpan rahasia dan hanya diakses pada situasi krisis keselamatan sesuai kode etik.
                    </p>
                  </div>
                )}
              </div>

              {/* Pre-session DASS-21 Notice (Psychologist only) */}
              {!isCounselor && (
                <div className="rounded-2xl bg-humind-primary-50/70 border border-humind-primary-100 p-3.5 flex items-start gap-2.5 text-[11px] text-humind-neutral-700 leading-relaxed">
                  <ClipboardText
                    weight="fill"
                    className="w-4 h-4 text-humind-cobalt shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <p>
                    <strong className="text-humind-ink">Persiapan sesi:</strong> Setelah pembayaran dikonfirmasi, sesi langsung terjadwal di <em>Jadwal Saya</em>. Inventori awal DASS-21 nantinya juga hanya terbaca oleh psikologmu.
                  </p>
                </div>
              )}

              {/* Informed Consent Acknowledgement */}
              <label className="flex items-start gap-2.5 cursor-pointer select-none px-1">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-humind-neutral-300 text-humind-cobalt focus:ring-humind-cobalt"
                />
                <span className="text-[11px] text-humind-neutral-600 leading-relaxed">
                  {isCounselor ? (
                    <>
                      Saya memahami bahwa sesi ini adalah <strong className="text-humind-ink">bimbingan &amp; screening awal</strong> (tidak termasuk diagnosis atau peresepan obat) dan tunduk pada <strong className="text-humind-ink">Informed Consent</strong> serta batas kerahasiaan.
                    </>
                  ) : (
                    <>
                      Saya memahami bahwa sesi ini bukan layanan IGD atau peresepan obat psikiatri, dan tunduk pada persetujuan <strong className="text-humind-ink">Informed Consent</strong> serta batas kerahasiaan sesuai kode etik profesi.
                    </>
                  )}
                </span>
              </label>

              {/* Fee Summary */}
              <div className="rounded-2xl bg-humind-surface/90 border border-humind-neutral-200/70 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between text-humind-neutral-600">
                  <span>
                    {isCounselor ? 'Konselor Sebaya' : 'Psikolog'} · {selectedMethodLabel} (
                    {isConsecutiveDouble
                      ? `${COUNSELING_DURATION_MINUTES * 2} mnt langsung`
                      : `${sessionCount} × ${COUNSELING_DURATION_MINUTES} mnt`}
                    )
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
                      <Tag weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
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
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700"
                >
                  {submitError}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Button
                  variant="primary"
                  size="md"
                  className="flex-1"
                  disabled={!consentChecked || !selectedSlot || isSubmitting || isLoadingSlots}
                  onClick={handleProceedToPayment}
                >
                  {isSubmitting ? 'Mengunci slot sesi...' : 'Konfirmasi Slot Sesi'}
                </Button>
                <Button variant="outline" size="md" onClick={onClose} disabled={isSubmitting}>
                  Batal
                </Button>
              </div>
            </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
