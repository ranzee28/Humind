
import React, { useMemo, useState } from 'react';
import {
  ChartBar,
  Users,
  CalendarCheck,
  Wallet,
  DownloadSimple,
  TrendUp,
} from '@phosphor-icons/react';

const reportData = {
  mingguan: [
    { label: 'Sen', users: 12, sessions: 8, revenue: 800000 },
    { label: 'Sel', users: 18, sessions: 12, revenue: 1200000 },
    { label: 'Rab', users: 15, sessions: 10, revenue: 1000000 },
    { label: 'Kam', users: 22, sessions: 16, revenue: 1600000 },
    { label: 'Jum', users: 25, sessions: 19, revenue: 1900000 },
    { label: 'Sab', users: 30, sessions: 24, revenue: 2400000 },
    { label: 'Min', users: 20, sessions: 15, revenue: 1500000 },
  ],
  bulanan: [
    { label: 'Minggu 1', users: 45, sessions: 32, revenue: 3200000 },
    { label: 'Minggu 2', users: 58, sessions: 41, revenue: 4100000 },
    { label: 'Minggu 3', users: 72, sessions: 55, revenue: 5500000 },
    { label: 'Minggu 4', users: 85, sessions: 68, revenue: 6800000 },
  ],
  tahunan: [
    { label: 'Jan', users: 120, sessions: 90, revenue: 9000000 },
    { label: 'Feb', users: 145, sessions: 110, revenue: 11000000 },
    { label: 'Mar', users: 160, sessions: 125, revenue: 12500000 },
    { label: 'Apr', users: 180, sessions: 140, revenue: 14000000 },
    { label: 'Mei', users: 210, sessions: 165, revenue: 16500000 },
    { label: 'Jun', users: 235, sessions: 190, revenue: 19000000 },
    { label: 'Jul', users: 250, sessions: 205, revenue: 20500000 },
    { label: 'Agu', users: 270, sessions: 220, revenue: 22000000 },
    { label: 'Sep', users: 290, sessions: 235, revenue: 23500000 },
    { label: 'Okt', users: 310, sessions: 250, revenue: 25000000 },
    { label: 'Nov', users: 340, sessions: 280, revenue: 28000000 },
    { label: 'Des', users: 380, sessions: 310, revenue: 31000000 },
  ],
};

const formatNumber = (value) =>
  new Intl.NumberFormat('id-ID').format(value);

const formatCurrency = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);

function StatCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-humind-primary-50 text-humind-cobalt">
          <Icon size={23} weight="duotone" />
        </div>
        <TrendUp size={18} className="text-emerald-500" />
      </div>

      <p className="mt-5 text-sm text-humind-neutral-500">{title}</p>
      <h3 className="mt-1 text-2xl font-bold text-humind-ink">{value}</h3>
      <p className="mt-2 text-xs text-humind-neutral-400">{description}</p>
    </div>
  );
}

