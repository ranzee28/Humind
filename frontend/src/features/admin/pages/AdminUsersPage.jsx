import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle, XCircle } from '@phosphor-icons/react';
import { adminApi } from '../../../lib/humindApi';
import { formatDateID, formatDateTimeID, getInitials } from '../utils/adminFormat';

const ITEMS_PER_PAGE = 10;

function StatusBadge({ isSuspended }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        isSuspended ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-700'
      }`}
    >
      {isSuspended ? 'Ditangguhkan' : 'Aktif'}
    </span>
  );
}

function ModalShell({ title, subtitle, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            ×
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export default function AdminUsersPage() {
  const [clients, setClients] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: ITEMS_PER_PAGE, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'suspended'
  const [currentPage, setCurrentPage] = useState(1);

  const [detailLoading, setDetailLoading] = useState(false);
  const [detailClient, setDetailClient] = useState(null);

  const [suspendTarget, setSuspendTarget] = useState(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [submittingSuspend, setSubmittingSuspend] = useState(false);

  const showToast = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((curr) => (curr?.message === message ? null : curr));
    }, 5000);
  };

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = { page: currentPage, limit: ITEMS_PER_PAGE };
      if (search.trim()) query.search = search.trim();
      if (statusFilter === 'active') query.suspended = 'false';
      if (statusFilter === 'suspended') query.suspended = 'true';

      const res = await adminApi.listClients(query);
      const payload = res?.data || {};
      setClients(Array.isArray(payload.items) ? payload.items : []);
      setPagination(payload.pagination || { page: currentPage, limit: ITEMS_PER_PAGE, total: 0 });
    } catch (err) {
      setError(err?.message || 'Gagal memuat daftar klien.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadClients();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadClients]);

  const totalPages = Math.max(1, Math.ceil((pagination.total || 0) / ITEMS_PER_PAGE));

  const openDetailModal = async (client) => {
    setDetailClient({ ...client, _loading: true });
    setDetailLoading(true);
    try {
      const res = await adminApi.getClientDetail(client.id);
      setDetailClient(res?.data || client);
    } catch (err) {
      showToast('error', err?.message || 'Gagal memuat detail lengkap klien.');
      setDetailClient(client);
    } finally {
      setDetailLoading(false);
    }
  };

  const openSuspendModal = (client) => {
    setSuspendTarget(client);
    setSuspendReason(
      client.is_suspended ? '' : client.suspended_reason || ''
    );
  };

  const handleConfirmSuspend = async (e) => {
    e.preventDefault();
    if (!suspendTarget) return;

    const nextSuspended = !suspendTarget.is_suspended;
    setSubmittingSuspend(true);
    try {
      await adminApi.suspendClient(suspendTarget.id, {
        is_suspended: nextSuspended,
        reason: nextSuspended
          ? suspendReason.trim() || 'Dinonaktifkan oleh administrator Humind.'
          : '',
      });
      setSuspendTarget(null);
      setDetailClient((prev) => (prev?.id === suspendTarget.id ? null : prev));
      showToast(
        'success',
        `Akun klien ${suspendTarget.legal_full_name || suspendTarget.email} berhasil ${
          nextSuspended ? 'ditangguhkan' : 'diaktifkan kembali'
        }.`
      );
      await loadClients();
    } catch (err) {
      showToast('error', err?.message || 'Gagal memperbarui status akun klien.');
    } finally {
      setSubmittingSuspend(false);
    }
  };

  const activeOnPage = clients.filter((c) => !c.is_suspended).length;
  const suspendedOnPage = clients.filter((c) => c.is_suspended).length;

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-7">
      {/* Heading */}
      <div>
        <p className="text-sm text-humind-neutral-500">Administration / Pengguna</p>
        <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
          Manajemen Pengguna (Klien)
        </h1>
        <p className="mt-1 text-sm text-humind-neutral-500">
          Lihat detail profil klien, kontak darurat, jumlah order, dan kelola status suspend akun. Demi kepatuhan UU PDP dan histori transaksi, akun tidak dihapus permanen.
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

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: 'Total Klien (Filter)', value: pagination.total || 0 },
          { label: 'Aktif (Halaman Ini)', value: activeOnPage },
          { label: 'Ditangguhkan (Halaman Ini)', value: suspendedOnPage },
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
          <h2 className="text-lg font-bold text-humind-ink">Daftar Klien</h2>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama legal, alias, atau email..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-humind-cobalt focus:ring-2 focus:ring-blue-100 md:col-span-2"
            />

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-humind-cobalt"
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="suspended">Ditangguhkan</option>
            </select>
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-humind-cobalt hover:underline"
            >
              Reset filter
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th className="px-6 py-4 font-semibold">Klien</th>
                <th className="px-6 py-4 font-semibold">Alias Anonim</th>
                <th className="px-6 py-4 font-semibold">Nomor HP</th>
                <th className="px-6 py-4 font-semibold">Bergabung</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-sm text-slate-400">
                    Memuat daftar klien...
                  </td>
                </tr>
              )}

              {!loading &&
                clients.map((client) => {
                  const displayName = client.legal_full_name || client.alias_name || client.email;
                  return (
                    <tr key={client.id} className="transition hover:bg-slate-50/70">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">
                            {getInitials(displayName)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{displayName}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{client.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {client.is_anonymous ? client.alias_name || 'Kawan Biru' : '-'}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {client.phone_number || '-'}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {formatDateID(client.created_at)}
                      </td>

                      <td className="px-6 py-4">
                        <StatusBadge isSuspended={client.is_suspended} />
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openDetailModal(client)}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            Lihat Detail
                          </button>

                          <button
                            type="button"
                            onClick={() => openSuspendModal(client)}
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                              client.is_suspended
                                ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                : 'border-rose-200 text-rose-600 hover:bg-rose-50'
                            }`}
                          >
                            {client.is_suspended ? 'Aktifkan' : 'Suspend'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

              {!loading && clients.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-14 text-center">
                    <p className="font-semibold text-slate-600">Klien tidak ditemukan</p>
                    <p className="mt-1 text-sm text-slate-400">
                      Coba ubah kata kunci atau filter status.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Menampilkan{' '}
            {pagination.total === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1}
            {' - '}
            {Math.min(currentPage * ITEMS_PER_PAGE, pagination.total || 0)}
            {' dari '}
            {pagination.total || 0} klien
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <span className="px-2 text-xs font-semibold text-slate-600">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>

      {/* Detail Client Modal */}
      {detailClient && (
        <ModalShell
          title="Detail Akun Klien"
          subtitle={detailClient.email}
          onClose={() => setDetailClient(null)}
        >
          {detailLoading ? (
            <div className="py-10 text-center text-sm text-slate-400">
              Memuat detail lengkap klien...
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-lg font-bold text-blue-700">
                  {getInitials(detailClient.legal_full_name || detailClient.email)}
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">
                    {detailClient.legal_full_name || '-'}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <StatusBadge isSuspended={detailClient.is_suspended} />
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      Total Order: {detailClient.total_orders ?? 0}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  ['Nama Legal', detailClient.legal_full_name || '-'],
                  [
                    'Mode Anonim / Alias',
                    detailClient.is_anonymous
                      ? `Aktif (${detailClient.alias_name || '-'})`
                      : 'Tidak aktif',
                  ],
                  ['Nomor Telepon', detailClient.phone_number || '-'],
                  ['Tanggal Bergabung', formatDateTimeID(detailClient.created_at)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-1.5 text-sm font-semibold text-slate-800">{value}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Kontak Darurat
                </p>
                {detailClient.emergency_contact_name || detailClient.emergency_contact_phone ? (
                  <div className="mt-2 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-slate-400">Nama</p>
                      <p className="font-semibold text-slate-800">
                        {detailClient.emergency_contact_name || '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Relasi</p>
                      <p className="font-semibold text-slate-800">
                        {detailClient.emergency_contact_relation || '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Telepon</p>
                      <p className="font-semibold text-slate-800">
                        {detailClient.emergency_contact_phone || '-'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-400">
                    Klien belum mengisi informasi kontak darurat.
                  </p>
                )}
              </div>

              {detailClient.is_suspended && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-rose-700">
                    Informasi Penangguhan
                  </p>
                  <p className="mt-1 text-sm text-rose-800">
                    {detailClient.suspended_reason || 'Tidak ada alasan tercatat.'}
                  </p>
                  {detailClient.suspended_at && (
                    <p className="mt-1 text-xs text-rose-600">
                      Ditangguhkan pada: {formatDateTimeID(detailClient.suspended_at)}
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap justify-between gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => openSuspendModal(detailClient)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${
                    detailClient.is_suspended
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'border border-rose-200 text-rose-600 hover:bg-rose-50'
                  }`}
                >
                  {detailClient.is_suspended ? 'Aktifkan Kembali' : 'Suspend Akun'}
                </button>
                <button
                  type="button"
                  onClick={() => setDetailClient(null)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}
        </ModalShell>
      )}

      {/* Suspend Confirmation Modal */}
      {suspendTarget && (
        <ModalShell
          title={suspendTarget.is_suspended ? 'Aktifkan Akun Klien' : 'Suspend Akun Klien'}
          subtitle={suspendTarget.legal_full_name || suspendTarget.email}
          onClose={() => setSuspendTarget(null)}
        >
          <form onSubmit={handleConfirmSuspend} className="space-y-4">
            <p className="text-sm leading-6 text-slate-600">
              {suspendTarget.is_suspended
                ? 'Akun klien ini akan diaktifkan kembali dan dapat login seperti semula.'
                : 'Akun klien akan diblokir dari login di level aplikasi & Supabase Auth sampai diaktifkan kembali.'}
            </p>

            {!suspendTarget.is_suspended && (
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Alasan Suspend (opsional)
                </span>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="Contoh: Pelanggaran ketentuan layanan."
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                />
              </label>
            )}

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingSuspend}
                className={`rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${
                  suspendTarget.is_suspended
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {submittingSuspend
                  ? 'Memproses...'
                  : suspendTarget.is_suspended
                    ? 'Ya, Aktifkan'
                    : 'Ya, Suspend Akun'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
}
