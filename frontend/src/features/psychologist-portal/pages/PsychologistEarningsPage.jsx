import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Wallet,
  Bank,
  Clock,
  CheckCircle,
  Info,
  ArrowUpRight,
  WarningCircle,
  X,
  ShieldCheck,
  Receipt,
} from '@phosphor-icons/react';
import Button from '../../../components/common/Button';
import Badge from '../../../components/common/Badge';
import {
  usePsychologistPortal,
  formatIndonesianDate,
  REVENUE_SHARE_PERCENT,
  MIN_PAYOUT_IDR,
} from '../context/PsychologistPortalContext';
import { formatRupiah } from '../../../data/specialties';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const EARNING_STATUS_META = {
  available: { label: 'Siap Cair', variant: 'success' },
  pending: { label: 'Menunggu Sesi', variant: 'default' },
  requested: { label: 'Sedang Diajukan', variant: 'warning' },
  processing: { label: 'Diproses Admin', variant: 'primary' },
  paid_out: { label: 'Sudah Dicairkan', variant: 'primary' },
};

const METHOD_LABELS = {
  chat: 'Chat',
  call: 'Voice Call',
  video: 'Video Call',
};

function formatDateTime(isoStr) {
  if (!isoStr) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoStr));
  } catch {
    return '-';
  }
}

