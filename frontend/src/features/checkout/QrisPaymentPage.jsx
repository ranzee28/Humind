import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle,
  ClipboardText,
  Clock,
  LockSimple,
  QrCode,
  ShieldCheck,
  SpinnerGap,
} from '@phosphor-icons/react';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import {
  COUNSELING_DURATION_MINUTES,
  formatRupiah,
} from '../../data/specialties';
import { saveClientOrder } from '../../utils/clientOrders';
import { saveClientSession } from '../../utils/clientSessions';
import {
  loadPendingCheckout,
  clearPendingCheckout,
  getRemainingHoldSeconds,
  formatCountdownParts,
} from '../../utils/pendingCheckout';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

export default function QrisPaymentPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [draft] = useState(() => loadPendingCheckout());
  const [isPaying, setIsPaying] = useState(false);
  const [confirmed, setConfirmed] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    getRemainingHoldSeconds(draft?.expiresAtIso)
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [confirmed]);

  useEffect(() => {
    if (!draft?.expiresAtIso || confirmed) return undefined;
    const timer = window.setInterval(() => {
      setRemainingSeconds(getRemainingHoldSeconds(draft.expiresAtIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [draft?.expiresAtIso, confirmed]);

  if (!draft && !confirmed) {
    return (
      <div className="bg-humind-surface/40 min-h-[70dvh] py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-[28px] p-8 text-center shadow-soft ring-1 ring-humind-ink/[0.06] space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
            <QrCode weight="fill" className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-humind-ink">
              Tagihan QRIS tidak ditemukan
            </h1>
            <p className="text-sm text-humind-neutral-600 leading-relaxed">
              Pilih jadwal konseling terlebih dahulu untuk membuat kode pembayaran QRIS baru.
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

  const time = formatCountdownParts(remainingSeconds);
  const totalPrice = draft?.pricing?.final_price_idr || confirmed?.totalPrice || 0;
  const isExpired = !confirmed && remainingSeconds <= 0;

  const handleSimulateQrisPaid = () => {
    if (!draft || !user || isPaying || isExpired) return;
    setIsPaying(true);

    window.setTimeout(() => {
      const nowIso = new Date().toISOString();
      const orderId = `ord-${Date.now()}`;

      const orderRecord = {
        id: orderId,
        order_number: draft.orderNumber,
        user_id: user.id,
        package_method: draft.selectedMethod,
        session_count: draft.sessionCount,
        duration_minutes: COUNSELING_DURATION_MINUTES,
        total_sessions: draft.sessionCount,
        used_sessions: 0,
        remaining_sessions: draft.sessionCount,
        order_status: 'paid',
        psychologist_name: draft.practitioner?.full_name_with_title,
        psychologist_sipp: draft.credentialSummary,
        identity_mode: draft.useAnonymous ? 'anonymous' : 'real_name',
        client_display_name: draft.clientDisplayName,
        created_at: nowIso,
        transaction: {
          id: `trx-${Date.now()}`,
          payment_gateway_ref: draft.invoiceRef,
          payment_method: 'QRIS',
          original_price_idr: draft.pricing?.original_price_idr || totalPrice,
          discount_percentage: draft.pricing?.discount_percentage || 0,
          gross_amount_idr: totalPrice,
          payment_status: 'paid',
          expires_at: draft.expiresAtIso,
          paid_at: nowIso,
        },
      };

      const sessionRecord = {
        id: `ses-${Date.now()}`,
        order_id: orderId,
        order_number: draft.orderNumber,
        session_number: 1,
        total_sessions: draft.sessionCount,
        scheduled_date: draft.dateIso,
        start_time: draft.startTime,
        end_time: draft.endTime,
        duration_minutes: draft.totalDurationMinutes,
        counseling_method: draft.selectedMethod,
        identity_mode: draft.useAnonymous ? 'anonymous' : 'real_name',
        client_display_name: draft.clientDisplayName,
        session_status: 'scheduled',
        practitioner: {
          id: draft.practitioner?.id,
          slug: draft.practitioner?.slug || draft.practitioner?.id,
          provider_type: draft.practitioner?.provider_type,
          full_name_with_title: draft.practitioner?.full_name_with_title,
          avatar_url: draft.practitioner?.avatar_url || null,
          initials: draft.practitioner?.initials || '',
        },
        session_summary: null,
      };

      saveClientOrder(user, orderRecord);
      saveClientSession(user, sessionRecord);
      clearPendingCheckout();

      setConfirmed({
        sessionId: sessionRecord.id,
        isPsychologist: draft.practitioner?.provider_type !== 'counselor',
        orderNumber: draft.orderNumber,
        invoiceRef: draft.invoiceRef,
        practitionerName: draft.practitioner?.full_name_with_title,
        dateFullLabel: draft.dateFullLabel,
        displayedRangeLabel: draft.displayedRangeLabel,
        clientDisplayName: draft.clientDisplayName,
        totalPrice,
      });
      setIsPaying(false);
    }, 650);
  };

  if (confirmed) {
    return (
      <div className="bg-white min-h-[calc(100dvh-76px)] pb-16">
        <div className="max-w-[600px] mx-auto px-4 sm:px-6 pt-12 sm:pt-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_HUMIND }}
            className="bg-white rounded-[28px] border border-humind-neutral-200/80 shadow-soft p-7 sm:p-9 text-center space-y-6"
          >
            <div className="w-14 h-14 mx-auto rounded-2xl bg-humind-wellness-50 text-humind-wellness-700 flex items-center justify-center">
              <CheckCircle weight="fill" className="w-8 h-8" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-humind-ink">
                Pembayaran berhasil!
              </h1>
              <p className="text-sm text-humind-neutral-600 leading-relaxed max-w-md mx-auto">
                Sesi bersama <strong>{confirmed.practitionerName}</strong> pada{' '}
                <strong>
                  {confirmed.dateFullLabel}, {confirmed.displayedRangeLabel} WIB
                </strong>{' '}
                sudah resmi terjadwal sebagai &ldquo;{confirmed.clientDisplayName}&rdquo;.
              </p>
            </div>

            <div className="rounded-2xl bg-humind-surface/80 border border-humind-neutral-200/70 p-4 text-left space-y-2 text-xs sm:text-sm tabular-nums-clean">
              <div className="flex items-center justify-between gap-2">
                <span className="text-humind-neutral-500">Nomor Order</span>
                <span className="font-semibold text-humind-ink">{confirmed.orderNumber}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-humind-neutral-500">Invoice</span>
                <span className="font-medium text-humind-ink">{confirmed.invoiceRef}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-humind-neutral-500">Metode Bayar</span>
                <span className="font-medium text-humind-ink">QRIS (Midtrans)</span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-humind-neutral-200/80">
                <span className="font-semibold text-humind-ink">Total Dibayar</span>
                <span className="font-bold text-humind-cobalt">
                  {formatRupiah(confirmed.totalPrice)}
                </span>
              </div>
            </div>

            {confirmed.isPsychologist ? (
              <>
                <div className="rounded-2xl bg-humind-primary-50/75 border border-humind-primary-100 p-4 text-left space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt">
                    <ClipboardText weight="fill" className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Langkah Persiapan Sesi · DASS-21 (± 3 menit)</span>
                  </div>
                  <p className="text-xs text-humind-neutral-700 leading-relaxed">
                    Bantu psikologmu memahami gambaran awal kondisimu sebelum sesi. Skor <strong>tidak ditampilkan otomatis</strong> dan hanya terbaca oleh psikologmu.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
                  <Link
                    to={`/persiapan-sesi/${confirmed.sessionId}`}
                    className="flex-1"
                  >
                    <Button variant="primary" size="lg" className="w-full">
                      Isi DASS-21 Pra-Sesi
                    </Button>
                  </Link>
                  <Link
                    to="/my-schedules"
                    state={{ defaultTab: 'upcoming' }}
                    className="flex-1"
                  >
                    <Button variant="outline" size="lg" className="w-full">
                      Isi Nanti di Jadwal Saya
                    </Button>
                  </Link>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-xs text-humind-neutral-500">
                  <LockSimple weight="fill" className="w-3.5 h-3.5 text-humind-neutral-400" aria-hidden="true" />
                  <Link
                    to="/account?tab=payments"
                    className="font-semibold text-humind-cobalt hover:underline"
                  >
                    Lihat Riwayat Pembayaran
                  </Link>
                </div>
              </>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
                <Link
                  to="/my-schedules"
                  state={{ defaultTab: 'upcoming' }}
                  className="flex-1"
                >
                  <Button variant="primary" size="lg" className="w-full">
                    Lihat Jadwal Saya
                  </Button>
                </Link>
                <Link to="/account?tab=payments" className="flex-1">
                  <Button variant="outline" size="lg" className="w-full">
                    Riwayat Pembayaran
                  </Button>
                </Link>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-[calc(100dvh-76px)] pb-14">
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-6">
        {/* Top Row */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-2">
            <Link
              to="/pembayaran/metode"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-neutral-500 hover:text-humind-cobalt transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Pilih Pembayaran</span>
            </Link>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-humind-ink">
              Pembayaran QRIS
            </h1>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold tabular-nums-clean ${
              isExpired
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-humind-primary-50 border-humind-primary-100 text-humind-cobalt'
            }`}
          >
            <Clock weight="fill" className="w-4 h-4" aria-hidden="true" />
            <span>
              {time.hours}:{time.minutes}:{time.seconds}
            </span>
          </span>
        </div>

        {/* QR Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_HUMIND }}
          className="bg-white rounded-[26px] border border-humind-neutral-200/80 shadow-soft overflow-hidden"
        >
          {/* Invoice & Total Header */}
          <div className="px-6 py-5 bg-humind-primary-50/55 border-b border-humind-primary-100/80 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-humind-neutral-500 tabular-nums-clean">
                Invoice {draft.invoiceRef}
              </p>
              <p className="font-display text-2xl font-bold text-humind-ink tabular-nums-clean mt-0.5">
                {formatRupiah(totalPrice)}
              </p>
            </div>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-[11px] font-semibold">
              Mode Pratinjau · Midtrans
            </span>
          </div>

          {/* QR Code Area */}
          <div className="p-6 sm:p-8 flex flex-col items-center text-center space-y-5">
            <img
              src="/images/qris-logo.svg"
              alt="QRIS"
              className="h-8 w-auto object-contain"
            />

            <div className="w-56 h-56 rounded-3xl bg-white p-4 border-2 border-dashed border-humind-cobalt/35 flex items-center justify-center shadow-soft">
              <QrCode weight="fill" className="w-44 h-44 text-humind-ink" aria-hidden="true" />
            </div>

            <div className="space-y-1 max-w-sm">
              <p className="text-sm font-bold text-humind-ink">
                QRIS Simulasi — Jangan scan untuk transfer asli
              </p>
              <p className="text-xs text-humind-neutral-600 leading-relaxed">
                Nanti kode QR dinamis resmi dari <strong>Midtrans</strong> akan otomatis muncul di halaman ini.
              </p>
            </div>

            {/* Compact Steps */}
            <div className="w-full max-w-md rounded-2xl bg-humind-surface/75 border border-humind-neutral-100 p-4 text-left space-y-2 text-xs text-humind-neutral-700">
              <p className="font-semibold text-humind-ink">Cara bayar dengan QRIS:</p>
              <ol className="list-decimal list-inside space-y-1 leading-relaxed text-humind-neutral-600">
                <li>Buka aplikasi e-wallet (GoPay, OVO, DANA, ShopeePay) atau m-Banking.</li>
                <li>Pilih menu <strong>Scan / QRIS</strong> dan arahkan ke kode QR di atas.</li>
                <li>Periksa nominal <strong>{formatRupiah(totalPrice)}</strong> lalu konfirmasi pembayaran.</li>
              </ol>
            </div>

            <div className="w-full flex flex-col sm:flex-row gap-3 pt-1">
              <Button
                variant="primary"
                size="lg"
                className="flex-1"
                disabled={isPaying || isExpired}
                onClick={handleSimulateQrisPaid}
              >
                {isPaying ? (
                  <span className="inline-flex items-center gap-2">
                    <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Memverifikasi pembayaran...</span>
                  </span>
                ) : isExpired ? (
                  'Waktu Pembayaran Habis'
                ) : (
                  'Simulasikan Pembayaran Berhasil'
                )}
              </Button>
              <Button
                variant="outline"
                size="lg"
                disabled={isPaying}
                onClick={() => navigate('/pembayaran/ringkasan')}
              >
                Batal
              </Button>
            </div>

            <div className="inline-flex items-center gap-1.5 text-[11px] text-humind-neutral-500">
              <ShieldCheck weight="fill" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
              <span>Terverifikasi otomatis melalui <strong>Midtrans</strong></span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
