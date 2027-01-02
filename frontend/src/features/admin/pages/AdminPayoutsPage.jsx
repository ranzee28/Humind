import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle, XCircle } from '@phosphor-icons/react';
import { adminApi } from '../../../lib/humindApi';
import { formatCurrencyIDR, formatDateTimeID } from '../utils/adminFormat';

const statusConfig = {
  requested: { label: 'Diajukan', style: 'bg-amber-50 text-amber-700' },
  processing: { label: 'Diproses', style: 'bg-blue-50 text-blue-700' },
  paid_out: { label: 'Sudah Dibayar', style: 'bg-emerald-50 text-emerald-700' },
  rejected: { label: 'Ditolak', style: 'bg-rose-50 text-rose-600' },
};

function extractBank(raw) {
  if (!raw) return null;
  return Array.isArray(raw) ? raw[0] || null : raw;
}

function StatusBadge({ status }) {
  const cfg = statusConfig[status] || {
    label: status || '-',
    style: 'bg-slate-100 text-slate-600',
  };
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${cfg.style}`}>
      {cfg.label}
    </span>
  );
}

export default function AdminPayoutsPage() {
  const [payouts, setPayouts] = useState([]);
  const [bankMap, setBankMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({
    status: 'processing',
    transfer_ref: '',
    admin_note: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const showToast = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((curr) => (curr?.message === message ? null : curr));
    }, 5000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [payRes, psyRes] = await Promise.all([
        adminApi.listPayouts(),
        adminApi.listPsychologists(),
      ]);
      setPayouts(Array.isArray(payRes?.data) ? payRes.data : []);
      const psyRows = Array.isArray(psyRes?.data) ? psyRes.data : [];
      const nextMap = {};
      psyRows.forEach((p) => {
        const bank = extractBank(p.psychologist_payout_accounts);
        if (bank) nextMap[p.id] = bank;
      });
      setBankMap(nextMap);
    } catch (err) {
      setError(err?.message || 'Gagal memuat daftar pencairan dana.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredPayouts = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return payouts.filter((item) => {
      const psyName = item.psychologist_profiles?.full_name_with_title || '';
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchesSearch =
        !keyword ||
        String(item.payout_number || '').toLowerCase().includes(keyword) ||
        psyName.toLowerCase().includes(keyword) ||
        String(item.transfer_ref || '').toLowerCase().includes(keyword);
      return matchesStatus && matchesSearch;
    });
  }, [payouts, statusFilter, search]);

  const stats = useMemo(() => {
    const requested = payouts.filter((p) => p.status === 'requested');
    const processing = payouts.filter((p) => p.status === 'processing');
    const paidOut = payouts.filter((p) => p.status === 'paid_out');
    return [
      {
        label: 'Total Pengajuan',
        value: payouts.length,
        desc: 'Seluruh permintaan payout',
      },
      {
        label: 'Diajukan',
        value: requested.length,
        desc: formatCurrencyIDR(
          requested.reduce((acc, p) => acc + Number(p.amount_idr || 0), 0)
        ),
      },
      {
        label: 'Sedang Diproses',
        value: processing.length,
        desc: formatCurrencyIDR(
          processing.reduce((acc, p) => acc + Number(p.amount_idr || 0), 0)
        ),
      },
      {
        label: 'Sudah Dibayar',
        value: paidOut.length,
        desc: formatCurrencyIDR(
          paidOut.reduce((acc, p) => acc + Number(p.amount_idr || 0), 0)
        ),
      },
    ];
  }, [payouts]);

  const openProcessModal = (item) => {
    setSelected(item);
    setForm({
      status: item.status === 'requested' ? 'processing' : 'paid_out',
      transfer_ref: item.transfer_ref || '',
      admin_note: item.admin_note || '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      await adminApi.updatePayout(selected.id, {
        status: form.status,
        transfer_ref: form.transfer_ref.trim(),
        admin_note: form.admin_note.trim(),
      });
      setSelected(null);
      showToast(
        'success',
        `Pencairan ${selected.payout_number} berhasil diperbarui ke status ${statusConfig[form.status]?.label || form.status}.`
      );
      await loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal memproses pencairan dana.');
    } finally {
      setSubmitting(false);
    }
  };

  const isFinal = (status) => status === 'paid_out' || status === 'rejected';

  return (
    <div className="space-y-7">
      <div>
        <p className="text-sm text-humind-neutral-500">Administration / Pencairan Dana</p>
        <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
          Pencairan Dana (Payout)
        </h1>
        <p className="mt-1 text-sm text-humind-neutral-500">
          Proses pengajuan penarikan saldo mitra praktisi (minimal Rp100.000). Status Sudah Dibayar atau Ditolak bersifat final.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {feedback.type === 'error' ? <XCircle size={18} /> : <CheckCircle size={18} />}
          <span>{feedback.message}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Stats */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-humind-neutral-500">{item.label}</p>
            <p className="mt-2 text-3xl font-bold text-humind-ink">{item.value}</p>
            <p className="mt-1 text-xs text-humind-neutral-400">{item.desc}</p>
          </div>
        ))}
      </section>

      {/* Table */}
      <section className="overflow-hidden rounded-2xl border border-humind-neutral-200 bg-white shadow-sm">
        <div className="border-b border-humind-neutral-100 p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor payout, nama praktisi, atau ref..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-humind-cobalt md:col-span-2"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-humind-cobalt"
            >
              <option value="all">Semua Status</option>
              <option value="requested">Diajukan</option>
              <option value="processing">Diproses</option>
              <option value="paid_out">Sudah Dibayar</option>
              <option value="rejected">Ditolak</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th className="px-6 py-4 font-semibold">Nomor Payout</th>
                <th className="px-6 py-4 font-semibold">Praktisi</th>
                <th className="px-6 py-4 font-semibold">Rekening Tujuan</th>
                <th className="px-6 py-4 font-semibold">Nominal</th>
                <th className="px-6 py-4 font-semibold">Diajukan / Dibayar</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-sm text-slate-400">
                    Memuat pengajuan pencairan...
                  </td>
                </tr>
              )}

              {!loading &&
                filteredPayouts.map((item) => {
                  const bank = bankMap[item.psychologist_id] || null;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4">
                        <p className="text-sm font-semibold text-humind-cobalt">
                          {item.payout_number}
                        </p>
                        {item.transfer_ref && (
                          <p className="mt-0.5 text-xs text-slate-500">
                            Ref: {item.transfer_ref}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-semibold text-slate-800">
                          {item.psychologist_profiles?.full_name_with_title || 'Praktisi'}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        {bank ? (
                          <div>
                            <p className="text-xs font-semibold text-slate-700">
                              {bank.bank_name} · ****{bank.account_number_last4}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {bank.account_holder_name}
                              {bank.verified ? ' (Verified)' : ' (Unverified)'}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm font-bold text-slate-800">
                        {formatCurrencyIDR(item.amount_idr)}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        <p>Ajuan: {formatDateTimeID(item.requested_at)}</p>
                        {item.paid_at && (
                          <p className="mt-0.5 text-emerald-700">
                            Bayar: {formatDateTimeID(item.paid_at)}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openProcessModal(item)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {isFinal(item.status) ? 'Detail' : 'Proses Payout'}
                        </button>
                      </td>
                    </tr>
                  );
                })}

              {!loading && filteredPayouts.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-6 py-14 text-center">
                    <p className="font-semibold text-slate-600">
                      Belum ada pengajuan pencairan dana
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Process Payout Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  {isFinal(selected.status) ? 'Detail Payout' : 'Proses Pencairan Dana'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">{selected.payout_number}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Praktisi</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {selected.psychologist_profiles?.full_name_with_title || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Nominal Pencairan</p>
                  <p className="mt-1 font-bold text-slate-800">
                    {formatCurrencyIDR(selected.amount_idr)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status Saat Ini</p>
                  <div className="mt-1">
                    <StatusBadge status={selected.status} />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Rekening</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {bankMap[selected.psychologist_id]
                      ? `${bankMap[selected.psychologist_id].bank_name} ****${bankMap[selected.psychologist_id].account_number_last4}`
                      : '-'}
                  </p>
                </div>
              </div>

              {isFinal(selected.status) ? (
                <div className="space-y-3">
                  <div className="rounded-xl bg-slate-50 p-4 text-sm">
                    <p className="text-xs text-slate-500">Referensi Transfer</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {selected.transfer_ref || '-'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4 text-sm">
                    <p className="text-xs text-slate-500">Catatan Finance / Admin</p>
                    <p className="mt-1 text-slate-700">{selected.admin_note || '-'}</p>
                  </div>
                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Ubah Status
                    </span>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                    >
                      <option value="processing">Diproses (Processing)</option>
                      <option value="paid_out">Sudah Dibayar (Paid Out — Final)</option>
                      <option value="rejected">Ditolak (Rejected — Final, Saldo Kembali)</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Nomor Referensi Transfer
                    </span>
                    <input
                      value={form.transfer_ref}
                      onChange={(e) => setForm({ ...form, transfer_ref: e.target.value })}
                      placeholder="Contoh: TRF-BCA-20270102-001"
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Catatan Admin / Finance
                    </span>
                    <textarea
                      rows={3}
                      value={form.admin_note}
                      onChange={(e) => setForm({ ...form, admin_note: e.target.value })}
                      placeholder="Keterangan transfer atau alasan penolakan..."
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                    />
                  </label>

                  <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-xl bg-humind-cobalt px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      {submitting ? 'Menyimpan...' : 'Simpan Status'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
