import React, { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../../lib/humindApi';

const ITEMS_PER_PAGE = 5;

const verificationLabels = {
  verified: 'Terverifikasi',
  pending: 'Menunggu Verifikasi',
  rejected: 'Ditolak',
};

function VerificationBadge({ status }) {
  const styles = {
    verified: 'bg-emerald-50 text-emerald-700',
    pending: 'bg-amber-50 text-amber-700',
    rejected: 'bg-rose-50 text-rose-600',
  };

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status]}`}>
      {verificationLabels[status] || status}
    </span>
  );
}

function AccountBadge({ isActive }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        isActive
          ? 'bg-emerald-50 text-emerald-700'
          : 'bg-slate-100 text-slate-600'
      }`}
    >
      {isActive ? 'Aktif' : 'Nonaktif'}
    </span>
  );
}

function PsychologistModal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-800">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            ×
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export default function AdminPsychologistsPage() {
  const [psychologists, setPsychologists] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedPsychologist, setSelectedPsychologist] = useState(null);

  useEffect(() => {
    let active = true;
    adminApi
      .listPsychologists()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setPsychologists(
          rows.map((p) => {
            const specs = (p.psychologist_specialties || [])
              .map((ps) => ps.specialties?.display_name)
              .filter(Boolean);
            return {
              id: p.id,
              name: p.full_name_with_title,
              email: p.profiles?.email || '-',
              phone: '-',
              sippNumber: p.sipp_number || (p.provider_type === 'counselor' ? 'Konselor Sebaya' : '-'),
              specialty: specs.join(', ') || p.clinical_role || '-',
              experience:
                p.provider_type === 'counselor'
                  ? 'Konselor Sebaya'
                  : p.experience_range === '5+'
                    ? '5+ tahun'
                    : `${p.years_of_experience || 0} tahun`,
              status: p.verification_status === 'suspended' ? 'rejected' : p.verification_status,
              isActive: Boolean(p.is_active),
              joinedAt: String(p.created_at || '').slice(0, 10) || '-',
              bio: p.bio_summary || '-',
              education: p.education || '-',
              providerType: p.provider_type || 'psychologist',
            };
          })
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filteredPsychologists = useMemo(() => {
    return psychologists.filter((psychologist) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        psychologist.name.toLowerCase().includes(keyword) ||
        psychologist.email.toLowerCase().includes(keyword) ||
        psychologist.specialty.toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === 'all' || psychologist.status === statusFilter;

      const matchesAccount =
        accountFilter === 'all' ||
        (accountFilter === 'active' && psychologist.isActive) ||
        (accountFilter === 'inactive' && !psychologist.isActive);

      return matchesSearch && matchesStatus && matchesAccount;
    });
  }, [psychologists, search, statusFilter, accountFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPsychologists.length / ITEMS_PER_PAGE)
  );

  const paginatedPsychologists = filteredPsychologists.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const verifiedCount = psychologists.filter(
    (item) => item.status === 'verified'
  ).length;

  const pendingCount = psychologists.filter(
    (item) => item.status === 'pending'
  ).length;

  const rejectedCount = psychologists.filter(
    (item) => item.status === 'rejected'
  ).length;

  const updatePsychologist = (id, changes) => {
    setPsychologists((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, ...changes } : item
      )
    );

    setSelectedPsychologist((previous) =>
      previous?.id === id ? { ...previous, ...changes } : previous
    );
  };

  const handleVerification = async (psychologist, status) => {
    const action =
      status === 'verified' ? 'menyetujui' : 'menolak';

    const confirmed = window.confirm(
      `Apakah kamu yakin ingin ${action} pengajuan ${psychologist.name}?`
    );

    if (!confirmed) return;

    const backendStatus = status === 'rejected' ? 'suspended' : status;
    try {
      await adminApi.verifyPsychologist(psychologist.id, {
        verification_status: backendStatus,
      });
      updatePsychologist(psychologist.id, {
        status,
        isActive: status === 'verified',
      });
    } catch (err) {
      alert(err?.message || 'Gagal memperbarui status verifikasi.');
    }
  };

  const toggleAccount = (psychologist) => {
    if (psychologist.status !== 'verified') {
      alert('Akun hanya dapat diaktifkan setelah psikolog terverifikasi.');
      return;
    }

    updatePsychologist(psychologist.id, {
      isActive: !psychologist.isActive,
    });
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setAccountFilter('all');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-7">
      {/* Heading */}
      <div>
        <p className="text-sm text-humind-neutral-500">
          Administration / Psikolog
        </p>
        <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
          Manajemen Psikolog
        </h1>
      </div>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Total Psikolog',
            value: psychologists.length,
            description: 'Seluruh psikolog terdaftar',
          },
          {
            label: 'Terverifikasi',
            value: verifiedCount,
            description: 'Telah disetujui administrator',
          },
          {
            label: 'Menunggu Verifikasi',
            value: pendingCount,
            description: 'Memerlukan pemeriksaan',
          },
          {
            label: 'Pengajuan Ditolak',
            value: rejectedCount,
            description: 'Tidak lolos proses verifikasi',
          },
        ].map((item) => (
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

      {/* Pending verification notice */}
      {pendingCount > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="text-sm font-bold text-amber-800">
              Ada {pendingCount} pengajuan menunggu verifikasi
            </p>
            <p className="mt-1 text-xs text-amber-700">
              Periksa informasi profesional sebelum memberikan persetujuan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('pending');
              setCurrentPage(1);
            }}
            className="rounded-lg border border-amber-300 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            Periksa Pengajuan
          </button>
        </div>
      )}

      {/* Main Table */}
      <section className="overflow-hidden rounded-2xl border border-humind-neutral-200 bg-white shadow-sm">
        <div className="border-b border-humind-neutral-100 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-humind-ink">
            Daftar Psikolog
          </h2>
          <p className="mt-1 text-sm text-humind-neutral-500">
            Cari dan kelola data psikolog mitra.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama, email, spesialisasi..."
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
              <option value="all">Semua Verifikasi</option>
              <option value="verified">Terverifikasi</option>
              <option value="pending">Menunggu Verifikasi</option>
              <option value="rejected">Ditolak</option>
            </select>

            <select
              value={accountFilter}
              onChange={(event) => {
                setAccountFilter(event.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="all">Semua Status Akun</option>
              <option value="active">Akun Aktif</option>
              <option value="inactive">Akun Nonaktif</option>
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
                <th className="px-6 py-4 font-semibold">Psikolog</th>
                <th className="px-6 py-4 font-semibold">Spesialisasi</th>
                <th className="px-6 py-4 font-semibold">Pengalaman</th>
                <th className="px-6 py-4 font-semibold">Verifikasi</th>
                <th className="px-6 py-4 font-semibold">Status Akun</th>
                <th className="px-6 py-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {paginatedPsychologists.map((psychologist) => (
                <tr key={psychologist.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-50 text-sm font-bold text-violet-700">
                        {psychologist.name
                          .split(' ')
                          .slice(0, 2)
                          .map((word) => word[0])
                          .join('')
                          .replace(/[^A-Za-z]/g, '')
                          .slice(0, 2)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {psychologist.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {psychologist.email}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4 text-sm text-slate-600">
                    {psychologist.specialty}
                  </td>

                  <td className="px-6 py-4 text-sm text-slate-600">
                    {psychologist.experience} tahun
                  </td>

                  <td className="px-6 py-4">
                    <VerificationBadge status={psychologist.status} />
                  </td>

                  <td className="px-6 py-4">
                    <AccountBadge isActive={psychologist.isActive} />
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedPsychologist(psychologist)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Detail
                      </button>

                      {psychologist.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleVerification(psychologist, 'verified')
                            }
                            className="rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                          >
                            Setujui
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleVerification(psychologist, 'rejected')
                            }
                            className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            Tolak
                          </button>
                        </>
                      )}

                      {psychologist.status === 'verified' && (
                        <button
                          type="button"
                          onClick={() => toggleAccount(psychologist)}
                          className="rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                        >
                          {psychologist.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {paginatedPsychologists.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-14 text-center">
                    <p className="font-semibold text-slate-600">
                      Psikolog tidak ditemukan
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
            {filteredPsychologists.length === 0
              ? 0
              : (currentPage - 1) * ITEMS_PER_PAGE + 1}
            {' - '}
            {Math.min(
              currentPage * ITEMS_PER_PAGE,
              filteredPsychologists.length
            )}
            {' dari '}
            {filteredPsychologists.length} psikolog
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

      {/* Detail Modal */}
      {selectedPsychologist && (
        <PsychologistModal
          title="Detail Psikolog"
          onClose={() => setSelectedPsychologist(null)}
        >
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-lg font-bold text-violet-700">
                {selectedPsychologist.name
                  .split(' ')
                  .slice(0, 2)
                  .map((word) => word[0])
                  .join('')
                  .replace(/[^A-Za-z]/g, '')
                  .slice(0, 2)}
              </div>
              <div>
                <h3 className="font-bold text-slate-800">
                  {selectedPsychologist.name}
                </h3>
                <p className="text-sm text-slate-500">
                  {selectedPsychologist.email}
                </p>
                <div className="mt-2">
                  <VerificationBadge status={selectedPsychologist.status} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                ['Nomor Telepon', selectedPsychologist.phone],
                ['Spesialisasi', selectedPsychologist.specialty],
                ['Pendidikan', selectedPsychologist.education],
                ['Pengalaman', `${selectedPsychologist.experience} tahun`],
                ['Nomor SIPP', selectedPsychologist.licenseNumber],
                ['Tanggal Bergabung', selectedPsychologist.joinedAt],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-800">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Tentang Psikolog</p>
              <p className="mt-2 text-sm leading-6 text-slate-700">
                {selectedPsychologist.bio}
              </p>
            </div>

            <div className="flex flex-wrap justify-between gap-3 border-t border-slate-100 pt-5">
              <div className="flex flex-wrap gap-2">
                {selectedPsychologist.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleVerification(selectedPsychologist, 'rejected')
                      }
                      className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Tolak
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleVerification(selectedPsychologist, 'verified')
                      }
                      className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      Setujui Verifikasi
                    </button>
                  </>
                )}

                {selectedPsychologist.status === 'verified' && (
                  <button
                    type="button"
                    onClick={() => toggleAccount(selectedPsychologist)}
                    className="rounded-xl border border-amber-200 px-4 py-2.5 text-sm font-semibold text-amber-700 hover:bg-amber-50"
                  >
                    {selectedPsychologist.isActive
                      ? 'Nonaktifkan Akun'
                      : 'Aktifkan Akun'}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedPsychologist(null)}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600"
              >
                Tutup
              </button>
            </div>
          </div>
        </PsychologistModal>
      )}
    </div>
  );
}