function ReportBarChart({ data }) {
  const maxValue = Math.max(
    ...data.map((item) => Math.max(item.users, item.sessions)),
    1
  );

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-5 text-xs text-slate-500">
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-humind-cobalt" />
          Pengguna Baru
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-sky-300" />
          Sesi Konseling
        </span>
      </div>

      <div className="mt-6 flex h-64 items-end justify-between gap-2 border-b border-l border-slate-200 px-2 pb-2">
        {data.map((item) => (
          <div
            key={item.label}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
          >
            <div className="flex h-full w-full items-end justify-center gap-1">
              <div
                title={`${item.users} pengguna`}
                className="w-3/12 max-w-7 rounded-t-md bg-humind-cobalt transition-all"
                style={{
                  height: `${(item.users / maxValue) * 100}%`,
                  minHeight: '3px',
                }}
              />
              <div
                title={`${item.sessions} sesi`}
                className="w-3/12 max-w-7 rounded-t-md bg-sky-300 transition-all"
                style={{
                  height: `${(item.sessions / maxValue) * 100}%`,
                  minHeight: '3px',
                }}
              />
            </div>

            <span className="mt-3 whitespace-nowrap text-[10px] text-slate-500 sm:text-xs">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminReportsPage() {
  const [period, setPeriod] = useState('bulanan');

  const data = reportData[period];

  const summary = useMemo(() => {
    return data.reduce(
      (result, item) => ({
        users: result.users + item.users,
        sessions: result.sessions + item.sessions,
        revenue: result.revenue + item.revenue,
      }),
      { users: 0, sessions: 0, revenue: 0 }
    );
  }, [data]);

  const averageSessions =
    data.length > 0 ? Math.round(summary.sessions / data.length) : 0;

  const exportReport = () => {
    const headers = ['Periode', 'Pengguna Baru', 'Sesi Konseling', 'Pendapatan'];

    const rows = data.map((item) => [
      item.label,
      item.users,
      item.sessions,
      item.revenue,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `laporan-humind-${period}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-7">
      {/* Heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-humind-neutral-500">
            Administration / Laporan
          </p>

          <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
            Laporan & Analitik
          </h1>

          <p className="mt-2 text-sm text-humind-neutral-500">
            Pantau perkembangan dan performa platform Humind.
          </p>
        </div>

        <button
          type="button"
          onClick={exportReport}
          className="flex items-center justify-center gap-2 rounded-xl bg-humind-cobalt px-4 py-3 text-sm font-semibold text-white hover:opacity-90"
        >
          <DownloadSimple size={19} />
          Ekspor Laporan
        </button>
      </section>

      {/* Period Filter */}
      <section className="flex flex-col gap-3 rounded-2xl border border-humind-neutral-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-bold text-humind-ink">Periode Laporan</h2>
          <p className="mt-1 text-xs text-humind-neutral-500">
            Pilih periode untuk melihat ringkasan statistik.
          </p>
        </div>

        <select
          value={period}
          onChange={(event) => setPeriod(event.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-humind-cobalt"
        >
          <option value="mingguan">Mingguan</option>
          <option value="bulanan">Bulanan</option>
          <option value="tahunan">Tahunan</option>
        </select>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Pengguna Baru"
          value={formatNumber(summary.users)}
          description="Total pengguna pada periode"
          icon={Users}
        />

        <StatCard
          title="Sesi Konseling"
          value={formatNumber(summary.sessions)}
          description="Total sesi tercatat"
          icon={CalendarCheck}
        />

        <StatCard
          title="Total Pendapatan"
          value={formatCurrency(summary.revenue)}
          description="Pendapatan simulasi"
          icon={Wallet}
        />

        <StatCard
          title="Rata-rata Sesi"
          value={formatNumber(averageSessions)}
          description="Rata-rata sesi per interval"
          icon={ChartBar}
        />
      </section>

      {/* Main Chart */}
      <section className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <h2 className="text-lg font-bold text-humind-ink">
            Pertumbuhan Platform
          </h2>
          <p className="mt-1 text-sm text-humind-neutral-500">
            Perbandingan pengguna baru dan sesi konseling.
          </p>
        </div>

        <ReportBarChart data={data} />
      </section>

      {/* Revenue Chart */}
      <section className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-humind-ink">
          Ringkasan Pendapatan
        </h2>
        <p className="mt-1 text-sm text-humind-neutral-500">
          Distribusi pendapatan berdasarkan periode.
        </p>

        <div className="mt-6 space-y-5">
          {data.map((item) => {
            const maxRevenue = Math.max(
              ...data.map((entry) => entry.revenue),
              1
            );

            return (
              <div key={item.label}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-600">
                    {item.label}
                  </span>
                  <span className="text-sm font-semibold text-humind-ink">
                    {formatCurrency(item.revenue)}
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-humind-cobalt transition-all"
                    style={{
                      width: `${(item.revenue / maxRevenue) * 100}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Report Table */}
      <section className="overflow-hidden rounded-2xl border border-humind-neutral-200 bg-white shadow-sm">
        <div className="border-b border-humind-neutral-100 p-5">
          <h2 className="text-lg font-bold text-humind-ink">
            Detail Data Laporan
          </h2>
          <p className="mt-1 text-sm text-humind-neutral-500">
            Rincian statistik berdasarkan periode yang dipilih.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase text-slate-500">
                <th className="px-5 py-4">Periode</th>
                <th className="px-5 py-4">Pengguna Baru</th>
                <th className="px-5 py-4">Sesi Konseling</th>
                <th className="px-5 py-4">Pendapatan</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {data.map((item) => (
                <tr key={item.label} className="hover:bg-slate-50">
                  <td className="px-5 py-4 text-sm font-semibold text-slate-700">
                    {item.label}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    {formatNumber(item.users)}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    {formatNumber(item.sessions)}
                  </td>
                  <td className="px-5 py-4 text-sm font-semibold text-slate-700">
                    {formatCurrency(item.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>

            <tfoot className="bg-slate-50">
              <tr>
                <td className="px-5 py-4 text-sm font-bold">Total</td>
                <td className="px-5 py-4 text-sm font-bold">
                  {formatNumber(summary.users)}
                </td>
                <td className="px-5 py-4 text-sm font-bold">
                  {formatNumber(summary.sessions)}
                </td>
                <td className="px-5 py-4 text-sm font-bold">
                  {formatCurrency(summary.revenue)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <p className="text-xs text-slate-400">
        Catatan: Seluruh angka pada halaman ini merupakan data simulasi untuk
        pengembangan antarmuka Admin Panel.
      </p>
    </div>
  );
}