export default function PsychologistEarningsPage() {
  const {
    payoutAccount,
    payouts,
    earningLedger,
    availableBalanceIdr,
    requestedPayoutIdr,
    pendingSessionsValueIdr,
    totalPaidOutIdr,
    requestPayout,
  } = usePsychologistPortal();

  const [activeTab, setActiveTab] = useState('ledger'); // 'ledger' | 'payouts'
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState(String(availableBalanceIdr));
  const [modalError, setModalError] = useState('');
  const [successBanner, setSuccessBanner] = useState('');

  const canWithdraw = availableBalanceIdr >= MIN_PAYOUT_IDR;

  const openWithdrawModal = () => {
    setModalError('');
    setWithdrawAmount(String(availableBalanceIdr));
    setShowWithdrawModal(true);
  };

  const handleConfirmWithdraw = (e) => {
    e.preventDefault();
    setModalError('');
    const numeric = Number(String(withdrawAmount).replace(/[^0-9]/g, ''));
    const res = requestPayout(numeric);
    if (!res.ok) {
      setModalError(res.error);
      return;
    }
    setShowWithdrawModal(false);
    setActiveTab('payouts');
    setSuccessBanner(
      `Pengajuan pencairan ${res.payout.payout_number} sebesar ${formatRupiah(res.payout.amount_idr)} berhasil dikirim ke tim finance Humind (SLA 1–2 hari kerja).`
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Revenue Share Transparency Notice (OQ-10) */}
      <section className="rounded-[24px] bg-humind-primary-50/80 border border-humind-primary-100 p-4 sm:p-5 flex items-start gap-3">
        <Info weight="duotone" className="w-5 h-5 text-humind-cobalt shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 text-xs text-humind-neutral-700 leading-relaxed">
          <p className="font-semibold text-humind-ink">
            Skema Bagi Hasil Estimasi Awal ({REVENUE_SHARE_PERCENT}% Psikolog / {100 - REVENUE_SHARE_PERCENT}% Platform · OQ-10 TBD)
          </p>
          <p>
            Hak psikolog dihitung dari harga bersih per sesi setelah diskon bundling dan masuk ke <strong>Saldo Siap Cair</strong> setelah sesi selesai. Anda bebas mengajukan pencairan kapan saja saat saldo mencapai minimal <strong className="text-humind-ink">{formatRupiah(MIN_PAYOUT_IDR)}</strong>.
          </p>
        </div>
      </section>

      {successBanner && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-humind-wellness-50 border border-humind-wellness-100 text-xs font-medium text-humind-wellness-700 flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle weight="duotone" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{successBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessBanner('')}
            aria-label="Tutup pemberitahuan"
            className="text-humind-wellness-700 hover:text-humind-ink shrink-0"
          >
            <X weight="bold" className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3 Balance Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Ready to Withdraw Card (Primary Cobalt Highlight) */}
        <div className="rounded-[26px] bg-humind-cobalt text-white p-6 shadow-soft flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-white/75">Saldo Siap Cair</p>
              <p className="font-display text-3xl font-semibold text-white tabular-nums-clean mt-1">
                {formatRupiah(availableBalanceIdr)}
              </p>
            </div>
            <span className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <Wallet weight="duotone" className="w-5 h-5 text-humind-lime" aria-hidden="true" />
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-white/75">
              Min. tarik {formatRupiah(MIN_PAYOUT_IDR)}
            </span>
            <button
              type="button"
              onClick={openWithdrawModal}
              disabled={!canWithdraw}
              className="px-4 py-2 rounded-full bg-white text-humind-ink hover:bg-humind-lime text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Ajukan Pencairan
            </button>
          </div>
        </div>

        {/* Pending Sessions + In-Flight Requests */}
        <div className="rounded-[26px] bg-white p-6 border border-humind-neutral-200/75 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-humind-neutral-500">
                Menunggu Sesi & Proses
              </p>
              <p className="font-display text-3xl font-semibold text-humind-ink tabular-nums-clean mt-1">
                {formatRupiah(pendingSessionsValueIdr + requestedPayoutIdr)}
              </p>
            </div>
            <span className="w-10 h-10 rounded-2xl bg-humind-surface text-humind-cobalt flex items-center justify-center shrink-0">
              <Clock weight="duotone" className="w-5 h-5" aria-hidden="true" />
            </span>
          </div>
          <p className="text-[11px] text-humind-neutral-500 leading-relaxed">
            Terjadwal: <strong className="text-humind-ink tabular-nums-clean">{formatRupiah(pendingSessionsValueIdr)}</strong> · Sedang diajukan: <strong className="text-humind-ink tabular-nums-clean">{formatRupiah(requestedPayoutIdr)}</strong>
          </p>
        </div>

        {/* Total Paid Out */}
        <div className="rounded-[26px] bg-white p-6 border border-humind-neutral-200/75 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-humind-neutral-500">
                Total Sudah Dicairkan
              </p>
              <p className="font-display text-3xl font-semibold text-humind-ink tabular-nums-clean mt-1">
                {formatRupiah(totalPaidOutIdr)}
              </p>
            </div>
            <span className="w-10 h-10 rounded-2xl bg-humind-wellness-50 text-humind-wellness-700 flex items-center justify-center shrink-0">
              <CheckCircle weight="duotone" className="w-5 h-5" aria-hidden="true" />
            </span>
          </div>
          <p className="text-[11px] text-humind-neutral-500">
            {payouts.filter((p) => p.status === 'paid_out').length} transaksi pencairan berhasil ditransfer
          </p>
        </div>
      </section>

      {/* Main Split: Tabs Table (8 cols) + Bank Account Card (4 cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 min-w-0 bg-white rounded-[26px] border border-humind-neutral-200/75 overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-humind-neutral-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2" role="tablist" aria-label="Tab pendapatan">
              {[
                { id: 'ledger', label: `Rincian per Sesi (${earningLedger.length})` },
                { id: 'payouts', label: `Riwayat Pencairan (${payouts.length})` },
              ].map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-humind-ink text-white'
                        : 'bg-humind-surface text-humind-neutral-700 hover:bg-humind-primary-50 hover:text-humind-cobalt'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {activeTab === 'ledger' ? (
            <div className="divide-y divide-humind-neutral-100">
              {earningLedger.map((row) => {
                const statusMeta =
                  EARNING_STATUS_META[row.earning_status] || EARNING_STATUS_META.pending;
                return (
                  <article
                    key={row.session_id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-humind-surface/40 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-humind-ink">
                          {row.client_display_name}
                        </span>
                        <Badge variant={statusMeta.variant} size="sm">
                          {statusMeta.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-humind-neutral-500">
                        {row.order_number} · {formatIndonesianDate(row.scheduled_date)} ·{' '}
                        {METHOD_LABELS[row.counseling_method] || row.counseling_method} (Paket {row.total_sessions} sesi)
                      </p>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <p className="text-sm font-bold text-humind-cobalt tabular-nums-clean">
                        +{formatRupiah(row.psychologist_share_idr)}
                      </p>
                      <p className="text-[11px] text-humind-neutral-400 tabular-nums-clean">
                        dari {formatRupiah(row.net_price_idr)} bersih/sesi
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="divide-y divide-humind-neutral-100">
              {payouts.length > 0 ? (
                payouts.map((pay) => {
                  const isPaid = pay.status === 'paid_out';
                  return (
                    <article key={pay.id} className="p-4 sm:px-5 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-humind-ink">
                              <Receipt weight="duotone" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
                              <span>{pay.payout_number}</span>
                            </span>
                            <Badge variant={isPaid ? 'success' : 'warning'} size="sm">
                              {isPaid ? 'Sudah Dicairkan' : 'Menunggu Transfer'}
                            </Badge>
                          </div>
                          <p className="text-xs text-humind-neutral-500">
                            {pay.bank_name} •••• {pay.account_number.slice(-4)} a.n. {pay.account_holder_name}
                          </p>
                        </div>

                        <p className="text-base font-bold text-humind-ink tabular-nums-clean">
                          {formatRupiah(pay.amount_idr)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-humind-neutral-500">
                        <span>Diajukan: {formatDateTime(pay.requested_at)} WIB</span>
                        {pay.paid_at && <span>Ditransfer: {formatDateTime(pay.paid_at)} WIB</span>}
                        {pay.transfer_ref && (
                          <span className="font-mono text-humind-neutral-700">
                            Ref: {pay.transfer_ref}
                          </span>
                        )}
                      </div>

                      {pay.admin_note && (
                        <p className="text-[11px] text-humind-neutral-600 bg-humind-surface px-3 py-2 rounded-xl">
                          {pay.admin_note}
                        </p>
                      )}
                    </article>
                  );
                })
              ) : (
                <div className="p-8 text-center text-xs text-humind-neutral-500">
                  Belum ada riwayat pengajuan pencairan dana.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right 4 Cols: Destination Bank Account */}
        <aside className="xl:col-span-4 min-w-0 space-y-4">
          <div className="bg-white rounded-[26px] p-6 border border-humind-neutral-200/75 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
                  <Bank weight="duotone" className="w-5 h-5" aria-hidden="true" />
                </span>
                <h3 className="text-sm font-semibold text-humind-ink">Rekening Pencairan</h3>
              </div>
              <Badge variant="sipp" size="sm" icon={ShieldCheck}>
                Terverifikasi
              </Badge>
            </div>

            <div className="p-4 rounded-2xl bg-humind-surface space-y-1.5 text-xs">
              <p className="font-bold text-humind-ink text-sm">{payoutAccount.bank_name}</p>
              <p className="font-mono text-humind-neutral-700 tracking-wide">
                {payoutAccount.account_number}
              </p>
              <p className="text-humind-neutral-500">a.n. {payoutAccount.account_holder_name}</p>
            </div>

            <p className="text-[11px] text-humind-neutral-500 leading-relaxed">
              Demi keamanan dana, perubahan nomor rekening tujuan memerlukan verifikasi singkat oleh tim admin Humind.
            </p>

            <Link
              to="/psychologist/support?topic=payout"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-humind-neutral-200 bg-white hover:bg-humind-surface text-xs font-semibold text-humind-cobalt transition-colors"
            >
              <span>Ajukan Ubah Rekening</span>
              <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="bg-white rounded-[24px] p-5 border border-humind-neutral-200/75 space-y-2 text-xs text-humind-neutral-600 leading-relaxed">
            <p className="font-semibold text-humind-ink">Alur Pencairan Fleksibel</p>
            <p>
              1. Ajukan pencairan kapan saja tanpa menunggu jadwal bulanan saat saldo ≥{' '}
              <strong className="text-humind-ink">{formatRupiah(MIN_PAYOUT_IDR)}</strong>.
            </p>
            <p>
              2. Tim finance memverifikasi &amp; mentransfer ke rekening Anda dalam{' '}
              <strong className="text-humind-ink">1–2 hari kerja</strong>.
            </p>
            <p>
              3. Nomor referensi transfer langsung tercatat pada tab <em>Riwayat Pencairan</em>.
            </p>
          </div>
        </aside>
      </section>

      {/* Withdraw Confirmation Modal */}
      <AnimatePresence>
        {showWithdrawModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-humind-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setShowWithdrawModal(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.22, ease: EASE_HUMIND }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleConfirmWithdraw}
              className="bg-white rounded-[28px] max-w-md w-full p-6 shadow-hero space-y-4 relative"
            >
              <button
                type="button"
                onClick={() => setShowWithdrawModal(false)}
                className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 flex items-center justify-center"
                aria-label="Tutup form pencairan"
              >
                <X weight="bold" className="w-4 h-4" />
              </button>

              <div className="space-y-1 pr-8">
                <h3 className="font-sans text-lg font-semibold text-humind-ink">
                  Ajukan Pencairan Saldo
                </h3>
                <p className="text-xs text-humind-neutral-500">
                  Saldo siap cair tersedia:{' '}
                  <strong className="text-humind-cobalt tabular-nums-clean">
                    {formatRupiah(availableBalanceIdr)}
                  </strong>
                </p>
              </div>

              {modalError && (
                <div
                  role="alert"
                  className="p-3 rounded-2xl bg-[#FFF6F6] border border-rose-200 text-xs font-medium text-rose-700 flex items-start gap-2"
                >
                  <WarningCircle weight="duotone" className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="withdraw-amt" className="text-xs font-semibold text-humind-ink">
                    Nominal Pencairan (Rp)
                  </label>
                  <button
                    type="button"
                    onClick={() => setWithdrawAmount(String(availableBalanceIdr))}
                    className="text-[11px] font-semibold text-humind-cobalt hover:text-humind-ink"
                  >
                    Tarik Semua
                  </button>
                </div>
                <input
                  id="withdraw-amt"
                  type="number"
                  min={MIN_PAYOUT_IDR}
                  max={availableBalanceIdr}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-humind-neutral-200 text-sm font-semibold text-humind-ink tabular-nums-clean focus:outline-none focus:ring-2 focus:ring-humind-cobalt"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-humind-surface text-xs space-y-1">
                <p className="text-humind-neutral-500">Rekening tujuan:</p>
                <p className="font-semibold text-humind-ink">
                  {payoutAccount.bank_name} · {payoutAccount.account_number}
                </p>
                <p className="text-humind-neutral-600">a.n. {payoutAccount.account_holder_name}</p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={() => setShowWithdrawModal(false)}>
                  Batal
                </Button>
                <Button type="submit" variant="ink" size="sm" iconLeft={CheckCircle}>
                  Kirim Pengajuan
                </Button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
