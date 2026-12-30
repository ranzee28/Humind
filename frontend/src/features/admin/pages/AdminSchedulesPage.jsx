
import React, { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../../lib/humindApi';

const ITEMS_PER_PAGE = 5;

const statusLabels = {
  scheduled: 'Terjadwal',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
  waiting_payment: 'Menunggu Pembayaran',
};

const paymentLabels = {
  paid: 'Lunas',
  pending: 'Belum Dibayar',
  refunded: 'Dikembalikan',
};

function StatusBadge({ status }) {
  const styles = {
    scheduled: 'bg-blue-50 text-blue-700',
    completed: 'bg-emerald-50 text-emerald-700',
    cancelled: 'bg-rose-50 text-rose-600',
    waiting_payment: 'bg-amber-50 text-amber-700',
  };

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || 'bg-slate-100 text-slate-600'}`}>
      {statusLabels[status] || status}
    </span>
  );
}

function PaymentBadge({ status }) {
  const styles = {
    paid: 'bg-emerald-50 text-emerald-700',
    pending: 'bg-amber-50 text-amber-700',
    refunded: 'bg-slate-100 text-slate-600',
  };

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || 'bg-slate-100 text-slate-600'}`}>
      {paymentLabels[status] || status}
    </span>
  );
}

function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

