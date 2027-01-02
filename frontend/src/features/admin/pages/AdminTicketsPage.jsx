import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle, XCircle } from '@phosphor-icons/react';
import { adminApi } from '../../../lib/humindApi';
import { formatDateTimeID } from '../utils/adminFormat';

const topicLabels = {
  sipp: 'Izin / SIPP',
  emergency_reschedule: 'Reschedule Darurat',
  technical: 'Teknis',
  payout: 'Payout / Keuangan',
  other: 'Lainnya',
};

const statusConfig = {
  pending: { label: 'Menunggu', style: 'bg-amber-50 text-amber-700' },
  in_progress: { label: 'Ditangani', style: 'bg-blue-50 text-blue-700' },
  resolved: { label: 'Selesai', style: 'bg-emerald-50 text-emerald-700' },
};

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

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [search, setSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ status: 'in_progress', admin_note: '' });
  const [submitting, setSubmitting] = useState(false);

  const showToast = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((curr) => (curr?.message === message ? null : curr));
    }, 5000);
  };

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listTickets();
      setTickets(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(err?.message || 'Gagal memuat daftar tiket bantuan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const filteredTickets = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return tickets.filter((t) => {
      const psyName = t.psychologist_profiles?.full_name_with_title || '';
      const matchesTopic = topicFilter === 'all' || t.topic === topicFilter;
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchesSearch =
        !keyword ||
        String(t.ticket_number || '').toLowerCase().includes(keyword) ||
        String(t.subject || '').toLowerCase().includes(keyword) ||
        psyName.toLowerCase().includes(keyword);
      return matchesTopic && matchesStatus && matchesSearch;
    });
  }, [tickets, search, topicFilter, statusFilter]);

  const openTicketModal = (ticket) => {
    setSelected(ticket);
    setForm({
      status: ticket.status || 'pending',
      admin_note: ticket.admin_note || '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      await adminApi.updateTicket(selected.id, {
        status: form.status,
        admin_note: form.admin_note.trim(),
      });
      setSelected(null);
      showToast('success', `Tiket ${selected.ticket_number} berhasil diperbarui.`);
      await loadTickets();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan tanggapan tiket.');
    } finally {
      setSubmitting(false);
    }
  };

  const pendingCount = tickets.filter((t) => t.status === 'pending').length;
  const inProgressCount = tickets.filter((t) => t.status === 'in_progress').length;
  const resolvedCount = tickets.filter((t) => t.status === 'resolved').length;

  return (
    <div className="space-y-7">
      <div>
        <p className="text-sm text-humind-neutral-500">Administration / Tiket Bantuan</p>
        <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
          Tiket Bantuan Praktisi
        </h1>
        <p className="mt-1 text-sm text-humind-neutral-500">
          Kelola permintaan pembaruan SIPP, reschedule darurat, kendala teknis, dan pertanyaan payout dari praktisi.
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
        {[
          { label: 'Total Tiket', value: tickets.length },
          { label: 'Menunggu', value: pendingCount },
          { label: 'Sedang Ditangani', value: inProgressCount },
          { label: 'Selesai', value: resolvedCount },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-humind-neutral-500">{item.label}</p>
            <p className="mt-2 text-3xl font-bold text-humind-ink">{item.value}</p>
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
              placeholder="Cari nomor tiket, subjek, atau praktisi..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-humind-cobalt"
            />
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-humind-cobalt"
            >
              <option value="all">Semua Topik</option>
              {Object.entries(topicLabels).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-humind-cobalt"
            >
              <option value="all">Semua Status</option>
              <option value="pending">Menunggu</option>
              <option value="in_progress">Ditangani</option>
              <option value="resolved">Selesai</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th className="px-6 py-4 font-semibold">Nomor Tiket</th>
                <th className="px-6 py-4 font-semibold">Praktisi</th>
                <th className="px-6 py-4 font-semibold">Topik</th>
                <th className="px-6 py-4 font-semibold">Subjek</th>
                <th className="px-6 py-4 font-semibold">Waktu</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-sm text-slate-400">
                    Memuat tiket bantuan...
                  </td>
                </tr>
              )}

              {!loading &&
                filteredTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 text-sm font-semibold text-humind-cobalt">
                      {t.ticket_number}
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-slate-800">
                      {t.psychologist_profiles?.full_name_with_title || 'Praktisi'}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {topicLabels[t.topic] || t.topic}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="max-w-[260px] truncate text-sm text-slate-700" title={t.subject}>
                        {t.subject}
                      </p>
                      {t.reference_number && (
                        <p className="mt-0.5 text-xs text-slate-400">
                          Ref: {t.reference_number}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {formatDateTimeID(t.created_at)}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => openTicketModal(t)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Tanggapi
                      </button>
                    </td>
                  </tr>
                ))}

              {!loading && filteredTickets.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-6 py-14 text-center">
                    <p className="font-semibold text-slate-600">Tidak ada tiket bantuan</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Reply Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Tanggapi Tiket Bantuan</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selected.ticket_number} · {topicLabels[selected.topic] || selected.topic}
                </p>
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
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Dari Praktisi</p>
                <p className="mt-1 text-sm font-bold text-slate-800">
                  {selected.psychologist_profiles?.full_name_with_title || '-'}
                </p>
                {selected.reference_number && (
                  <p className="mt-1 text-xs text-slate-500">
                    Nomor Referensi: <span className="font-semibold">{selected.reference_number}</span>
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-bold text-slate-800">{selected.subject}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                  {selected.message}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Status Tiket
                  </span>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                  >
                    <option value="pending">Menunggu (Pending)</option>
                    <option value="in_progress">Sedang Ditangani (In Progress)</option>
                    <option value="resolved">Selesai (Resolved)</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Balasan / Catatan Admin
                  </span>
                  <textarea
                    rows={4}
                    value={form.admin_note}
                    onChange={(e) => setForm({ ...form, admin_note: e.target.value })}
                    placeholder="Tulis tanggapan untuk praktisi..."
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
                    {submitting ? 'Menyimpan...' : 'Simpan Tanggapan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
