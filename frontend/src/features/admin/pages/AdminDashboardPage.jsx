import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Stethoscope,
  CalendarCheck,
  Wallet,
  ArrowUpRight,
  Clock,
  Headset,
  Bank,
} from '@phosphor-icons/react';

import { adminApi } from '../../../lib/humindApi';
import { formatCurrencyIDR, formatDateID } from '../utils/adminFormat';

const METHOD_LABEL = {
  chat: 'Chat',
  call: 'Voice Call',
  video: 'Video Call',
};

const statusConfig = {
  scheduled: { label: 'Terjadwal', style: 'bg-blue-50 text-blue-700' },
  ongoing: { label: 'Sedang Berlangsung', style: 'bg-indigo-50 text-indigo-700' },
  completed: { label: 'Selesai', style: 'bg-emerald-50 text-emerald-700' },
  no_show: { label: 'Tidak Hadir', style: 'bg-orange-50 text-orange-700' },
  cancelled: { label: 'Dibatalkan', style: 'bg-rose-50 text-rose-600' },
  waiting_payment: { label: 'Menunggu Pembayaran', style: 'bg-amber-50 text-amber-700' },
};

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.allSettled([adminApi.getOverview(), adminApi.listSessions()]).then(
      ([ovRes, sesRes]) => {
        if (!active) return;
        if (ovRes.status === 'fulfilled') {
          setOverview(ovRes.value?.data || null);
        } else {
          setError(ovRes.reason?.message || 'Gagal memuat ringkasan platform.');
        }

        if (sesRes.status === 'fulfilled') {
          const rows = Array.isArray(sesRes.value?.data) ? sesRes.value.data : [];
          setSessions(
            rows.map((s) => {
              const rawMethod =
                s.counseling_orders?.counseling_packages?.counseling_method || 'chat';
              return {
                id: s.id,
                orderNumber: s.counseling_orders?.order_number || s.id.slice(0, 8),
                clientName: s.client_display_name || 'Klien',
                psychologistName:
                  s.psychologist_profiles?.full_name_with_title || 'Praktisi',
                date: s.scheduled_date,
                time: String(s.start_time || '').slice(0, 5),
                sessionNumber: s.session_number || 1,
                totalSessions: s.counseling_orders?.total_sessions || 1,
                methodLabel: METHOD_LABEL[rawMethod] || rawMethod,
                status: s.session_status === 'locked' ? 'waiting_payment' : s.session_status,
              };
            })
          );
        }
        setLoading(false);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const totalUsers = overview?.total_clients ?? 0;
  const suspendedUsers = overview?.suspended_clients ?? 0;
  const totalPsychologists = overview?.psychologists?.verified ?? 0;
  const pendingPsychologists = overview?.psychologists?.pending ?? 0;
  const totalSchedules = overview?.sessions?.total ?? sessions.length;
  const scheduledCount =
    overview?.sessions?.scheduled ??
    sessions.filter((item) => item.status === 'scheduled').length;
  const ongoingCount = sessions.filter((item) => item.status === 'ongoing').length;
  const completedCount =
    overview?.sessions?.completed ??
    sessions.filter((item) => item.status === 'completed').length;
  const noShowCount =
    overview?.sessions?.no_show ??
    sessions.filter((item) => item.status === 'no_show').length;
  const cancelledCount = sessions.filter((item) => item.status === 'cancelled').length;
  const waitingCount = sessions.filter((item) => item.status === 'waiting_payment').length;

  const totalRevenue = overview?.gross_revenue_idr ?? 0;
  const openTickets = overview?.pending_tickets ?? overview?.open_support_tickets ?? 0;
  const pendingPayoutsCount =
    overview?.pending_payouts_count ?? overview?.pending_payouts ?? 0;
  const pendingPayoutsAmount = overview?.pending_payouts_amount_idr ?? 0;

  const statistics = [
    {
      title: 'Total Klien',
      value: totalUsers,
      description: suspendedUsers > 0 ? `${suspendedUsers} ditangguhkan` : 'Akun klien terdaftar',
      icon: Users,
      link: '/admin/users',
    },
    {
      title: 'Praktisi Terverifikasi',
      value: totalPsychologists,
      description:
        pendingPsychologists > 0
          ? `${pendingPsychologists} menunggu verifikasi`
          : 'Psikolog & Konselor aktif',
      icon: Stethoscope,
      link: '/admin/psychologists',
    },
    {
      title: 'Total Sesi Konseling',
      value: totalSchedules,
      description: `${scheduledCount} terjadwal · ${ongoingCount} berlangsung`,
      icon: CalendarCheck,
      link: '/admin/schedules',
    },
    {
      title: 'Omzet Kotor (Paid)',
      value: formatCurrencyIDR(totalRevenue),
      description: 'Transaksi QRIS terkonfirmasi',
      icon: Wallet,
      link: '/admin/transactions',
    },
  ];

  const scheduleSummary = [
    { label: 'Terjadwal', value: scheduledCount, color: 'bg-blue-500' },
    { label: 'Sedang Berlangsung', value: ongoingCount, color: 'bg-indigo-500' },
    { label: 'Selesai', value: completedCount, color: 'bg-emerald-500' },
    { label: 'Tidak Hadir', value: noShowCount, color: 'bg-orange-500' },
    { label: 'Dibatalkan', value: cancelledCount, color: 'bg-rose-500' },
    { label: 'Menunggu Bayar', value: waitingCount, color: 'bg-amber-500' },
  ];

  const recentSchedules = [...sessions]
    .sort(
      (a, b) =>
        new Date(`${b.date}T${b.time}:00`) - new Date(`${a.date}T${a.time}:00`)
    )
    .slice(0, 6);

  const operationalAlerts = [
    {
      title: 'Tiket Bantuan Terbuka',
      count: openTickets,
      detail: 'Permintaan praktisi menunggu tanggapan admin.',
      link: '/admin/tickets',
      cta: 'Buka Tiket Bantuan',
      icon: Headset,
      accent:
        openTickets > 0
          ? 'border-amber-200 bg-amber-50/70'
          : 'border-humind-neutral-200 bg-white',
    },
    {
      title: 'Pencairan Dana (Payout) Pending',
      count: pendingPayoutsCount,
      detail:
        pendingPayoutsAmount > 0
          ? `Total nilai menunggu diproses: ${formatCurrencyIDR(pendingPayoutsAmount)}`
          : 'Belum ada antrean pencairan dana.',
      link: '/admin/payouts',
      cta: 'Proses Payout',
      icon: Bank,
      accent:
        pendingPayoutsCount > 0
          ? 'border-blue-200 bg-blue-50/60'
          : 'border-humind-neutral-200 bg-white',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-humind-neutral-500">Administration / Dashboard</p>
          <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
            Dashboard Admin
          </h1>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-humind-neutral-200 bg-white px-4 py-3">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              error ? 'bg-rose-500' : loading ? 'bg-amber-400' : 'bg-emerald-500'
            }`}
          />
          <span className="text-xs font-semibold text-humind-neutral-600">
            {error ? 'Koneksi API Bermasalah' : loading ? 'Memuat Data...' : 'Terhubung ke API'}
          </span>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-humind-ink">Ringkasan Platform</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statistics.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                to={item.link}
                className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-humind-primary-50 text-humind-cobalt">
                    <Icon size={22} weight="duotone" />
                  </div>
                  <ArrowUpRight size={19} className="text-humind-neutral-400" />
                </div>
                <p className="mt-5 text-sm text-humind-neutral-500">{item.title}</p>
                <h3 className="mt-1 text-2xl font-bold text-humind-ink">{item.value}</h3>
                <p className="mt-2 text-xs text-humind-neutral-400">{item.description}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Operational Action Cards: Support Tickets & Pending Payouts */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {operationalAlerts.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${card.accent}`}
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-humind-cobalt shadow-sm">
                  <Icon size={24} weight="duotone" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-humind-neutral-500">
                    {card.title}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-humind-ink">{card.count}</p>
                  <p className="mt-1 text-xs text-humind-neutral-600">{card.detail}</p>
                </div>
              </div>
              <Link
                to={card.link}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-humind-cobalt px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90"
              >
                {card.cta}
                <ArrowUpRight size={15} />
              </Link>
            </div>
          );
        })}
      </section>

      {/* Schedule Overview */}
      <section className="rounded-2xl border border-humind-neutral-200 bg-white p-5 sm:p-6">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-humind-ink">Distribusi Status Sesi</h2>
          <p className="mt-1 text-sm text-humind-neutral-500">
            Ringkasan real-time seluruh sesi konseling pada database.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
          {scheduleSummary.map((item) => (
            <div key={item.label}>
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                <span className="text-xs text-humind-neutral-500">{item.label}</span>
              </div>
              <p className="mt-2.5 text-3xl font-bold text-humind-ink">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-slate-100">
          {scheduleSummary.map((item) => {
            const percentage = totalSchedules ? (item.value / totalSchedules) * 100 : 0;
            return (
              <div
                key={item.label}
                className={`${item.color} transition-all`}
                style={{ width: `${percentage}%` }}
                title={`${item.label}: ${item.value}`}
              />
            );
          })}
        </div>
      </section>

      {/* Recent Schedules & Quick Links */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Recent Schedules */}
        <div className="overflow-hidden rounded-2xl border border-humind-neutral-200 bg-white xl:col-span-2">
          <div className="flex items-center justify-between border-b border-humind-neutral-100 p-5 sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-humind-ink">Sesi Konseling Terbaru</h2>
              <p className="mt-1 text-sm text-humind-neutral-500">
                Daftar sesi terbaru langsung dari database Humind.
              </p>
            </div>
            <Clock size={22} className="text-humind-cobalt" />
          </div>

          <div className="divide-y divide-humind-neutral-100">
            {recentSchedules.map((schedule) => {
              const status = statusConfig[schedule.status] || {
                label: schedule.status,
                style: 'bg-slate-100 text-slate-600',
              };
              return (
                <div
                  key={schedule.id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-humind-cobalt">
                      {schedule.orderNumber}
                    </p>
                    <p className="mt-1 text-sm font-bold text-humind-ink">
                      {schedule.clientName}
                    </p>
                    <p className="mt-0.5 text-xs text-humind-neutral-500">
                      {schedule.psychologistName}
                    </p>
                    <p className="mt-1.5 text-xs text-humind-neutral-500">
                      {formatDateID(schedule.date)} · {schedule.time} WIB
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${status.style}`}
                    >
                      {status.label}
                    </span>
                    <span className="text-xs font-semibold text-humind-neutral-600">
                      Sesi {schedule.sessionNumber}/{schedule.totalSessions} · {schedule.methodLabel}
                    </span>
                  </div>
                </div>
              );
            })}

            {!loading && recentSchedules.length === 0 && (
              <div className="p-10 text-center text-sm text-humind-neutral-400">
                Belum ada sesi konseling tercatat.
              </div>
            )}
          </div>

          <div className="border-t border-humind-neutral-100 p-5">
            <Link
              to="/admin/schedules"
              className="text-sm font-semibold text-humind-cobalt hover:underline"
            >
              Lihat seluruh jadwal →
            </Link>
          </div>
        </div>

        {/* Quick Navigation */}
        <div className="rounded-2xl border border-humind-neutral-200 bg-white p-6">
          <h2 className="text-lg font-bold text-humind-ink">Akses Operasional</h2>
          <p className="mt-1 text-sm text-humind-neutral-500">
            Navigasi cepat ke modul utama admin.
          </p>

          <div className="mt-5 space-y-2.5">
            {[
              { label: 'Tambah / Kelola Praktisi', to: '/admin/psychologists' },
              { label: 'Daftar & Detail Klien', to: '/admin/users' },
              { label: 'Proses Pencairan Dana', to: '/admin/payouts' },
              { label: 'Tanggapi Tiket Bantuan', to: '/admin/tickets' },
              { label: 'Katalog Spesialisasi & Tarif', to: '/admin/catalog' },
              { label: 'Audit Log Keamanan', to: '/admin/audit-logs' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center justify-between rounded-xl border border-humind-neutral-200 px-4 py-3 text-sm font-semibold text-humind-ink transition hover:border-humind-cobalt hover:bg-humind-primary-50/40"
              >
                <span>{item.label}</span>
                <ArrowUpRight size={16} className="text-humind-neutral-400" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
