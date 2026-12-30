import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Clock,
  QrCode,
  ShieldCheck,
  SpinnerGap,
} from '@phosphor-icons/react';
import Button from '../../components/common/Button';
import { formatRupiah } from '../../data/specialties';
import {
  loadPendingCheckout,
  savePendingCheckout,
  getRemainingHoldSeconds,
  formatCountdownParts,
} from '../../utils/pendingCheckout';
import { paymentApi } from '../../lib/humindApi';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

export default function PaymentMethodPage() {
  const navigate = useNavigate();
  const [draft] = useState(() => loadPendingCheckout());
  const [isProcessing, setIsProcessing] = useState(false);
  const [chargeError, setChargeError] = useState('');
  const redirectTimerRef = useRef(null);
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    getRemainingHoldSeconds(draft?.expiresAtIso)
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return () => {
      if (redirectTimerRef.current) window.clearTimeout(redirectTimerRef.current);
    };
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
            <QrCode weight="fill" className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-humind-ink">
              Sesi pembayaran tidak ditemukan
            </h1>
            <p className="text-sm text-humind-neutral-600 leading-relaxed">
              Silakan pilih jadwal konseling terlebih dahulu sebelum masuk ke halaman pembayaran.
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
  const totalPrice = draft.pricing?.final_price_idr || 0;
  const isExpired = remainingSeconds <= 0;

  const handleProceedToQris = async () => {
    if (isExpired || isProcessing) return;
    setChargeError('');
    setIsProcessing(true);

    try {
      // Jika transaksi QRIS untuk order ini sudah dibuat sebelumnya, langsung lanjut
      if (draft.transactionId && (draft.paymentUrl || draft.qrPayload)) {
        redirectTimerRef.current = window.setTimeout(() => {
          navigate('/pembayaran/qris');
        }, 450);
        return;
      }

      if (!draft.orderId) {
        throw new Error('ID pesanan tidak ditemukan. Silakan ulangi pemilihan jadwal.');
      }

      const res = await paymentApi.charge({
        order_id: draft.orderId,
        payment_method: 'QRIS',
      });
      const trx = res?.data;

      savePendingCheckout({
        ...draft,
        transactionId: trx?.id || null,
        invoiceRef: trx?.payment_gateway_ref || draft.invoiceRef,
        paymentUrl: trx?.payment_url || null,
        qrPayload: trx?.qr_payload || null,
        paymentProvider: trx?.provider || 'midtrans',
        expiresAtIso: trx?.expires_at || draft.expiresAtIso,
      });

      redirectTimerRef.current = window.setTimeout(() => {
        navigate('/pembayaran/qris');
      }, 650);
    } catch (err) {
      setIsProcessing(false);
      setChargeError(err?.message || 'Gagal membuat tagihan QRIS. Silakan coba lagi.');
    }
  };

  return (
    <div className="bg-white min-h-[calc(100dvh-76px)] pb-14">
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-6">
        {/* Back + Title */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-2">
            <Link
              to="/pembayaran/ringkasan"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-neutral-500 hover:text-humind-cobalt transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Rangkuman Sesi</span>
            </Link>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-humind-ink">
              Pilih Pembayaran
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

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: EASE_HUMIND }}
          className="bg-white rounded-[26px] border border-humind-neutral-200/80 shadow-soft p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-3">
            <p className="text-xs font-semibold text-humind-neutral-500">
              Dompet Digital &amp; QRIS
            </p>

            <button
              type="button"
              aria-pressed="true"
              className="w-full sm:max-w-[290px] text-left rounded-2xl border-2 border-humind-cobalt bg-humind-primary-50/30 px-5 py-4 flex items-center justify-between gap-4 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src="/images/qris-logo.svg"
                  alt="QRIS"
                  className="h-6 w-auto object-contain shrink-0"
                />
                <span className="font-sans text-[15px] font-medium text-humind-ink">
                  QRIS
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-humind-wellness-50 text-humind-wellness-700 text-[10px] font-semibold shrink-0">
                Instan
              </span>
            </button>
            <p className="text-[11px] text-humind-neutral-500">
              Mendukung GoPay, OVO, DANA, ShopeePay, dan semua aplikasi m-Banking.
            </p>

            <div className="flex items-start gap-2 rounded-xl bg-humind-surface/80 px-4 py-3 text-xs text-humind-neutral-600 leading-relaxed">
              <ShieldCheck weight="fill" className="w-4 h-4 text-humind-cobalt shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Untuk sementara pembayaran hanya tersedia melalui <strong>QRIS</strong> yang diproses aman oleh <strong>Midtrans</strong>.
              </span>
            </div>

            {chargeError && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700"
              >
                {chargeError}
              </div>
            )}
          </div>

          <div className="pt-5 border-t border-humind-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-humind-neutral-500">Total Harga</p>
              <p className="font-display text-2xl font-bold text-humind-ink tabular-nums-clean">
                {formatRupiah(totalPrice)}
              </p>
            </div>
            <Button
              variant="primary"
              size="lg"
              disabled={isExpired || isProcessing}
              className="w-full sm:w-auto sm:min-w-[260px]"
              onClick={handleProceedToQris}
            >
              {isExpired ? 'Waktu Kunci Slot Habis' : 'Pilih Pembayaran'}
            </Button>
          </div>
        </motion.div>
      </div>

      {/* Brief Processing Overlay */}
      <AnimatePresence>
        {isProcessing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-humind-ink/50 backdrop-blur-sm"
            role="status"
            aria-live="polite"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.2, ease: EASE_HUMIND }}
              className="bg-white rounded-[26px] px-8 py-7 max-w-xs w-full shadow-hero ring-1 ring-humind-ink/10 flex flex-col items-center text-center gap-3.5"
            >
              <div className="w-12 h-12 rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
                <SpinnerGap weight="bold" className="w-6 h-6 animate-spin" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="font-sans text-base font-bold text-humind-ink">
                  Memproses Pembayaran
                </p>
                <p className="text-xs text-humind-neutral-500 leading-relaxed">
                  Menyiapkan kode QRIS dari Midtrans...
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
