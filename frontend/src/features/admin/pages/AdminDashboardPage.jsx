
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Stethoscope,
  CalendarCheck,
  Wallet,
  ArrowUpRight,
  Clock,
} from '@phosphor-icons/react';

import { adminApi } from '../../../lib/humindApi';

const formatCurrency = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);

const formatDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const statusConfig = {
  scheduled: {
    label: 'Terjadwal',
    style: 'bg-blue-50 text-blue-700',
  },
  completed: {
    label: 'Selesai',
    style: 'bg-emerald-50 text-emerald-700',
  },
  cancelled: {
    label: 'Dibatalkan',
    style: 'bg-rose-50 text-rose-600',
  },
  waiting_payment: {
    label: 'Menunggu Pembayaran',
    style: 'bg-amber-50 text-amber-700',
  },
};

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([adminApi.getOverview(), adminApi.listSessions()]).then(
      ([ovRes, sesRes]) => {
        if (!active) return;
        if (ovRes.status === 'fulfilled') setOverview(ovRes.value?.data || null);
        if (sesRes.status === 'fulfilled') {
          const mapped = (sesRes.value?.data || []).map((s) => ({
            id: s.counseling_orders?.order_number || s.id.slice(0, 8),
            clientName: s.client_display_name || 'Klien',
            psychologistName: s.psychologist_profiles?.full_name_with_title || 'Praktisi',
            date: s.scheduled_date,
            time: String(s.start_time || '').slice(0, 5),
            method: s.counseling_orders?.counseling_packages?.counseling_method || 'chat',
            status: s.session_status === 'locked' ? 'waiting_payment' : s.session_status,
            paymentStatus: s.session_status === 'locked' ? 'pending' : 'paid',
            price: 0,
          }));
          setSessions(mapped);
        }
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const totalUsers = overview?.total_clients ?? 0;
  const totalPsychologists = overview?.psychologists?.verified ?? 0;
  const totalSchedules = overview?.sessions?.total ?? sessions.length;
  const completedSchedules = overview?.sessions?.completed ?? 0;
  const scheduledSchedules = overview?.sessions?.scheduled ?? 0;
  const cancelledSchedules = sessions.filter((item) => item.status === 'cancelled').length;
  const waitingSchedules = sessions.filter((item) => item.status === 'waiting_payment').length;
  const totalRevenue = overview?.gross_revenue_idr ?? 0;

  const statistics = [
    {
      title: 'Total Pengguna',
      value: totalUsers,
      icon: Users,
      link: '/admin/users',
    },
    {
      title: 'Psikolog Aktif',
      value: totalPsychologists,
      icon: Stethoscope,
      link: '/admin/psychologists',
    },
    {
      title: 'Jadwal Konseling',
      value: totalSchedules,
      icon: CalendarCheck,
      link: '/admin/schedules',
    },
    {
      title: 'Total Transaksi',
      value: formatCurrency(totalRevenue),
      icon: Wallet,
      link: '/admin/transactions',
    },
  ];

  const scheduleSummary = [
    {
      label: 'Terjadwal',
      value: scheduledSchedules,
      color: 'bg-blue-500',
    },
    {
      label: 'Selesai',
      value: completedSchedules,
      color: 'bg-emerald-500',
    },
    {
      label: 'Dibatalkan',
      value: cancelledSchedules,
      color: 'bg-rose-500',
    },
    {
      label: 'Menunggu Pembayaran',
      value: waitingSchedules,
      color: 'bg-amber-500',
    },
  ];

  const recentSchedules = [...sessions]
    .sort((a, b) => {
      return new Date(`${b.date}T${b.time}:00`) -
        new Date(`${a.date}T${a.time}:00`);
    })
    .slice(0, 5);

  const quickMenus = [
    {
      title: 'Manajemen Pengguna',
      description: 'Kelola akun pengguna Humind.',
      link: '/admin/users',
      icon: Users,
    },
    {
      title: 'Manajemen Psikolog',
      description: 'Kelola data psikolog mitra.',
      link: '/admin/psychologists',
      icon: Stethoscope,
    },
    {
      title: 'Manajemen Jadwal',
      description: 'Pantau jadwal konseling.',
      link: '/admin/schedules',
      icon: CalendarCheck,
    },
    {
      title: 'Manajemen Transaksi',
      description: 'Pantau pembayaran pengguna.',
      link: '/admin/transactions',
      icon: Wallet,
    },
  ];

  return (
    <div className="space-y-8">

      {/* Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-humind-neutral-500">
            Administration / Dashboard
          </p>

          <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
            Dashboard Admin
          </h1>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-humind-neutral-200 bg-white px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          <span className="text-xs font-semibold text-humind-neutral-600">
            Sistem Administrasi Aktif
          </span>
        </div>
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-humind-ink">
            Ringkasan Platform
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statistics.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                to={item.link}
                className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-humind-primary-50 text-humind-cobalt">
                    <Icon size={22} weight="duotone" />
                  </div>

                  <ArrowUpRight
                    size={19}
                    className="text-humind-neutral-400"
                  />
                </div>

                <p className="mt-5 text-sm text-humind-neutral-500">
                  {item.title}
                </p>

                <h3 className="mt-1 text-2xl font-bold text-humind-ink">
                  {item.value}
                </h3>

                <p className="mt-2 text-xs text-humind-neutral-400">
                  {item.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Schedule Overview */}
      <section className="rounded-2xl border border-humind-neutral-200 bg-white p-5 sm:p-6">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-humind-ink">
            Ringkasan Jadwal Konseling
          </h2>
          <p className="mt-1 text-sm text-humind-neutral-500">
            Distribusi status seluruh jadwal konseling.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          {scheduleSummary.map((item) => (
            <div key={item.label}>
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                <span className="text-xs text-humind-neutral-500">
                  {item.label}
                </span>
              </div>

              <p className="mt-3 text-3xl font-bold text-humind-ink">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-slate-100">
          {scheduleSummary.map((item) => {
            const percentage = totalSchedules
              ? (item.value / totalSchedules) * 100
              : 0;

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

      {/* Recent Schedules and Admin Information */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">

        {/* Recent Schedules */}
        <div className="overflow-hidden rounded-2xl border border-humind-neutral-200 bg-white xl:col-span-2">
          <div className="flex items-center justify-between border-b border-humind-neutral-100 p-5 sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-humind-ink">
                Jadwal Konseling Terbaru
              </h2>
              <p className="mt-1 text-sm text-humind-neutral-500">
                Informasi jadwal dari data simulasi.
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
                      {schedule.id}
                    </p>

                    <p className="mt-1 text-sm font-bold text-humind-ink">
                      {schedule.clientName}
                    </p>

                    <p className="mt-1 text-xs text-humind-neutral-500">
                      {schedule.psychologistName}
                    </p>

                    <p className="mt-2 text-xs text-humind-neutral-500">
                      {formatDate(schedule.date)} · {schedule.time} WIB
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.style}`}>
                      {status.label}
                    </span>

                    <span className="text-xs font-semibold text-humind-neutral-600">
                      {formatCurrency(schedule.price)}
                    </span>
                  </div>
                </div>
              );
            })}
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

        {/* Admin Information */}
        <div className="rounded-2xl border border-humind-neutral-200 bg-white p-6">
          <h2 className="text-lg font-bold text-humind-ink">
            Informasi Admin
          </h2>

          <p className="mt-1 text-sm text-humind-neutral-500">
            Informasi pengelolaan platform.
          </p>

          <div className="mt-7 space-y-5">
            <div>
              <p className="text-xs text-humind-neutral-400">
                Nama Platform
              </p>
              <p className="mt-1 text-sm font-semibold text-humind-ink">
                Humind
              </p>
            </div>

            <div>
              <p className="text-xs text-humind-neutral-400">
                Hak Akses
              </p>
              <p className="mt-1 text-sm font-semibold text-humind-ink">
                Administrator
              </p>
            </div>

            <div>
              <p className="text-xs text-humind-neutral-400">
                Total Jadwal
              </p>
              <p className="mt-1 text-sm font-semibold text-humind-ink">
                {totalSchedules} jadwal
              </p>
            </div>

            <div>
              <p className="text-xs text-humind-neutral-400">
                Status Panel
              </p>
              <span className="mt-2 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Aktif
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Access */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-humind-ink">
            Akses Cepat
          </h2>
          <p className="mt-1 text-sm text-humind-neutral-500">
            Akses langsung ke fitur administrasi Humind.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {quickMenus.map((menu) => {
            const Icon = menu.icon;

            return (
              <Link
                key={menu.title}
                to={menu.link}
                className="group flex items-center gap-4 rounded-2xl border border-humind-neutral-200 bg-white p-5 transition hover:border-humind-cobalt hover:shadow-sm"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-humind-primary-50 text-humind-cobalt">
                  <Icon size={23} weight="duotone" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-humind-ink">
                    {menu.title}
                  </h3>
                  <p className="mt-1 text-xs text-humind-neutral-500">
                    {menu.description}
                  </p>
                </div>

                <ArrowUpRight
                  size={18}
                  className="shrink-0 text-humind-neutral-400 transition group-hover:text-humind-cobalt"
                />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
