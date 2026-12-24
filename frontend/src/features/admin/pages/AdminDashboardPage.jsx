
import React from 'react';
import {
  Users,
  Stethoscope,
  CalendarCheck,
  Wallet,
  ArrowUpRight,
  Clock,
  Pulse,
} from '@phosphor-icons/react';

const statistics = [
  {
    title: 'Total Pengguna',
    value: '0',
    description: 'Pengguna terdaftar',
    icon: Users,
  },
  {
    title: 'Psikolog Aktif',
    value: '0',
    description: 'Psikolog terdaftar',
    icon: Stethoscope,
  },
  {
    title: 'Jadwal Konseling',
    value: '0',
    description: 'Total jadwal tercatat',
    icon: CalendarCheck,
  },
  {
    title: 'Total Transaksi',
    value: 'Rp0',
    description: 'Total transaksi tercatat',
    icon: Wallet,
  },
];

export default function AdminDashboardPage() {
  return (
    <div className="space-y-8">

      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm text-humind-neutral-500">
            Administration / Dashboard
          </p>

          <h1 className="mt-1 text-2xl sm:text-3xl font-bold font-display text-humind-ink">
            Dashboard Admin
          </h1>

          <p className="mt-2 text-sm text-humind-neutral-500">
            Selamat datang di pusat administrasi Humind.
          </p>
        </div>

        <div className="flex items-center gap-2 px-4 py-2.5 bg-white border border-humind-neutral-200 rounded-xl">
          <Pulse size={18} className="text-humind-cobalt" />
          <span className="text-xs font-semibold text-humind-neutral-600">
            Overview Platform
          </span>
        </div>
      </div>

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="font-bold text-lg text-humind-ink">
            Ringkasan Platform
          </h2>
          <p className="text-sm text-humind-neutral-500 mt-1">
            Informasi umum aktivitas platform Humind.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {statistics.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="bg-white p-5 rounded-2xl border border-humind-neutral-200 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
                    <Icon size={22} weight="duotone" />
                  </div>

                  <ArrowUpRight
                    size={18}
                    className="text-humind-neutral-400"
                  />
                </div>

                <p className="mt-5 text-sm text-humind-neutral-500">
                  {item.title}
                </p>

                <h3 className="mt-1 text-3xl font-bold text-humind-ink">
                  {item.value}
                </h3>

                <p className="mt-2 text-xs text-humind-neutral-400">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Activity and Quick Information */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        <div className="xl:col-span-2 bg-white rounded-2xl border border-humind-neutral-200 p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-humind-ink">
                Aktivitas Terbaru
              </h2>
              <p className="text-sm text-humind-neutral-500 mt-1">
                Ringkasan aktivitas platform.
              </p>
            </div>

            <Clock size={22} className="text-humind-cobalt" />
          </div>

          <div className="mt-8 py-10 text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-humind-surface flex items-center justify-center">
              <Pulse size={23} className="text-humind-neutral-400" />
            </div>

            <p className="mt-3 text-sm font-semibold text-humind-neutral-600">
              Belum ada aktivitas
            </p>

            <p className="mt-1 text-xs text-humind-neutral-400">
              Aktivitas platform akan ditampilkan di bagian ini.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-humind-neutral-200 p-6">
          <h2 className="text-lg font-bold text-humind-ink">
            Informasi Admin
          </h2>

          <p className="mt-1 text-sm text-humind-neutral-500">
            Pusat pengelolaan platform.
          </p>

          <div className="mt-6 space-y-4">
            <div>
              <p className="text-xs text-humind-neutral-400">
                Nama Platform
              </p>
              <p className="mt-1 text-sm font-semibold">
                Humind
              </p>
            </div>

            <div>
              <p className="text-xs text-humind-neutral-400">
                Hak Akses
              </p>
              <p className="mt-1 text-sm font-semibold">
                Administrator
              </p>
            </div>

            <div>
              <p className="text-xs text-humind-neutral-400">
                Status Panel
              </p>
              <span className="inline-flex mt-1 px-3 py-1 rounded-full bg-humind-primary-50 text-humind-cobalt text-xs font-semibold">
                Aktif
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
