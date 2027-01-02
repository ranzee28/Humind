import React, { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../../lib/humindApi';
import { formatDateTimeID } from '../utils/adminFormat';

const ITEMS_PER_PAGE = 20;

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: ITEMS_PER_PAGE, total: 0 });
  const [actionFilter, setActionFilter] = useState('');
  const [appliedAction, setAppliedAction] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = { page: currentPage, limit: ITEMS_PER_PAGE };
      if (appliedAction.trim()) query.action = appliedAction.trim();
      const res = await adminApi.listAuditLogs(query);
      const payload = res?.data || {};
      setLogs(Array.isArray(payload.items) ? payload.items : []);
      setPagination(payload.pagination || { page: currentPage, limit: ITEMS_PER_PAGE, total: 0 });
    } catch (err) {
      setError(err?.message || 'Gagal memuat audit log keamanan.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, appliedAction]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const totalPages = Math.max(1, Math.ceil((pagination.total || 0) / ITEMS_PER_PAGE));

  const handleApplyFilter = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    setAppliedAction(actionFilter);
  };

  const handleReset = () => {
    setActionFilter('');
    setAppliedAction('');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-7">
      <div>
        <p className="text-sm text-humind-neutral-500">Administration / Audit Log</p>
        <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
          Audit Log Keamanan
        </h1>
        <p className="mt-1 text-sm text-humind-neutral-500">
          Catatan kronologis seluruh aksi penting administrator untuk keperluan audit dan keamanan platform.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-humind-neutral-200 bg-white shadow-sm">
        <div className="border-b border-humind-neutral-100 p-5 sm:p-6">
          <form onSubmit={handleApplyFilter} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              placeholder="Filter kode aksi eksak (mis. psychologist.create, client.suspend)"
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-xl bg-humind-cobalt px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
              >
                Filter
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Reset
              </button>
            </div>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th className="px-6 py-4 font-semibold">Waktu</th>
                <th className="px-6 py-4 font-semibold">Admin Aktor</th>
                <th className="px-6 py-4 font-semibold">Aksi</th>
                <th className="px-6 py-4 font-semibold">Target</th>
                <th className="px-6 py-4 font-semibold">Alamat IP</th>
                <th className="px-6 py-4 text-right font-semibold">Metadata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-sm text-slate-400">
                    Memuat audit log...
                  </td>
                </tr>
              )}

              {!loading &&
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 text-xs text-slate-600">
                      {formatDateTimeID(log.created_at)}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-slate-800">
                        {log.profiles?.legal_full_name || 'Administrator'}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {log.profiles?.email || log.actor_id || '-'}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-slate-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      <p className="font-semibold text-slate-700">{log.target_type || '-'}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                        {log.target_id || '-'}
                      </p>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-500">
                      {log.ip_address || '-'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(log)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Lihat JSON
                      </button>
                    </td>
                  </tr>
                ))}

              {!loading && logs.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-14 text-center text-sm text-slate-400">
                    Belum ada catatan audit log yang sesuai.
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
            {pagination.total || 0} log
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

      {selectedLog && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Detail Metadata Audit</h2>
                <p className="mt-0.5 font-mono text-xs text-slate-500">{selectedLog.action}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-slate-100"
              >
                ×
              </button>
            </div>
            <div className="space-y-4 p-6">
              <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs leading-5 text-emerald-200">
                {JSON.stringify(selectedLog.metadata || {}, null, 2)}
              </pre>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
