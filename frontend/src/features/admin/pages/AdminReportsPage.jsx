import React, { useEffect, useMemo, useState } from 'react';
import {
  ChartBar,
  Users,
  CalendarCheck,
  Wallet,
  DownloadSimple,
  TrendUp,
} from '@phosphor-icons/react';
import { adminApi } from '../../../lib/humindApi';
import {
  exportRowsToCSV,
  formatCurrencyIDR,
  formatNumberID,
} from '../utils/adminFormat';

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toMonthKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function parseDateValue(value) {
  if (!value) return null;
  const normalized = String(value).length === 10 ? `${value}T00:00:00` : value;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

function buildBuckets(period) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (period === '7d') {
    const buckets = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = toDateKey(d);
      buckets.push({
        key,
        label: `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}`,
        start: new Date(d),
        end: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999),
        users: 0,
        sessions: 0,
        revenue: 0,
      });
    }
    return buckets;
  }

  if (period === '30d') {
    const buckets = [];
    for (let i = 5; i >= 0; i -= 1) {
      const end = new Date(today);
      end.setDate(today.getDate() - i * 5);
      end.setHours(23, 59, 59, 999);
      const start = new Date(end);
      start.setDate(end.getDate() - 4);
      start.setHours(0, 0, 0, 0);
      buckets.push({
        key: `${toDateKey(start)}_${toDateKey(end)}`,
        label: `${start.getDate()}-${end.getDate()} ${SHORT_MONTHS[end.getMonth()]}`,
        start,
        end,
        users: 0,
        sessions: 0,
        revenue: 0,
      });
    }
    return buckets;
  }

  // 12m
  const buckets = [];
  for (let i = 11; i >= 0; i -= 1) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
    buckets.push({
      key: toMonthKey(d),
      label: `${SHORT_MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
      start: d,
      end,
      users: 0,
      sessions: 0,
      revenue: 0,
    });
  }
  return buckets;
}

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
          Klien Baru
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-sky-300" />
          Sesi Konseling
        </span>
      </div>

      <div className="mt-6 flex h-64 items-end justify-between gap-2 overflow-x-auto border-b border-l border-slate-200 px-2 pb-2">
        {data.map((item) => (
          <div
            key={item.key}
            className="flex h-full min-w-[44px] flex-1 flex-col items-center justify-end"
          >
            <div className="flex h-full w-full items-end justify-center gap-1">
              <div
                title={`${item.label}: ${item.users} klien baru`}
                className="w-4 max-w-7 rounded-t-md bg-humind-cobalt transition-all"
                style={{
                  height: `${item.users ? Math.max((item.users / maxValue) * 100, 4) : 1}%`,
                }}
              />
              <div
                title={`${item.label}: ${item.sessions} sesi`}
                className="w-4 max-w-7 rounded-t-md bg-sky-300 transition-all"
                style={{
                  height: `${item.sessions ? Math.max((item.sessions / maxValue) * 100, 4) : 1}%`,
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

async function fetchAllClients() {
  const firstRes = await adminApi.listClients({ page: 1, limit: 100 });
  const firstItems = firstRes?.data?.items || [];
  const total = firstRes?.data?.pagination?.total || firstItems.length;
  if (total <= 100) return firstItems;

  const totalPages = Math.min(Math.ceil(total / 100), 10);
  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, idx) =>
      adminApi.listClients({ page: idx + 2, limit: 100 })
    )
  );
  return [
    ...firstItems,
    ...rest.flatMap((r) => r?.data?.items || []),
  ];
}

export default function AdminReportsPage() {
  const [period, setPeriod] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [overview, setOverview] = useState(null);
  const [clients, setClients] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    Promise.all([
      adminApi.getOverview(),
      fetchAllClients(),
      adminApi.listSessions(),
      adminApi.listTransactions(),
    ])
      .then(([ovRes, clientRows, sesRes, trxRes]) => {
        if (!active) return;
        setOverview(ovRes?.data || null);
        setClients(Array.isArray(clientRows) ? clientRows : []);
        setSessions(Array.isArray(sesRes?.data) ? sesRes.data : []);
        setTransactions(Array.isArray(trxRes?.data) ? trxRes.data : []);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Gagal memuat data laporan dari server.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const data = useMemo(() => {
    const buckets = buildBuckets(period);

    const placeIntoBucket = (dateVal, updater) => {
      const d = parseDateValue(dateVal);
      if (!d) return;
      const t = d.getTime();
      const target = buckets.find((b) => t >= b.start.getTime() && t <= b.end.getTime());
      if (target) updater(target);
    };

    clients.forEach((c) => {
      placeIntoBucket(c.created_at, (b) => {
        b.users += 1;
      });
    });

    sessions.forEach((s) => {
      placeIntoBucket(s.scheduled_date || s.created_at, (b) => {
        b.sessions += 1;
      });
    });

    transactions.forEach((t) => {
      if (t.payment_status !== 'paid') return;
      placeIntoBucket(t.paid_at || t.created_at, (b) => {
        b.revenue += Number(t.gross_amount_idr || 0);
      });
    });

    return buckets;
  }, [period, clients, sessions, transactions]);

  const summary = useMemo(
    () =>
      data.reduce(
        (result, item) => ({
          users: result.users + item.users,
          sessions: result.sessions + item.sessions,
          revenue: result.revenue + item.revenue,
        }),
        { users: 0, sessions: 0, revenue: 0 }
      ),
    [data]
  );

  const averageSessions =
    data.length > 0 ? Math.round((summary.sessions / data.length) * 10) / 10 : 0;

  const periodLabel =
    period === '7d'
      ? '7 Hari Terakhir'
      : period === '30d'
        ? '30 Hari Terakhir'
        : '12 Bulan Terakhir';

  const exportReport = () => {
    const headers = ['Periode', 'Klien Baru', 'Sesi Konseling', 'Pendapatan Paid (IDR)'];
    const rows = data.map((item) => [item.label, item.users, item.sessions, item.revenue]);
    exportRowsToCSV(`laporan-humind-${period}.csv`, headers, rows);
  };

  return (
    <div className="space-y-7">
      {/* Heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-humind-neutral-500">Administration / Laporan</p>
          <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
            Laporan & Analitik
          </h1>
          <p className="mt-1 text-sm text-humind-neutral-500">
            Agregasi real-time dari data klien, sesi konseling, dan transaksi lunas di database.
          </p>
        </div>

        <button
          type="button"
          onClick={exportReport}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-humind-cobalt px-4 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          <DownloadSimple size={19} />
          Ekspor CSV
        </button>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Period Filter */}
      <section className="flex flex-col gap-3 rounded-2xl border border-humind-neutral-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-bold text-humind-ink">Periode Laporan</h2>
          <p className="mt-1 text-xs text-humind-neutral-500">
            Menampilkan data asli untuk {periodLabel}.
            {overview
              ? ` Total keseluruhan: ${formatNumberID(overview.total_clients)} klien · ${formatCurrencyIDR(overview.gross_revenue_idr)}.`
              : ''}
          </p>
        </div>

        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-humind-cobalt"
        >
          <option value="7d">7 Hari Terakhir</option>
          <option value="30d">30 Hari Terakhir</option>
          <option value="12m">12 Bulan Terakhir</option>
        </select>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Klien Baru"
          value={loading ? '...' : formatNumberID(summary.users)}
          description={`Pada periode ${periodLabel}`}
          icon={Users}
        />
        <StatCard
          title="Sesi Konseling"
          value={loading ? '...' : formatNumberID(summary.sessions)}
          description="Berdasarkan tanggal sesi"
          icon={CalendarCheck}
        />
        <StatCard
          title="Pendapatan Lunas"
          value={loading ? '...' : formatCurrencyIDR(summary.revenue)}
          description="Transaksi berstatus paid"
          icon={Wallet}
        />
        <StatCard
          title="Rata-rata Sesi"
          value={loading ? '...' : formatNumberID(averageSessions)}
          description="Per interval pada grafik"
          icon={ChartBar}
        />
      </section>

      {/* Main Chart */}
      <section className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-humind-ink">Pertumbuhan Platform</h2>
        <p className="mt-1 text-sm text-humind-neutral-500">
          Perbandingan klien baru dan sesi konseling ({periodLabel}).
        </p>
        {loading ? (
          <div className="py-20 text-center text-sm text-slate-400">Menghitung grafik...</div>
        ) : (
          <ReportBarChart data={data} />
        )}
      </section>

      {/* Revenue Distribution */}
      <section className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-humind-ink">Ringkasan Pendapatan</h2>
        <p className="mt-1 text-sm text-humind-neutral-500">
          Distribusi transaksi lunas (paid) berdasarkan periode.
        </p>

        <div className="mt-6 space-y-4">
          {data.map((item) => {
            const maxRevenue = Math.max(...data.map((entry) => entry.revenue), 1);
            return (
              <div key={item.key}>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-600">{item.label}</span>
                  <span className="text-sm font-semibold text-humind-ink">
                    {formatCurrencyIDR(item.revenue)}
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-humind-cobalt transition-all"
                    style={{ width: `${(item.revenue / maxRevenue) * 100}%` }}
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
          <h2 className="text-lg font-bold text-humind-ink">Detail Data Laporan</h2>
          <p className="mt-1 text-sm text-humind-neutral-500">
            Rincian statistik asli berdasarkan periode {periodLabel}.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase text-slate-500">
                <th className="px-5 py-4">Periode</th>
                <th className="px-5 py-4">Klien Baru</th>
                <th className="px-5 py-4">Sesi Konseling</th>
                <th className="px-5 py-4">Pendapatan (Paid)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((item) => (
                <tr key={item.key} className="hover:bg-slate-50">
                  <td className="px-5 py-4 text-sm font-semibold text-slate-700">
                    {item.label}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    {formatNumberID(item.users)}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    {formatNumberID(item.sessions)}
                  </td>
                  <td className="px-5 py-4 text-sm font-semibold text-slate-700">
                    {formatCurrencyIDR(item.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50">
              <tr>
                <td className="px-5 py-4 text-sm font-bold">Total</td>
                <td className="px-5 py-4 text-sm font-bold">{formatNumberID(summary.users)}</td>
                <td className="px-5 py-4 text-sm font-bold">
                  {formatNumberID(summary.sessions)}
                </td>
                <td className="px-5 py-4 text-sm font-bold">
                  {formatCurrencyIDR(summary.revenue)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
