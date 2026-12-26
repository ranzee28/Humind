import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CalendarBlank,
  ChatCircleText,
  Clock,
  EyeSlash,
  Phone,
  ShieldCheck,
  VideoCamera,
} from '@phosphor-icons/react';
import Button from '../../components/common/Button';
import {
  COUNSELING_DURATION_MINUTES,
  formatRupiah,
  getPractitionerProfilePath,
} from '../../data/specialties';
import {
  loadPendingCheckout,
  getRemainingHoldSeconds,
  formatCountdownParts,
} from '../../utils/pendingCheckout';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const METHOD_META = {
  chat: { icon: ChatCircleText, label: 'Chat' },
  call: { icon: Phone, label: 'Voice Call' },
  video: { icon: VideoCamera, label: 'Video Call' },
};

function CountdownDigits({ seconds }) {
  const parts = formatCountdownParts(seconds);
  return (
    <div className="inline-flex items-center gap-1.5 tabular-nums-clean" aria-label="Sisa waktu pembayaran">
      <span className="min-w-[34px] h-8 px-2 rounded-lg bg-humind-cobalt text-white text-xs sm:text-sm font-bold flex items-center justify-center">
        {parts.hours}
      </span>
      <span className="text-humind-cobalt font-bold text-sm">:</span>
      <span className="min-w-[34px] h-8 px-2 rounded-lg bg-humind-cobalt text-white text-xs sm:text-sm font-bold flex items-center justify-center">
        {parts.minutes}
      </span>
      <span className="text-humind-cobalt font-bold text-sm">:</span>
      <span className="min-w-[34px] h-8 px-2 rounded-lg bg-humind-cobalt text-white text-xs sm:text-sm font-bold flex items-center justify-center">
        {parts.seconds}
      </span>
    </div>
  );
}

function PractitionerMiniAvatar({ practitioner }) {
  if (practitioner?.avatar_url) {
    return (
      <img
        src={practitioner.avatar_url}
        alt={practitioner.full_name_with_title}
        className="w-12 h-12 rounded-full object-cover object-top ring-2 ring-humind-primary-50 bg-humind-surface shrink-0"
      />
    );
  }
  const initials =
    practitioner?.initials ||
    (practitioner?.full_name_with_title || 'P')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  return (
    <div className="w-12 h-12 rounded-full bg-humind-wellness-50 text-humind-wellness-700 ring-2 ring-humind-wellness-100 flex items-center justify-center text-sm font-bold shrink-0">
      {initials}
    </div>
  );
}