function ScheduleModal({ schedule, onClose, onUpdateStatus }) {
  if (!schedule) return null;

  const detailItems = [
    ['ID Jadwal', schedule.id],
    ['Nama Klien', schedule.clientName],
    ['Email Klien', schedule.clientEmail],
    ['Psikolog', schedule.psychologistName],
    ['Spesialisasi', schedule.psychologistSpecialty],
    ['Tanggal', formatDate(schedule.date)],
    ['Waktu', `${schedule.time} WIB`],
    ['Durasi', `${schedule.duration} menit`],
    ['Metode', schedule.method],
    ['Topik Konseling', schedule.topic],
    ['Biaya', formatCurrency(schedule.price)],
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Detail Jadwal Konseling
            </h2>
            <p className="mt-1 text-xs text-slate-500">{schedule.id}</p>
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
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {detailItems.map(([label, value]) => (
              <div key={label} className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-2 break-words text-sm font-semibold text-slate-800">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Catatan</p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              {schedule.notes || 'Tidak ada catatan.'}
            </p>
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-5">
            {schedule.status === 'scheduled' && (
              <>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(schedule.id, 'cancelled')}
                  className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Batalkan Jadwal
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(schedule.id, 'completed')}
                  className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Tandai Selesai
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600"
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
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSchedule, setSelectedSchedule] = useState(null);

  useEffect(() => {
    let active = true;
    adminApi
      .listSessions()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        const methodLabelMap = { chat: 'Chat', call: 'Voice Call', video: 'Video Call' };
        setSchedules(
          rows.map((s) => {
            const rawMethod = s.counseling_orders?.counseling_packages?.counseling_method || 'chat';
            return {
              id: s.counseling_orders?.order_number || s.id.slice(0, 8),
              clientName: s.client_display_name || 'Klien',
              clientEmail: s.identity_mode === 'anonymous' ? 'Mode Anonim' : '-',
              psychologistName: s.psychologist_profiles?.full_name_with_title || 'Praktisi',
              psychologistSpecialty:
                s.psychologist_profiles?.provider_type === 'counselor'
                  ? 'Konselor Sebaya'
                  : 'Psikolog',
              date: s.scheduled_date,
              time: String(s.start_time || '').slice(0, 5),
              duration: 50,
              method: methodLabelMap[rawMethod] || rawMethod,
              topic: `Sesi ${s.session_number || 1} dari ${s.counseling_orders?.total_sessions || 1}`,
              price: 0,
              status: s.session_status === 'locked' ? 'waiting_payment' : s.session_status,
              paymentStatus: s.session_status === 'locked' ? 'pending' : 'paid',
              notes: s.no_show_note || '',
            };
          })
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filteredSchedules = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return schedules.filter((schedule) => {
      const matchesSearch =
        schedule.id.toLowerCase().includes(keyword) ||
        schedule.clientName.toLowerCase().includes(keyword) ||
        schedule.clientEmail.toLowerCase().includes(keyword) ||
        schedule.psychologistName.toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === 'all' || schedule.status === statusFilter;

      const matchesMethod =
        methodFilter === 'all' || schedule.method === methodFilter;

      return matchesSearch && matchesStatus && matchesMethod;
    });
  }, [schedules, search, statusFilter, methodFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredSchedules.length / ITEMS_PER_PAGE)
  );

  const paginatedSchedules = filteredSchedules.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const stats = [
    {
      label: 'Total Jadwal',
      value: schedules.length,

    },
    {
      label: 'Terjadwal',
      value: schedules.filter((item) => item.status === 'scheduled').length,

    },
    {
      label: 'Selesai',
      value: schedules.filter((item) => item.status === 'completed').length,

    },
    {
      label: 'Dibatalkan',
      value: schedules.filter((item) => item.status === 'cancelled').length,

    },
  ];

  const updateStatus = (id, newStatus) => {
    const action = newStatus === 'completed' ? 'menyelesaikan' : 'membatalkan';

    if (!window.confirm(`Yakin ingin ${action} jadwal ${id}?`)) return;

    setSchedules((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, status: newStatus } : item
      )
    );

    setSelectedSchedule((previous) =>
      previous?.id === id ? { ...previous, status: newStatus } : previous
    );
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
          Manajemen Jadwal Konseling
        </h1>
      </div>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-humind-neutral-500">{item.label}</p>
            <p className="mt-2 text-3xl font-bold text-humind-ink">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-humind-neutral-400">
              {item.description}
            </p>
          </div>
        ))}
      </section>

      {/* Schedule table */}
      <section className="overflow-hidden rounded-2xl border border-humind-neutral-200 bg-white shadow-sm">
        <div className="border-b border-humind-neutral-100 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-humind-ink">
            Daftar Jadwal Konseling
          </h2>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari ID, klien, atau psikolog..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="all">Semua Status Jadwal</option>
              <option value="scheduled">Terjadwal</option>
              <option value="completed">Selesai</option>
              <option value="cancelled">Dibatalkan</option>
              <option value="waiting_payment">Menunggu Pembayaran</option>
            </select>

            <select
              value={methodFilter}
              onChange={(event) => {
                setMethodFilter(event.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="all">Semua Metode</option>
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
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
          <table className="w-full min-w-[1050px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th className="px-6 py-4 font-semibold">ID / Klien</th>
                <th className="px-6 py-4 font-semibold">Psikolog</th>
                <th className="px-6 py-4 font-semibold">Tanggal & Waktu</th>
                <th className="px-6 py-4 font-semibold">Metode</th>
                <th className="px-6 py-4 font-semibold">Pembayaran</th>
                <th className="px-6 py-4 font-semibold">Status Jadwal</th>
                <th className="px-6 py-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {paginatedSchedules.map((schedule) => (
                <tr key={schedule.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-4">
                    <p className="text-xs font-semibold text-humind-cobalt">
                      {schedule.id}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {schedule.clientName}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {schedule.clientEmail}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <p className="text-sm font-semibold text-slate-800">
                      {schedule.psychologistName}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {schedule.psychologistSpecialty}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <p className="text-sm font-semibold text-slate-700">
                      {formatDate(schedule.date)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {schedule.time} WIB · {schedule.duration} menit
                    </p>
                  </td>

                  <td className="px-6 py-4 text-sm text-slate-600">
                    {schedule.method}
                  </td>

                  <td className="px-6 py-4">
                    <PaymentBadge status={schedule.paymentStatus} />
                    <p className="mt-1 text-xs text-slate-500">
                      {formatCurrency(schedule.price)}
                    </p>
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

              {paginatedSchedules.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-6 py-14 text-center">
                    <p className="font-semibold text-slate-600">
                      Jadwal tidak ditemukan
                    </p>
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
            {filteredSchedules.length === 0
              ? 0
              : (currentPage - 1) * ITEMS_PER_PAGE + 1}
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

      {/* Detail modal */}
      {selectedSchedule && (
        <ScheduleModal
          schedule={selectedSchedule}
          onClose={() => setSelectedSchedule(null)}
          onUpdateStatus={updateStatus}
        />
      )}
    </div>
  );
}
