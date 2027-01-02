import React, { useEffect, useMemo, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react';
import { adminApi } from '../../../lib/humindApi';
import {
  exportRowsToCSV,
  formatCurrencyIDR,
  formatDateTimeID,
} from '../utils/adminFormat';

const ITEMS_PER_PAGE = 8;

const statusConfig = {
  paid: { label: 'Berhasil', style: 'bg-emerald-50 text-emerald-700' },
  pending: { label: 'Menunggu Pembayaran', style: 'bg-amber-50 text-amber-700' },
  expired: { label: 'Kedaluwarsa', style: 'bg-orange-50 text-orange-700' },
  refunded: { label: 'Dikembalikan', style: 'bg-slate-100 text-slate-600' },
  failed: { label: 'Gagal', style: 'bg-rose-50 text-rose-600' },
};

function TransactionStatus({ status }) {
  const config = statusConfig[status] || {
    label: status || '-',
    style: 'bg-slate-100 text-slate-600',
  };
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${config.style}`}>
      {config.label}
    </span>
  );
}

function TransactionModal({ transaction, onClose }) {
  if (!transaction) return null;

  const details = [
    ['Referensi Gateway', transaction.ref],
    ['Nomor Order', transaction.orderNumber],
    ['Jumlah Sesi', `${transaction.totalSessions} sesi`],
    ['Status Order', transaction.orderStatus || '-'],
    ['Metode Pembayaran', transaction.method],
    ['Harga Normal', formatCurrencyIDR(transaction.originalPrice)],
    ['Diskon Bundling', `${transaction.discountPercentage}%`],
    ['Nominal Dibayar', formatCurrencyIDR(transaction.amount)],
    ['Waktu Transaksi', formatDateTimeID(transaction.createdAt)],
    ['Batas Waktu Bayar', formatDateTimeID(transaction.expiresAt)],
    ['Waktu Pembayaran', formatDateTimeID(transaction.paidAt)],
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
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Detail Transaksi</h2>
            <p className="mt-1 text-xs text-slate-500">{transaction.ref}</p>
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
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-600">Status Transaksi</span>
            <TransactionStatus status={transaction.status} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div key={label} className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1.5 break-words text-sm font-semibold text-slate-800">{value}</p>
              </div>
            ))}
          </div>

          <p className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs text-blue-700">
            Status pembayaran diperbarui otomatis melalui webhook Midtrans dan tidak dapat diubah manual dari panel admin.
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

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    adminApi
      .listTransactions()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setTransactions(
          rows.map((t) => ({
            id: t.id,
            ref: t.payment_gateway_ref || t.id.slice(0, 8),
            orderNumber: t.counseling_orders?.order_number || '-',
            orderStatus: t.counseling_orders?.order_status || '-',
            totalSessions: Number(t.counseling_orders?.total_sessions || 1),
            method: t.payment_method || 'QRIS',
            originalPrice: Number(t.original_price_idr || t.gross_amount_idr || 0),
            discountPercentage: Number(t.discount_percentage || 0),
            amount: Number(t.gross_amount_idr || 0),
            status: t.payment_status || 'pending',
            createdAt: t.created_at,
            expiresAt: t.expires_at,
            paidAt: t.paid_at,
          }))
        );
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Gagal memuat daftar transaksi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const availableMethods = useMemo(() => {
    const set = new Set(transactions.map((t) => t.method).filter(Boolean));
    return Array.from(set);
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return transactions.filter((item) => {
      const matchesSearch =
        !keyword ||
        item.ref.toLowerCase().includes(keyword) ||
        item.orderNumber.toLowerCase().includes(keyword) ||
        item.method.toLowerCase().includes(keyword);
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchesMethod = methodFilter === 'all' || item.method === methodFilter;
      return matchesSearch && matchesStatus && matchesMethod;
    });
  }, [transactions, search, statusFilter, methodFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / ITEMS_PER_PAGE));
  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const paidTransactions = transactions.filter((item) => item.status === 'paid');
  const pendingTransactions = transactions.filter((item) => item.status === 'pending');
  const expiredOrFailedTransactions = transactions.filter(
    (item) => item.status === 'expired' || item.status === 'failed'
  );
  const totalPaid = paidTransactions.reduce((sum, item) => sum + item.amount, 0);

  const statistics = [
    {
      label: 'Total Transaksi',
      value: transactions.length,
      description: 'Seluruh transaksi tercatat',
    },
    {
      label: 'Pembayaran Berhasil',
      value: paidTransactions.length,
      description: formatCurrencyIDR(totalPaid),
    },
    {
      label: 'Menunggu Pembayaran',
      value: pendingTransactions.length,
      description: 'Menunggu konfirmasi Midtrans',
    },
    {
      label: 'Kedaluwarsa / Gagal',
      value: expiredOrFailedTransactions.length,
      description: 'Tidak selesai dibayar',
    },
  ];

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setMethodFilter('all');
    setCurrentPage(1);
  };

  const exportCSV = () => {
    const headers = [
      'Referensi Gateway',
      'Nomor Order',
      'Jumlah Sesi',
      'Metode',
      'Harga Normal',
      'Diskon (%)',
      'Nominal Final',
      'Status',
      'Waktu Transaksi',
      'Waktu Bayar',
    ];
    const rows = filteredTransactions.map((item) => [
      item.ref,
      item.orderNumber,
      item.totalSessions,
      item.method,
      item.originalPrice,
      item.discountPercentage,
      item.amount,
      statusConfig[item.status]?.label || item.status,
      item.createdAt || '',
      item.paidAt || '',
    ]);
    exportRowsToCSV('data-transaksi-humind.csv', headers, rows);
  };

  return (
    <div className="space-y-7">
      {/* Heading */}
      <section>
        <p className="text-sm text-humind-neutral-500">Administration / Transaksi</p>
        <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
          Monitoring Transaksi
        </h1>
        <p className="mt-1 text-sm text-humind-neutral-500">
          Status pembayaran Midtrans QRIS diperbarui otomatis melalui webhook.
        </p>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-humind-neutral-500">{item.label}</p>
            <h2 className="mt-2 text-3xl font-bold text-humind-ink">{item.value}</h2>
            <p className="mt-2 text-xs text-humind-neutral-400">{item.description}</p>
          </div>
        ))}
      </section>

      {/* Table */}
      <section className="overflow-hidden rounded-2xl border border-humind-neutral-200 bg-white shadow-sm">
        <div className="border-b border-humind-neutral-100 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-humind-ink">Daftar Transaksi</h2>
              <p className="mt-1 text-sm text-humind-neutral-500">
                Riwayat seluruh tagihan dan status pelunasan.
              </p>
            </div>
            <button
              type="button"
              onClick={exportCSV}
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
              placeholder="Cari referensi transaksi atau nomor order..."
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
              <option value="all">Semua Status</option>
              <option value="paid">Berhasil</option>
              <option value="pending">Menunggu Pembayaran</option>
              <option value="expired">Kedaluwarsa</option>
              <option value="failed">Gagal</option>
              <option value="refunded">Dikembalikan</option>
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
              {availableMethods.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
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
          <table className="w-full min-w-[950px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th className="px-6 py-4 font-semibold">Referensi / Order</th>
                <th className="px-6 py-4 font-semibold">Sesi</th>
                <th className="px-6 py-4 font-semibold">Waktu Transaksi</th>
                <th className="px-6 py-4 font-semibold">Metode</th>
                <th className="px-6 py-4 font-semibold">Nominal</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-sm text-slate-400">
                    Memuat transaksi...
                  </td>
                </tr>
              )}

              {!loading &&
                paginatedTransactions.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-humind-cobalt">{item.ref}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{item.orderNumber}</p>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-700">
                      {item.totalSessions} sesi
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {formatDateTimeID(item.createdAt)}
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-slate-700">{item.method}</p>
                      <p className="mt-0.5 text-xs text-slate-500">Midtrans</p>
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-slate-800">
                        {formatCurrencyIDR(item.amount)}
                      </p>
                      {item.discountPercentage > 0 && (
                        <p className="mt-0.5 text-xs text-emerald-600">
                          Diskon {item.discountPercentage}%
                        </p>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <TransactionStatus status={item.status} />
                    </td>

                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedTransaction(item)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}

              {!loading && paginatedTransactions.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-6 py-14 text-center">
                    <p className="font-semibold text-slate-600">Transaksi tidak ditemukan</p>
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
            {filteredTransactions.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1}
            {' - '}
            {Math.min(currentPage * ITEMS_PER_PAGE, filteredTransactions.length)}
            {' dari '}
            {filteredTransactions.length} transaksi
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

      {selectedTransaction && (
        <TransactionModal
          transaction={selectedTransaction}
          onClose={() => setSelectedTransaction(null)}
        />
      )}
    </div>
  );
}