export default function CheckoutSummaryPage() {
  const navigate = useNavigate();
  const [draft] = useState(() => loadPendingCheckout());
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    getRemainingHoldSeconds(draft?.expiresAtIso)
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    if (!draft?.expiresAtIso) return undefined;
    const timer = window.setInterval(() => {
      setRemainingSeconds(getRemainingHoldSeconds(draft.expiresAtIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [draft?.expiresAtIso]);

  if (!draft) {
    return (
      <div className="bg-humind-surface/40 min-h-[70dvh] py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-[28px] p-8 text-center shadow-soft ring-1 ring-humind-ink/[0.06] space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
            <Clock weight="fill" className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-humind-ink">
              Belum ada jadwal yang dipilih
            </h1>
            <p className="text-sm text-humind-neutral-600 leading-relaxed">
              Pilih Konselor Sebaya atau Psikolog terlebih dahulu untuk melanjutkan ke ringkasan sesi dan pembayaran.
            </p>
          </div>
          <div className="pt-2">
            <Link to="/konseling">
              <Button variant="primary" size="md">
                Pilih Layanan Konseling
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isExpired = remainingSeconds <= 0;
  const methodMeta = METHOD_META[draft.selectedMethod] || METHOD_META.chat;
  const MethodIcon = methodMeta.icon;
  const profilePath = getPractitionerProfilePath(draft.practitioner);
  const roleLabel =
    draft.practitioner?.provider_type === 'counselor' ? 'Konselor Sebaya' : 'Psikolog';

  return (
    <div className="bg-white min-h-[calc(100dvh-76px)] pb-14">
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 pt-6 sm:pt-10 space-y-6">
        {/* Back Link + Page Title */}
        <div className="space-y-2.5">
          <Link
            to={profilePath}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-neutral-500 hover:text-humind-cobalt transition-colors"
          >
            <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali ke Profil {roleLabel}</span>
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-humind-ink">
            Rangkuman Sesi
          </h1>
        </div>

        {/* Countdown Banner */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_HUMIND }}
          className={`rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3 border ${
            isExpired
              ? 'bg-rose-50 border-rose-200'
              : 'bg-humind-primary-50 border-humind-primary-100'
          }`}
        >
          <span
            className={`text-sm font-semibold ${
              isExpired ? 'text-rose-700' : 'text-humind-cobalt'
            }`}
          >
            {isExpired
              ? 'Waktu kunci slot sudah habis'
              : 'Selesaikan pembayaran dalam'}
          </span>
          <CountdownDigits seconds={remainingSeconds} />
        </motion.div>

        {/* Main Summary Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05, ease: EASE_HUMIND }}
          className="bg-white rounded-[26px] border border-humind-neutral-200/80 shadow-soft overflow-hidden"
        >
          {/* Practitioner Row */}
          <div className="px-6 py-5 border-b border-humind-neutral-100 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <PractitionerMiniAvatar practitioner={draft.practitioner} />
              <div className="min-w-0">
                <p className="font-sans text-base font-bold text-humind-ink leading-snug truncate">
                  {draft.practitioner?.full_name_with_title}
                </p>
                <p className="text-xs text-humind-neutral-500 mt-0.5 tabular-nums-clean">
                  Order: {draft.orderNumber}
                </p>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-humind-primary-50 text-humind-cobalt text-[11px] font-semibold shrink-0">
              {roleLabel}
            </span>
          </div>

          {/* Schedule & Media Details */}
          <div className="px-6 py-5 border-b border-humind-neutral-100 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt">
                <CalendarBlank weight="fill" className="w-4 h-4" aria-hidden="true" />
                <span>Jadwal Konseling</span>
              </div>
              <p className="text-sm font-semibold text-humind-ink">
                {draft.dateFullLabel}
              </p>
              <p className="text-sm font-semibold text-humind-ink tabular-nums-clean">
                {draft.displayedRangeLabel} WIB
              </p>
              <p className="text-[11px] text-humind-neutral-500 tabular-nums-clean">
                {draft.isConsecutiveDouble
                  ? `2 sesi langsung (${COUNSELING_DURATION_MINUTES * 2} menit)`
                  : `${draft.sessionCount} sesi (${COUNSELING_DURATION_MINUTES} menit/sesi)`}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt">
                <MethodIcon weight="fill" className="w-4 h-4" aria-hidden="true" />
                <span>Media Konseling</span>
              </div>
              <p className="text-sm font-semibold text-humind-ink">
                {methodMeta.label}
              </p>
              <div className="inline-flex items-center gap-1.5 text-xs text-humind-neutral-600 pt-0.5">
                <EyeSlash weight="fill" className="w-3.5 h-3.5 text-humind-cobalt shrink-0" aria-hidden="true" />
                <span>
                  {draft.useAnonymous
                    ? `Mode Anonim: ${draft.clientDisplayName}`
                    : `Nama: ${draft.clientDisplayName}`}
                </span>
              </div>
            </div>
          </div>

          {/* Cost Breakdown */}
          <div className="px-6 py-5 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-humind-neutral-500">Biaya Konseling</span>
              <span className="font-semibold text-humind-ink tabular-nums-clean">
                {formatRupiah(draft.pricing?.original_price_idr || 0)}
              </span>
            </div>

            {draft.pricing?.discount_amount_idr > 0 && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-humind-neutral-500">
                  Diskon Bundling ({draft.pricing.discount_percentage}%)
                </span>
                <span className="font-semibold text-rose-600 tabular-nums-clean">
                  -{formatRupiah(draft.pricing.discount_amount_idr)}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <span className="text-humind-neutral-500">Biaya Administrasi</span>
              <span className="font-semibold text-humind-wellness-700">
                Gratis
              </span>
            </div>
          </div>

          {/* Total Highlight Bar */}
          <div className="px-6 py-5 bg-humind-primary-50/75 border-t border-humind-primary-100/80 flex items-center justify-between gap-4">
            <span className="font-display text-base sm:text-lg font-semibold text-humind-ink">
              Total Harga
            </span>
            <span className="font-display text-xl sm:text-2xl font-bold text-humind-ink tabular-nums-clean">
              {formatRupiah(draft.pricing?.final_price_idr || 0)}
            </span>
          </div>
        </motion.div>

        {/* Terms Note */}
        <p className="text-center text-xs text-humind-neutral-500 leading-relaxed">
          Dengan melanjutkan, kamu menyetujui <em>Informed Consent</em> dan batas kerahasiaan layanan Humind.
        </p>

        {/* Primary CTA */}
        <div className="space-y-3">
          {isExpired ? (
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => navigate(profilePath)}
            >
              Pilih Ulang Jadwal
            </Button>
          ) : (
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => navigate('/pembayaran/metode')}
            >
              Pilih Metode Pembayaran
            </Button>
          )}
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-humind-neutral-500">
            <ShieldCheck weight="fill" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
            <span>Pembayaran diproses aman via <strong>Midtrans</strong> (QRIS)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
