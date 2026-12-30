
import React, { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../../lib/humindApi';

const ITEMS_PER_PAGE = 5;

const statusConfig = {
  paid: {
    label: 'Berhasil',
    style: 'bg-emerald-50 text-emerald-700',
  },
  pending: {
    label: 'Menunggu Pembayaran',
    style: 'bg-amber-50 text-amber-700',
  },
  refunded: {
    label: 'Dikembalikan',
    style: 'bg-slate-100 text-slate-600',
  },
  failed: {
    label: 'Gagal',
    style: 'bg-rose-50 text-rose-600',
  },
};

const formatCurrency = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);

const formatDateTime = (value) => {
  if (!value) return '-';

  return new Date(value).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

function TransactionStatus({ status }) {
  const config = statusConfig[status] || {
    label: status,
    style: 'bg-slate-100 text-slate-600',
  };

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${config.style}`}>
      {config.label}
    </span>
  );
}

function TransactionModal({ transaction, onClose, onUpdateStatus }) {
  if (!transaction) return null;

  const details = [
    ['ID Transaksi', transaction.id],
    ['ID Jadwal', transaction.scheduleId],
    ['Nama Klien', transaction.clientName],
    ['Email Klien', transaction.clientEmail],
    ['Psikolog', transaction.psychologistName],
    ['Tanggal Konseling', transaction.date],
    ['Waktu Konseling', transaction.time],
    ['Metode Pembayaran', transaction.method],
    ['Penyedia Pembayaran', transaction.provider],
    ['Nominal', formatCurrency(transaction.amount)],
    ['Waktu Transaksi', formatDateTime(transaction.createdAt)],
    ['Waktu Pembayaran', formatDateTime(transaction.paidAt)],
  ];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Detail Transaksi
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {transaction.id}
            </p>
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
            <span className="text-sm font-semibold text-slate-600">
              Status Transaksi
            </span>
            <TransactionStatus status={transaction.status} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div key={label} className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-2 break-words text-sm font-semibold text-slate-800">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-5">
            {transaction.status === 'pending' && (
              <button
                type="button"
                onClick={() => onUpdateStatus(transaction.id, 'paid')}
                className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Tandai Berhasil
              </button>
            )}

            {transaction.status === 'paid' && (
              <button
                type="button"
                onClick={() => onUpdateStatus(transaction.id, 'refunded')}
                className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
              >
                Proses Pengembalian
              </button>
            )}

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
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  useEffect(() => {
    let active = true;
    adminApi
      .listTransactions()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setTransactions(
          rows.map((t) => ({
            id: t.payment_gateway_ref || t.id.slice(0, 8),
            scheduleId: t.counseling_orders?.order_number || '-',
            clientName: `Order ${t.counseling_orders?.order_number || '-'}`,
            clientEmail: `${t.counseling_orders?.total_sessions || 1} sesi`,
            psychologistName: 'Humind Konseling',
            date: String(t.created_at || '').slice(0, 10) || '-',
            time: String(t.created_at || '').slice(11, 16) || '-',
            method: t.payment_method || 'QRIS',
            provider: 'Midtrans',
            amount: Number(t.gross_amount_idr || 0),
            status: t.payment_status === 'expired' ? 'failed' : t.payment_status,
            createdAt: t.created_at,
            paidAt: t.paid_at,
          }))
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filteredTransactions = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return transactions.filter((item) => {
      const matchesSearch =
        item.id.toLowerCase().includes(keyword) ||
        item.scheduleId.toLowerCase().includes(keyword) ||
        item.clientName.toLowerCase().includes(keyword) ||
        item.clientEmail.toLowerCase().includes(keyword) ||
        item.psychologistName.toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === 'all' || item.status === statusFilter;

      const matchesMethod =
        methodFilter === 'all' || item.method === methodFilter;

      return matchesSearch && matchesStatus && matchesMethod;
    });
  }, [transactions, search, statusFilter, methodFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactions.length / ITEMS_PER_PAGE)
  );

  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const paidTransactions = transactions.filter(
    (item) => item.status === 'paid'
  );

  const pendingTransactions = transactions.filter(
    (item) => item.status === 'pending'
  );

  const refundedTransactions = transactions.filter(
    (item) => item.status === 'refunded'
  );

  const totalPaid = paidTransactions.reduce(
    (total, item) => total + item.amount,
    0
  );

  const statistics = [
    {
      label: 'Total Transaksi',
      value: transactions.length,
      description: 'Seluruh transaksi tercatat',
    },
    {
      label: 'Pembayaran Berhasil',
      value: paidTransactions.length,
      description: formatCurrency(totalPaid),
    },
    {
      label: 'Menunggu Pembayaran',
      value: pendingTransactions.length,
      description: 'Transaksi belum dibayar',
    },
    {
      label: 'Pengembalian Dana',
      value: refundedTransactions.length,
      description: 'Transaksi telah dikembalikan',
    },
  ];

  const updateStatus = (id, newStatus) => {
    const message =
      newStatus === 'paid'
        ? 'menandai transaksi ini sebagai berhasil'
        : 'memproses pengembalian dana transaksi ini';

    if (!window.confirm(`Yakin ingin ${message}?`)) return;

    setTransactions((previous) =>
      previous.map((item) =>
        item.id === id
          ? {
              ...item,
              status: newStatus,
              paidAt:
                newStatus === 'paid'
                  ? new Date().toISOString()
                  : item.paidAt,
            }
          : item
      )
    );

    setSelectedTransaction((previous) =>
      previous?.id === id
        ? {
            ...previous,
            status: newStatus,
            paidAt:
              newStatus === 'paid'
                ? new Date().toISOString()
                : previous.paidAt,
          }
        : previous
    );
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setMethodFilter('all');
    setCurrentPage(1);
  };

  const exportCSV = () => {
    const headers = [
      'ID Transaksi',
      'ID Jadwal',
      'Nama Klien',
      'Email',
      'Psikolog',
      'Nominal',
      'Metode',
      'Provider',
      'Status',
      'Tanggal Transaksi',
    ];

    const rows = filteredTransactions.map((item) => [
      item.id,
      item.scheduleId,
      item.clientName,
      item.clientEmail,
      item.psychologistName,
      item.amount,
      item.method,
      item.provider,
      statusConfig[item.status]?.label || item.status,
      item.createdAt,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'data-transaksi-humind.csv';
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-7">

      {/* Heading */}
      <section>
        <p className="text-sm text-humind-neutral-500">
          Administration / Transaksi
        </p>

        <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
          Manajemen Transaksi
        </h1>

        <p className="mt-2 text-sm text-humind-neutral-500">
          Pantau dan kelola seluruh transaksi pembayaran konseling Humind.
        </p>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-humind-neutral-500">
              {item.label}
            </p>

            <h2 className="mt-2 text-3xl font-bold text-humind-ink">
              {item.value}
            </h2>

            <p className="mt-2 text-xs text-humind-neutral-400">
              {item.description}
            </p>
          </div>
        ))}
      </section>

      {/* Transaction Table */}
      <section className="overflow-hidden rounded-2xl border border-humind-neutral-200 bg-white shadow-sm">

        <div className="border-b border-humind-neutral-100 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-humind-ink">
                Daftar Transaksi
              </h2>
              <p className="mt-1 text-sm text-humind-neutral-500">
                Periksa dan kelola pembayaran pengguna.
              </p>
            </div>

            <button
              type="button"
              onClick={exportCSV}
              className="rounded-xl bg-humind-cobalt px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Ekspor CSV
            </button>
          </div>

          {/* Search and Filters */}
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari ID transaksi, klien, atau jadwal..."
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
              <option value="all">Semua Status</option>
              <option value="paid">Berhasil</option>
              <option value="pending">Menunggu Pembayaran</option>
              <option value="refunded">Dikembalikan</option>
              <option value="failed">Gagal</option>
            </select>

            <select
              value={methodFilter}
              onChange={(event) => {
                setMethodFilter(event.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="all">Semua Metode Pembayaran</option>
              <option value="Transfer Bank">Transfer Bank</option>
              <option value="E-Wallet">E-Wallet</option>
              <option value="Virtual Account">Virtual Account</option>
              <option value="QRIS">QRIS</option>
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

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th className="px-6 py-4 font-semibold">ID Transaksi</th>
                <th className="px-6 py-4 font-semibold">Klien</th>
                <th className="px-6 py-4 font-semibold">Tanggal</th>
                <th className="px-6 py-4 font-semibold">Metode</th>
                <th className="px-6 py-4 font-semibold">Nominal</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {paginatedTransactions.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-4">
                    <p className="text-sm font-semibold text-humind-cobalt">
                      {item.id}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.scheduleId}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <p className="text-sm font-semibold text-slate-800">
                      {item.clientName}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.clientEmail}
                    </p>
                  </td>

                  <td className="px-6 py-4 text-sm text-slate-600">
                    {formatDateTime(item.createdAt)}
                  </td>

                  <td className="px-6 py-4">
                    <p className="text-sm font-semibold text-slate-700">
                      {item.method}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.provider}
                    </p>
                  </td>

                  <td className="px-6 py-4 text-sm font-semibold text-slate-800">
                    {formatCurrency(item.amount)}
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

              {paginatedTransactions.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-6 py-14 text-center">
                    <p className="font-semibold text-slate-600">
                      Transaksi tidak ditemukan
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
            {filteredTransactions.length === 0
              ? 0
              : (currentPage - 1) * ITEMS_PER_PAGE + 1}
            {' - '}
            {Math.min(
              currentPage * ITEMS_PER_PAGE,
              filteredTransactions.length
            )}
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

      {/* Modal */}
      {selectedTransaction && (
        <TransactionModal
          transaction={selectedTransaction}
          onClose={() => setSelectedTransaction(null)}
          onUpdateStatus={updateStatus}
        />
      )}
    </div>
  );
}
