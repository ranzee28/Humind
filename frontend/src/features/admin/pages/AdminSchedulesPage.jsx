import React, { useEffect, useMemo, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react';
import { adminApi } from '../../../lib/humindApi';
import { exportRowsToCSV, formatDateID } from '../utils/adminFormat';

const ITEMS_PER_PAGE = 8;

const statusConfig = {
  scheduled: { label: 'Terjadwal', style: 'bg-blue-50 text-blue-700' },
  ongoing: { label: 'Sedang Berlangsung', style: 'bg-indigo-50 text-indigo-700' },
  completed: { label: 'Selesai', style: 'bg-emerald-50 text-emerald-700' },
  no_show: { label: 'Tidak Hadir', style: 'bg-orange-50 text-orange-700' },
  cancelled: { label: 'Dibatalkan', style: 'bg-rose-50 text-rose-600' },
  waiting_payment: { label: 'Menunggu Pembayaran', style: 'bg-amber-50 text-amber-700' },
};

const paymentConfig = {
  paid: { label: 'Lunas', style: 'bg-emerald-50 text-emerald-700' },
  pending: { label: 'Menunggu Bayar', style: 'bg-amber-50 text-amber-700' },
};

const methodLabelMap = {
  chat: 'Chat',
  call: 'Voice Call',
  video: 'Video Call',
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

function PaymentBadge({ status }) {
  const cfg = paymentConfig[status] || {
    label: status || '-',
    style: 'bg-slate-100 text-slate-600',
  };
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${cfg.style}`}>
      {cfg.label}
    </span>
  );
}

function ScheduleModal({ schedule, onClose }) {
  if (!schedule) return null;

  const detailItems = [
    ['Nomor Order', schedule.orderNumber],
    ['Nama Tampil Klien', schedule.clientName],
    ['Mode Identitas', schedule.identityModeLabel],
    ['Praktisi', schedule.psychologistName],
    ['Tier Praktisi', schedule.psychologistTier],
    ['Tanggal', formatDateID(schedule.date, { day: 'numeric', month: 'long', year: 'numeric' })],
    ['Waktu', `${schedule.time} - ${schedule.endTime} WIB`],
    ['Durasi', '50 menit'],
    ['Metode', schedule.methodLabel],
    ['Nomor Sesi', `Sesi ${schedule.sessionNumber} dari ${schedule.totalSessions}`],
  ];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Detail Jadwal Konseling</h2>
            <p className="mt-1 text-xs text-slate-500">{schedule.orderNumber}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={schedule.status} />
            <PaymentBadge status={schedule.paymentStatus} />
            {schedule.isCrisisAlert && (
              <span className="inline-flex rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white">
                Peringatan Krisis
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {detailItems.map(([label, value]) => (
              <div key={label} className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1.5 break-words text-sm font-semibold text-slate-800">{value}</p>
              </div>
            ))}
          </div>

          {schedule.notes && (
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Catatan No-Show</p>
              <p className="mt-1.5 text-sm leading-6 text-slate-700">{schedule.notes}</p>
            </div>
          )}

          <p className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs text-blue-700">
            Status sesi konseling dikendalikan secara langsung oleh praktisi di Portal Praktisi.
          </p>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminSchedulesPage() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSchedule, setSelectedSchedule] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    adminApi
      .listSessions()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setSchedules(
          rows.map((s) => {
            const rawMethod =
              s.counseling_orders?.counseling_packages?.counseling_method || 'chat';
            return {
              id: s.id,
              orderNumber: s.counseling_orders?.order_number || s.id.slice(0, 8),
              clientName: s.client_display_name || 'Klien',
              identityModeLabel:
                s.identity_mode === 'anonymous' ? 'Mode Anonim' : 'Nama Legal',
              psychologistName:
                s.psychologist_profiles?.full_name_with_title || 'Praktisi',
              psychologistTier:
                s.psychologist_profiles?.provider_type === 'counselor'
                  ? 'Konselor Sebaya'
                  : 'Psikolog',
              date: s.scheduled_date,
              time: String(s.start_time || '').slice(0, 5),
              endTime: String(s.end_time || '').slice(0, 5),
              method: rawMethod,
              methodLabel: methodLabelMap[rawMethod] || rawMethod,
              sessionNumber: s.session_number || 1,
              totalSessions: s.counseling_orders?.total_sessions || 1,
              status: s.session_status === 'locked' ? 'waiting_payment' : s.session_status,
              paymentStatus: s.session_status === 'locked' ? 'pending' : 'paid',
              isCrisisAlert: Boolean(s.is_crisis_alert),
              notes: s.no_show_note || '',
            };
          })
        );
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Gagal memuat daftar jadwal.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredSchedules = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return schedules.filter((schedule) => {
      const matchesSearch =
        !keyword ||
        schedule.orderNumber.toLowerCase().includes(keyword) ||
        schedule.clientName.toLowerCase().includes(keyword) ||
        schedule.psychologistName.toLowerCase().includes(keyword);
      const matchesStatus = statusFilter === 'all' || schedule.status === statusFilter;
      const matchesMethod = methodFilter === 'all' || schedule.method === methodFilter;
      return matchesSearch && matchesStatus && matchesMethod;
    });
  }, [schedules, search, statusFilter, methodFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSchedules.length / ITEMS_PER_PAGE));
  const paginatedSchedules = filteredSchedules.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const stats = [
    { label: 'Total Sesi', value: schedules.length },
    {
      label: 'Terjadwal',
      value: schedules.filter((item) => item.status === 'scheduled').length,
    },
    {
      label: 'Berlangsung / Selesai',
      value: schedules.filter(
        (item) => item.status === 'ongoing' || item.status === 'completed'
      ).length,
    },
    {
      label: 'No-Show / Batal',
      value: schedules.filter(
        (item) => item.status === 'no_show' || item.status === 'cancelled'
      ).length,
    },
  ];

  const handleExportCSV = () => {
    const headers = [
      'Nomor Order',
      'Klien',
      'Mode Identitas',
      'Praktisi',
      'Tier',
      'Tanggal',
      'Jam Mulai',
      'Metode',
      'Sesi Ke',
      'Status Sesi',
      'Status Bayar',
    ];
    const rows = filteredSchedules.map((s) => [
      s.orderNumber,
      s.clientName,
      s.identityModeLabel,
      s.psychologistName,
      s.psychologistTier,
      s.date,
      s.time,
      s.methodLabel,
      `${s.sessionNumber}/${s.totalSessions}`,
      statusConfig[s.status]?.label || s.status,
      paymentConfig[s.paymentStatus]?.label || s.paymentStatus,
    ]);
    exportRowsToCSV('jadwal-konseling-humind.csv', headers, rows);
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setMethodFilter('all');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-7">
      {/* Heading */}
      <div>
        <p className="text-sm text-humind-neutral-500">
          Administration / Jadwal Konseling
        </p>
        <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
          Monitoring Jadwal Konseling
        </h1>
        <p className="mt-1 text-sm text-humind-neutral-500">
          Status sesi diperbarui otomatis dan dikendalikan oleh praktisi di ruang sesi.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-humind-neutral-500">{item.label}</p>
            <p className="mt-2 text-3xl font-bold text-humind-ink">{item.value}</p>
          </div>
        ))}
      </section>

      {/* Schedule table */}
      <section className="overflow-hidden rounded-2xl border border-humind-neutral-200 bg-white shadow-sm">
        <div className="border-b border-humind-neutral-100 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-humind-ink">Daftar Jadwal Sesi</h2>
              <p className="mt-1 text-sm text-humind-neutral-500">
                Pantau seluruh sesi terjadwal, berlangsung, selesai, maupun tidak hadir.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-humind-cobalt px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            >
              <DownloadSimple size={18} />
              Ekspor CSV
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nomor order, klien, atau praktisi..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-humind-cobalt focus:ring-2 focus:ring-blue-100"
            />

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-humind-cobalt"
            >
              <option value="all">Semua Status Sesi</option>
              <option value="scheduled">Terjadwal</option>
              <option value="ongoing">Sedang Berlangsung</option>
              <option value="completed">Selesai</option>
              <option value="no_show">Tidak Hadir</option>
              <option value="cancelled">Dibatalkan</option>
              <option value="waiting_payment">Menunggu Pembayaran</option>
            </select>

            <select
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-humind-cobalt"
            >
              <option value="all">Semua Metode</option>
              <option value="chat">Chat</option>
              <option value="call">Voice Call</option>
              <option value="video">Video Call</option>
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
          <table className="w-full min-w-[1000px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th className="px-6 py-4 font-semibold">Order / Klien</th>
                <th className="px-6 py-4 font-semibold">Praktisi</th>
                <th className="px-6 py-4 font-semibold">Tanggal & Waktu</th>
                <th className="px-6 py-4 font-semibold">Sesi / Metode</th>
                <th className="px-6 py-4 font-semibold">Pembayaran</th>
                <th className="px-6 py-4 font-semibold">Status Sesi</th>
                <th className="px-6 py-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-sm text-slate-400">
                    Memuat jadwal konseling...
                  </td>
                </tr>
              )}

              {!loading &&
                paginatedSchedules.map((schedule) => (
                  <tr key={schedule.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="text-xs font-semibold text-humind-cobalt">
                        {schedule.orderNumber}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {schedule.clientName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {schedule.identityModeLabel}
                      </p>
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-slate-800">
                        {schedule.psychologistName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {schedule.psychologistTier}
                      </p>
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-slate-700">
                        {formatDateID(schedule.date)}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {schedule.time} WIB · 50 menit
                      </p>
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-slate-700">
                        {schedule.methodLabel}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Sesi {schedule.sessionNumber}/{schedule.totalSessions}
                      </p>
                    </td>

                    <td className="px-6 py-4">
                      <PaymentBadge status={schedule.paymentStatus} />
                    </td>

                    <td className="px-6 py-4">
                      <StatusBadge status={schedule.status} />
                    </td>

                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedSchedule(schedule)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}

              {!loading && paginatedSchedules.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-6 py-14 text-center">
                    <p className="font-semibold text-slate-600">Jadwal tidak ditemukan</p>
                    <p className="mt-1 text-sm text-slate-400">
                      Coba ubah kata kunci atau filter pencarian.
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
            {filteredSchedules.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1}
            {' - '}
            {Math.min(currentPage * ITEMS_PER_PAGE, filteredSchedules.length)}
            {' dari '}
            {filteredSchedules.length} jadwal
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((page) => page - 1)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <span className="px-2 text-xs font-semibold text-slate-600">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((page) => page + 1)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>

      {selectedSchedule && (
        <ScheduleModal
          schedule={selectedSchedule}
          onClose={() => setSelectedSchedule(null)}
        />
      )}
    </div>
  );
}
