import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowClockwise,
  CheckCircle,
  ClipboardText,
  Clock,
  LockSimple,
  QrCode,
  ShieldCheck,
  SpinnerGap,
  WarningCircle,
} from '@phosphor-icons/react';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { formatRupiah } from '../../data/specialties';
import {
  loadPendingCheckout,
  clearPendingCheckout,
  getRemainingHoldSeconds,
  formatCountdownParts,
} from '../../utils/pendingCheckout';
import { paymentApi } from '../../lib/humindApi';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

export default function QrisPaymentPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [draft] = useState(() => loadPendingCheckout());
  const [isChecking, setIsChecking] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('pending'); // 'pending' | 'paid' | 'expired' | 'failed'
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

  const markConfirmed = useCallback(() => {
    if (!draft) return;
    const totalPrice = draft?.pricing?.final_price_idr || 0;
    clearPendingCheckout();
    setPaymentStatus('paid');
    setConfirmed({
      sessionId: draft.sessionId,
      isPsychologist: draft.practitioner?.provider_type !== 'counselor',
      orderNumber: draft.orderNumber,
      invoiceRef: draft.invoiceRef,
      practitionerName: draft.practitioner?.full_name_with_title,
      dateFullLabel: draft.dateFullLabel,
      displayedRangeLabel: draft.displayedRangeLabel,
      clientDisplayName: draft.clientDisplayName,
      totalPrice,
    });
  }, [draft]);

  const pollPaymentStatus = useCallback(
    async ({ manual = false } = {}) => {
      if (!draft?.transactionId || confirmed) return;
      if (manual) {
        setIsChecking(true);
        setStatusError('');
      }
      try {
        const res = await paymentApi.getTransaction(draft.transactionId);
        const trx = res?.data;
        const st = trx?.payment_status || 'pending';
        setPaymentStatus(st);
        if (st === 'paid') {
          markConfirmed();
        } else if (manual && st === 'pending') {
          setStatusError('Pembayaran belum diterima. Jika sudah scan QRIS, tunggu beberapa detik lalu cek ulang.');
        }
      } catch (err) {
        if (manual) {
          setStatusError(err?.message || 'Gagal memeriksa status pembayaran.');
        }
      } finally {
        if (manual) setIsChecking(false);
      }
    },
    [draft?.transactionId, confirmed, markConfirmed]
  );

  // Polling otomatis setiap 4 detik selama status masih pending
  useEffect(() => {
    if (!draft?.transactionId || confirmed || paymentStatus !== 'pending') return undefined;
    const interval = window.setInterval(() => {
      if (getRemainingHoldSeconds(draft.expiresAtIso) <= 0) return;
      pollPaymentStatus({ manual: false });
    }, 4000);
    return () => window.clearInterval(interval);
  }, [draft?.transactionId, draft?.expiresAtIso, confirmed, paymentStatus, pollPaymentStatus]);

  const handleSimulateMockPaid = async () => {
    if (!draft?.invoiceRef || isSimulating || !user) return;
    setIsSimulating(true);
    setStatusError('');
    try {
      await paymentApi.simulateMockPaid({
        payment_gateway_ref: draft.invoiceRef,
        status: 'paid',
      });
      await pollPaymentStatus({ manual: false });
      markConfirmed();
    } catch (err) {
      setStatusError(err?.message || 'Gagal menyimulasikan pembayaran.');
    } finally {
      setIsSimulating(false);
    }
  };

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
  const isExpired =
    !confirmed && (remainingSeconds <= 0 || paymentStatus === 'expired' || paymentStatus === 'failed');
  const isMockProvider = draft?.paymentProvider === 'mock';
  const qrImageUrl =
    draft?.paymentUrl && /^https?:\/\//i.test(draft.paymentUrl) ? draft.paymentUrl : null;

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
                Pembayaran Berhasil!
              </h1>
              <p className="text-sm text-humind-neutral-600 leading-relaxed max-w-md mx-auto">
                Sesi konselingmu bersama{' '}
                <strong className="text-humind-ink">{confirmed.practitionerName}</strong>{' '}
                telah resmi terjadwal.
              </p>
            </div>

            <div className="rounded-2xl bg-humind-surface/75 border border-humind-neutral-200/70 p-4 text-left space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-humind-neutral-500">Kode Pesanan</span>
                <span className="font-semibold text-humind-ink tabular-nums-clean">
                  {confirmed.orderNumber}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-humind-neutral-500">Jadwal Sesi</span>
                <span className="font-semibold text-humind-ink text-right">
                  {confirmed.dateFullLabel} · {confirmed.displayedRangeLabel} WIB
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-humind-neutral-500">Nama di Ruang Sesi</span>
                <span className="font-semibold text-humind-ink">
                  {confirmed.clientDisplayName}
                </span>
              </div>
              <div className="flex justify-between gap-2 pt-2 border-t border-humind-neutral-200/70">
                <span className="text-humind-neutral-500">Total Dibayar (QRIS)</span>
                <span className="font-bold text-humind-cobalt tabular-nums-clean">
                  {formatRupiah(confirmed.totalPrice)}
                </span>
              </div>
            </div>

            {confirmed.isPsychologist && confirmed.sessionId ? (
              <>
                <div className="rounded-2xl bg-humind-primary-50/70 border border-humind-primary-100 p-4 text-left flex items-start gap-3">
                  <ClipboardText
                    weight="fill"
                    className="w-5 h-5 text-humind-cobalt shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1 text-xs leading-relaxed">
                    <p className="font-semibold text-humind-ink">
                      Langkah persiapan sebelum sesi (opsional, ~3 menit)
                    </p>
                    <p className="text-humind-neutral-600">
                      Isi inventori singkat DASS-21 agar psikologmu punya gambaran awal kondisimu. Hasil bersifat rahasia dan tidak ditampilkan sebagai skor ke kamu.
                    </p>
                  </div>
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
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-humind-wellness-50 text-humind-wellness-700 border border-humind-wellness-200/80 text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-humind-wellness-600 animate-pulse" />
              <span>{isMockProvider ? 'Mode Mock Lokal' : 'Midtrans QRIS Aktif'}</span>
            </span>
          </div>

          {/* QR Code Area */}
          <div className="p-6 sm:p-8 flex flex-col items-center text-center space-y-5">
            <img
              src="/images/qris-logo.svg"
              alt="QRIS"
              className="h-8 w-auto object-contain"
            />

            <div className="w-60 h-60 rounded-3xl bg-white p-3 border-2 border-humind-cobalt/25 flex items-center justify-center shadow-soft overflow-hidden">
              {qrImageUrl ? (
                <img
                  src={qrImageUrl}
                  alt="Kode QRIS Pembayaran Humind"
                  className="w-full h-full object-contain"
                />
              ) : (
                <QrCode weight="fill" className="w-44 h-44 text-humind-ink" aria-hidden="true" />
              )}
            </div>

            {statusError && (
              <div
                role="alert"
                className="w-full max-w-md rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800 flex items-start gap-2 text-left"
              >
                <WarningCircle weight="fill" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{statusError}</span>
              </div>
            )}

            <div className="space-y-1 max-w-sm">
              <p className="text-sm font-bold text-humind-ink">
                {isExpired
                  ? 'Batas waktu pembayaran telah habis'
                  : 'Scan kode QR di atas sebelum waktu habis'}
              </p>
              <p className="text-xs text-humind-neutral-600 leading-relaxed">
                Status pembayaran diperiksa otomatis setiap beberapa detik begitu konfirmasi diterima dari <strong>Midtrans</strong>.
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
                disabled={isChecking || isExpired}
                onClick={() => pollPaymentStatus({ manual: true })}
              >
                {isChecking ? (
                  <span className="inline-flex items-center gap-2">
                    <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Memeriksa status...</span>
                  </span>
                ) : isExpired ? (
                  'Waktu Pembayaran Habis'
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <ArrowClockwise weight="bold" className="w-4 h-4" aria-hidden="true" />
                    <span>Cek Status Pembayaran</span>
                  </span>
                )}
              </Button>

              {isMockProvider && !isExpired && (
                <Button
                  variant="outline"
                  size="lg"
                  disabled={isSimulating}
                  onClick={handleSimulateMockPaid}
                >
                  {isSimulating ? 'Memproses...' : 'Simulasikan Lunas'}
                </Button>
              )}

              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('/pembayaran/ringkasan')}
              >
                Kembali
              </Button>
            </div>

            <div className="inline-flex items-center gap-1.5 text-[11px] text-humind-neutral-500">
              <ShieldCheck weight="fill" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
              <span>Terverifikasi otomatis melalui webhook <strong>Midtrans</strong></span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
