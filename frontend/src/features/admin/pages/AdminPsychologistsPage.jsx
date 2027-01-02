import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  PencilSimple,
  CheckCircle,
  XCircle,
  Bank,
  ShieldCheck,
} from '@phosphor-icons/react';
import { adminApi, catalogApi } from '../../../lib/humindApi';
import {
  PSYCHOLOGY_APPROACHES,
  COUNSELOR_APPROACHES,
} from '../../../data/specialties';
import { formatDateID, getInitials } from '../utils/adminFormat';

const ITEMS_PER_PAGE = 8;

const verificationConfig = {
  verified: { label: 'Terverifikasi', style: 'bg-emerald-50 text-emerald-700' },
  pending: { label: 'Menunggu Verifikasi', style: 'bg-amber-50 text-amber-700' },
  expired: { label: 'Izin Kedaluwarsa', style: 'bg-orange-50 text-orange-700' },
  suspended: { label: 'Ditangguhkan', style: 'bg-rose-50 text-rose-600' },
};

const METHOD_OPTIONS = [
  { value: 'chat', label: 'Chat' },
  { value: 'call', label: 'Voice Call' },
  { value: 'video', label: 'Video Call' },
];

const EMPTY_CREATE_FORM = {
  provider_type: 'psychologist',
  full_name_with_title: '',
  email: '',
  temporary_password: '',
  license_type: 'SIPP',
  sipp_number: '',
  sipp_expires_at: '',
  experience_range: '0-4',
  years_of_experience: 1,
  verification_status: 'verified',
  supported_methods: ['chat', 'call', 'video'],
  specialty_slugs: [],
  approach_slugs: [],
  bio_summary: '',
};

function extractPayoutAccount(raw) {
  if (!raw) return null;
  if (Array.isArray(raw)) return raw[0] || null;
  return raw;
}

function mapPractitionerRow(p) {
  const specs = (p.psychologist_specialties || [])
    .map((ps) => ps.specialties?.display_name)
    .filter(Boolean);
  const specSlugs = (p.psychologist_specialties || [])
    .map((ps) => ps.specialties?.slug)
    .filter(Boolean);
  const payoutAccount = extractPayoutAccount(p.psychologist_payout_accounts);

  return {
    id: p.id,
    name: p.full_name_with_title,
    email: p.profiles?.email || '-',
    providerType: p.provider_type || 'psychologist',
    clinicalRole:
      p.clinical_role ||
      (p.provider_type === 'counselor' ? 'Konselor Sebaya' : 'Psikolog'),
    licenseType: p.license_type || '',
    sippNumber: p.sipp_number || '',
    sippExpiresAt: p.sipp_expires_at || '',
    experienceRange: p.experience_range || '',
    yearsOfExperience: Number(p.years_of_experience || 0),
    specialty: specs.join(', ') || '-',
    specialtySlugs: specSlugs,
    methods: Array.isArray(p.supported_methods) ? p.supported_methods : ['chat', 'video'],
    status: p.verification_status || 'pending',
    isActive: Boolean(p.is_active),
    joinedAt: String(p.created_at || '').slice(0, 10) || '-',
    bio: p.bio_summary || '-',
    education: p.education || '-',
    payoutAccount,
  };
}

function VerificationBadge({ status }) {
  const cfg = verificationConfig[status] || {
    label: status || '-',
    style: 'bg-slate-100 text-slate-600',
  };
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${cfg.style}`}>
      {cfg.label}
    </span>
  );
}

function TierBadge({ providerType, experienceRange }) {
  if (providerType === 'counselor') {
    return (
      <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700">
        Konselor Sebaya
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
      Psikolog{experienceRange ? ` (${experienceRange} thn)` : ''}
    </span>
  );
}

function AccountBadge({ isActive }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
      }`}
    >
      {isActive ? 'Aktif' : 'Nonaktif'}
    </span>
  );
}

function ModalShell({ title, subtitle, onClose, maxWidth = 'max-w-2xl', children }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4"
      onClick={onClose}
    >
      <div
        className={`max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-2xl bg-white shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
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
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedId, setSelectedId] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);
  const [createError, setCreateError] = useState('');
  const [submittingCreate, setSubmittingCreate] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    full_name_with_title: '',
    sipp_number: '',
    sipp_expires_at: '',
    verification_status: 'verified',
    is_active: true,
  });
  const [editError, setEditError] = useState('');
  const [submittingEdit, setSubmittingEdit] = useState(false);

  const [busyId, setBusyId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [psyRes, specRes] = await Promise.all([
        adminApi.listPsychologists(),
        catalogApi.getSpecialties(),
      ]);
      const rows = Array.isArray(psyRes?.data) ? psyRes.data : [];
      setPsychologists(rows.map(mapPractitionerRow));
      setSpecialties(Array.isArray(specRes?.data) ? specRes.data : []);
    } catch (err) {
      setLoadError(err?.message || 'Gagal memuat daftar praktisi dari server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedPsychologist = useMemo(
    () => psychologists.find((p) => p.id === selectedId) || null,
    [psychologists, selectedId]
  );

  const filteredPsychologists = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return psychologists.filter((p) => {
      const matchesSearch =
        !keyword ||
        p.name.toLowerCase().includes(keyword) ||
        p.email.toLowerCase().includes(keyword) ||
        p.specialty.toLowerCase().includes(keyword) ||
        (p.sippNumber || '').toLowerCase().includes(keyword);
      const matchesTier = tierFilter === 'all' || p.providerType === tierFilter;
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      const matchesAccount =
        accountFilter === 'all' ||
        (accountFilter === 'active' && p.isActive) ||
        (accountFilter === 'inactive' && !p.isActive);
      return matchesSearch && matchesTier && matchesStatus && matchesAccount;
    });
  }, [psychologists, search, tierFilter, statusFilter, accountFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredPsychologists.length / ITEMS_PER_PAGE));
  const paginatedPsychologists = filteredPsychologists.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const verifiedCount = psychologists.filter((item) => item.status === 'verified').length;
  const pendingCount = psychologists.filter((item) => item.status === 'pending').length;
  const counselorCount = psychologists.filter((item) => item.providerType === 'counselor').length;
  const psychologistCount = psychologists.filter((item) => item.providerType === 'psychologist').length;

  const showToast = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((curr) => (curr?.message === message ? null : curr));
    }, 5000);
  };

  const resetFilters = () => {
    setSearch('');
    setTierFilter('all');
    setStatusFilter('all');
    setAccountFilter('all');
    setCurrentPage(1);
  };

  // --- Create practitioner ---
  const openCreateModal = () => {
    setCreateForm({
      ...EMPTY_CREATE_FORM,
      specialty_slugs: specialties[0]?.slug ? [specialties[0].slug] : [],
    });
    setCreateError('');
    setShowCreateModal(true);
  };

  const toggleCreateArrayItem = (field, value, maxLen = null) => {
    setCreateForm((prev) => {
      const list = prev[field] || [];
      if (list.includes(value)) {
        return { ...prev, [field]: list.filter((item) => item !== value) };
      }
      if (maxLen && list.length >= maxLen) {
        return prev;
      }
      return { ...prev, [field]: [...list, value] };
    });
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');

    const isCounselor = createForm.provider_type === 'counselor';
    if (createForm.full_name_with_title.trim().length < 3) {
      setCreateError('Nama lengkap dengan gelar minimal 3 karakter.');
      return;
    }
    if (!createForm.email.trim()) {
      setCreateError('Email wajib diisi.');
      return;
    }
    if (createForm.temporary_password.length < 8) {
      setCreateError('Password sementara minimal 8 karakter.');
      return;
    }
    if (!isCounselor && createForm.sipp_number.trim().length < 5) {
      setCreateError('Nomor izin SIPP/SIPPK/SILP wajib diisi (minimal 5 karakter) untuk Psikolog.');
      return;
    }
    if (createForm.specialty_slugs.length === 0) {
      setCreateError('Pilih minimal 1 spesialisasi.');
      return;
    }
    if (createForm.supported_methods.length === 0) {
      setCreateError('Pilih minimal 1 metode konseling.');
      return;
    }

    const payload = {
      email: createForm.email.trim().toLowerCase(),
      temporary_password: createForm.temporary_password,
      full_name_with_title: createForm.full_name_with_title.trim(),
      provider_type: createForm.provider_type,
      verification_status: createForm.verification_status,
      supported_methods: createForm.supported_methods,
      specialty_slugs: createForm.specialty_slugs,
      approach_slugs: createForm.approach_slugs.slice(0, 3),
      bio_summary: createForm.bio_summary.trim() || undefined,
      experience_range: isCounselor ? null : createForm.experience_range,
      license_type: isCounselor ? null : createForm.license_type,
      sipp_number: isCounselor ? null : createForm.sipp_number.trim(),
      sipp_expires_at: !isCounselor && createForm.sipp_expires_at ? createForm.sipp_expires_at : undefined,
      years_of_experience: isCounselor ? 0 : Number(createForm.years_of_experience || 0),
    };

    setSubmittingCreate(true);
    try {
      await adminApi.createPsychologist(payload);
      setShowCreateModal(false);
      showToast('success', `Akun praktisi ${payload.full_name_with_title} berhasil dibuat.`);
      await loadData();
    } catch (err) {
      setCreateError(err?.message || 'Gagal menambahkan praktisi baru.');
    } finally {
      setSubmittingCreate(false);
    }
  };

  // --- Verification / toggle active ---
  const handleVerification = async (p, nextStatus) => {
    const labelMap = {
      verified: 'menyetujui verifikasi',
      suspended: 'menangguhkan',
      pending: 'mengembalikan ke pending',
    };
    if (!window.confirm(`Apakah kamu yakin ingin ${labelMap[nextStatus] || nextStatus} ${p.name}?`)) {
      return;
    }
    setBusyId(p.id);
    try {
      await adminApi.verifyPsychologist(p.id, {
        verification_status: nextStatus,
        is_active: nextStatus === 'verified',
      });
      await loadData();
      showToast('success', `Status verifikasi ${p.name} diperbarui.`);
    } catch (err) {
      showToast('error', err?.message || 'Gagal memperbarui status verifikasi.');
    } finally {
      setBusyId(null);
    }
  };

  const toggleAccount = async (p) => {
    if (p.status !== 'verified' && !p.isActive) {
      showToast('error', 'Akun hanya dapat diaktifkan setelah praktisi terverifikasi.');
      return;
    }
    const nextActive = !p.isActive;
    setBusyId(p.id);
    try {
      await adminApi.verifyPsychologist(p.id, {
        verification_status: p.status,
        is_active: nextActive,
      });
      setPsychologists((prev) =>
        prev.map((item) => (item.id === p.id ? { ...item, isActive: nextActive } : item))
      );
      showToast(
        'success',
        `Akun ${p.name} berhasil ${nextActive ? 'diaktifkan' : 'dinonaktifkan'}.`
      );
    } catch (err) {
      showToast('error', err?.message || 'Gagal mengubah status aktif akun.');
    } finally {
      setBusyId(null);
    }
  };

  // --- Edit modal ---
  const openEditModal = (p) => {
    setEditTarget(p);
    setEditForm({
      full_name_with_title: p.name || '',
      sipp_number: p.sippNumber || '',
      sipp_expires_at: p.sippExpiresAt || '',
      verification_status: p.status || 'pending',
      is_active: p.isActive,
    });
    setEditError('');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setEditError('');

    const payload = {
      verification_status: editForm.verification_status,
      is_active: Boolean(editForm.is_active),
      full_name_with_title: editForm.full_name_with_title.trim(),
    };

    if (editTarget.providerType !== 'counselor') {
      if (editForm.sipp_number.trim()) {
        payload.sipp_number = editForm.sipp_number.trim();
      }
      if (editForm.sipp_expires_at) {
        payload.sipp_expires_at = editForm.sipp_expires_at;
      }
    }

    setSubmittingEdit(true);
    try {
      await adminApi.verifyPsychologist(editTarget.id, payload);
      setEditTarget(null);
      await loadData();
      showToast('success', `Data ${payload.full_name_with_title} berhasil diperbarui.`);
    } catch (err) {
      setEditError(err?.message || 'Gagal menyimpan perubahan data praktisi.');
    } finally {
      setSubmittingEdit(false);
    }
  };

  // --- Verify payout account ---
  const handleVerifyPayoutAccount = async (p, verified) => {
    setBusyId(`payout-${p.id}`);
    try {
      await adminApi.verifyPayoutAccount(p.id, { verified });
      setPsychologists((prev) =>
        prev.map((item) =>
          item.id === p.id && item.payoutAccount
            ? { ...item, payoutAccount: { ...item.payoutAccount, verified } }
            : item
        )
      );
      showToast(
        'success',
        `Rekening bank ${p.name} ${verified ? 'telah diverifikasi' : 'dibatalkan verifikasinya'}.`
      );
    } catch (err) {
      showToast('error', err?.message || 'Gagal memperbarui verifikasi rekening bank.');
    } finally {
      setBusyId(null);
    }
  };

  const activeApproachOptions =
    createForm.provider_type === 'counselor'
      ? COUNSELOR_APPROACHES
      : PSYCHOLOGY_APPROACHES;

  return (
    <div className="space-y-7">
      {/* Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-humind-neutral-500">Administration / Praktisi</p>
          <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
            Manajemen Praktisi
          </h1>
          <p className="mt-1 text-sm text-humind-neutral-500">
            Kelola akun Psikolog (0–4 & 5+ tahun), Konselor Sebaya, izin SIPP, dan verifikasi rekening bank.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-humind-cobalt px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
        >
          <Plus size={18} weight="bold" />
          Tambah Praktisi Baru
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {feedback.type === 'error' ? <XCircle size={18} /> : <CheckCircle size={18} />}
          <span>{feedback.message}</span>
        </div>
      )}

      {loadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {loadError}
        </div>
      )}

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Praktisi', value: psychologists.length, desc: 'Psikolog & Konselor Sebaya' },
          { label: 'Psikolog', value: psychologistCount, desc: 'Memiliki izin SIPP/SIPPK/SILP' },
          { label: 'Konselor Sebaya', value: counselorCount, desc: 'Pendampingan awal & suportif' },
          { label: 'Terverifikasi', value: verifiedCount, desc: `${pendingCount} menunggu verifikasi` },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-humind-neutral-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-humind-neutral-500">{item.label}</p>
            <p className="mt-2 text-3xl font-bold text-humind-ink">{item.value}</p>
            <p className="mt-1 text-xs text-humind-neutral-400">{item.desc}</p>
          </div>
        ))}
      </section>

      {/* Pending verification notice */}
      {pendingCount > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="text-sm font-bold text-amber-800">
              Ada {pendingCount} praktisi menunggu verifikasi
            </p>
            <p className="mt-1 text-xs text-amber-700">
              Periksa informasi profesional dan izin praktik sebelum menyetujui.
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
          <h2 className="text-lg font-bold text-humind-ink">Daftar Praktisi</h2>
          <p className="mt-1 text-sm text-humind-neutral-500">
            Cari, filter tier, kelola status aktif, dan verifikasi rekening bank praktisi.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama, email, SIPP, spesialisasi..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-humind-cobalt focus:ring-2 focus:ring-blue-100"
            />

            <select
              value={tierFilter}
              onChange={(e) => {
                setTierFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-humind-cobalt"
            >
              <option value="all">Semua Tier</option>
              <option value="psychologist">Psikolog</option>
              <option value="counselor">Konselor Sebaya</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-humind-cobalt"
            >
              <option value="all">Semua Verifikasi</option>
              <option value="verified">Terverifikasi</option>
              <option value="pending">Menunggu Verifikasi</option>
              <option value="expired">Izin Kedaluwarsa</option>
              <option value="suspended">Ditangguhkan</option>
            </select>

            <select
              value={accountFilter}
              onChange={(e) => {
                setAccountFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-humind-cobalt"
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
          <table className="w-full min-w-[1050px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th className="px-6 py-4 font-semibold">Praktisi</th>
                <th className="px-6 py-4 font-semibold">Izin / Spesialisasi</th>
                <th className="px-6 py-4 font-semibold">Rekening Bank</th>
                <th className="px-6 py-4 font-semibold">Verifikasi</th>
                <th className="px-6 py-4 font-semibold">Status Akun</th>
                <th className="px-6 py-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-sm text-slate-400">
                    Memuat data praktisi...
                  </td>
                </tr>
              )}

              {!loading &&
                paginatedPsychologists.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                            p.providerType === 'counselor'
                              ? 'bg-teal-50 text-teal-700'
                              : 'bg-indigo-50 text-indigo-700'
                          }`}
                        >
                          {getInitials(p.name)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{p.name}</p>
                          <p className="text-xs text-slate-500">{p.email}</p>
                          <div className="mt-1">
                            <TierBadge
                              providerType={p.providerType}
                              experienceRange={p.experienceRange}
                            />
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-xs font-semibold text-slate-700">
                        {p.providerType === 'counselor'
                          ? 'Tanpa SIPP (Non-klinis)'
                          : p.sippNumber
                            ? `${p.licenseType || 'SIPP'}: ${p.sippNumber}`
                            : '-'}
                      </p>
                      <p className="mt-1 max-w-[220px] truncate text-xs text-slate-500" title={p.specialty}>
                        {p.specialty}
                      </p>
                    </td>

                    <td className="px-6 py-4">
                      {p.payoutAccount ? (
                        <div>
                          <p className="text-xs font-semibold text-slate-700">
                            {p.payoutAccount.bank_name} · ****{p.payoutAccount.account_number_last4}
                          </p>
                          <span
                            className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              p.payoutAccount.verified
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {p.payoutAccount.verified ? 'Terverifikasi' : 'Belum Diverifikasi'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Belum didaftarkan</span>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <VerificationBadge status={p.status} />
                    </td>

                    <td className="px-6 py-4">
                      <AccountBadge isActive={p.isActive} />
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedId(p.id)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          Detail
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                        >
                          Edit
                        </button>

                        {p.status === 'pending' && (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => handleVerification(p, 'verified')}
                            className="rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                          >
                            Setujui
                          </button>
                        )}

                        {p.status === 'verified' && (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => toggleAccount(p)}
                            className="rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                          >
                            {p.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

              {!loading && paginatedPsychologists.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-14 text-center">
                    <p className="font-semibold text-slate-600">Praktisi tidak ditemukan</p>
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
            {Math.min(currentPage * ITEMS_PER_PAGE, filteredPsychologists.length)}
            {' dari '}
            {filteredPsychologists.length} praktisi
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
        <ModalShell
          title="Detail Praktisi"
          subtitle={selectedPsychologist.email}
          onClose={() => setSelectedId(null)}
        >
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-bold ${
                  selectedPsychologist.providerType === 'counselor'
                    ? 'bg-teal-50 text-teal-700'
                    : 'bg-indigo-50 text-indigo-700'
                }`}
              >
                {getInitials(selectedPsychologist.name)}
              </div>
              <div>
                <h3 className="font-bold text-slate-800">{selectedPsychologist.name}</h3>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <TierBadge
                    providerType={selectedPsychologist.providerType}
                    experienceRange={selectedPsychologist.experienceRange}
                  />
                  <VerificationBadge status={selectedPsychologist.status} />
                  <AccountBadge isActive={selectedPsychologist.isActive} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                ['Spesialisasi', selectedPsychologist.specialty],
                [
                  'Pengalaman',
                  selectedPsychologist.providerType === 'counselor'
                    ? 'Non-klinis (Konselor Sebaya)'
                    : `${selectedPsychologist.experienceRange || '-'} (${selectedPsychologist.yearsOfExperience} thn)`,
                ],
                [
                  'Nomor Izin (SIPP)',
                  selectedPsychologist.providerType === 'counselor'
                    ? 'Tidak diperlukan'
                    : selectedPsychologist.sippNumber
                      ? `${selectedPsychologist.licenseType || 'SIPP'}: ${selectedPsychologist.sippNumber}`
                      : '-',
                ],
                [
                  'Masa Berlaku Izin',
                  selectedPsychologist.providerType === 'counselor'
                    ? '-'
                    : formatDateID(selectedPsychologist.sippExpiresAt),
                ],
                ['Metode Aktif', selectedPsychologist.methods.join(', ')],
                ['Tanggal Bergabung', formatDateID(selectedPsychologist.joinedAt)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-1.5 text-sm font-semibold text-slate-800">{value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Ringkasan Profil</p>
              <p className="mt-1.5 text-sm leading-6 text-slate-700">
                {selectedPsychologist.bio}
              </p>
            </div>

            {/* Verifikasi Rekening Bank */}
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-humind-primary-50 text-humind-cobalt">
                    <Bank size={20} weight="duotone" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Rekening Bank Pencairan</p>
                    {selectedPsychologist.payoutAccount ? (
                      <>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {selectedPsychologist.payoutAccount.bank_name} — ****
                          {selectedPsychologist.payoutAccount.account_number_last4} (a.n.{' '}
                          {selectedPsychologist.payoutAccount.account_holder_name})
                        </p>
                        <span
                          className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            selectedPsychologist.payoutAccount.verified
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          <ShieldCheck size={13} />
                          {selectedPsychologist.payoutAccount.verified
                            ? 'Rekening Terverifikasi'
                            : 'Menunggu Verifikasi'}
                        </span>
                      </>
                    ) : (
                      <p className="mt-0.5 text-xs text-slate-400">
                        Praktisi belum mendaftarkan rekening bank pencairan.
                      </p>
                    )}
                  </div>
                </div>

                {selectedPsychologist.payoutAccount && (
                  <button
                    type="button"
                    disabled={busyId === `payout-${selectedPsychologist.id}`}
                    onClick={() =>
                      handleVerifyPayoutAccount(
                        selectedPsychologist,
                        !selectedPsychologist.payoutAccount.verified
                      )
                    }
                    className={`rounded-xl px-4 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                      selectedPsychologist.payoutAccount.verified
                        ? 'border border-rose-200 text-rose-600 hover:bg-rose-50'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    {selectedPsychologist.payoutAccount.verified
                      ? 'Batalkan Verifikasi'
                      : 'Verifikasi Rekening'}
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-3 border-t border-slate-100 pt-5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedPsychologist;
                    setSelectedId(null);
                    openEditModal(target);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                >
                  <PencilSimple size={16} />
                  Edit / SIPP
                </button>

                {selectedPsychologist.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === selectedPsychologist.id}
                      onClick={() => handleVerification(selectedPsychologist, 'suspended')}
                      className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Tolak / Suspend
                    </button>
                    <button
                      type="button"
                      disabled={busyId === selectedPsychologist.id}
                      onClick={() => handleVerification(selectedPsychologist, 'verified')}
                      className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      Setujui Verifikasi
                    </button>
                  </>
                )}

                {selectedPsychologist.status === 'verified' && (
                  <button
                    type="button"
                    disabled={busyId === selectedPsychologist.id}
                    onClick={() => toggleAccount(selectedPsychologist)}
                    className="rounded-xl border border-amber-200 px-4 py-2.5 text-sm font-semibold text-amber-700 hover:bg-amber-50"
                  >
                    {selectedPsychologist.isActive ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Tutup
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* Create Practitioner Modal */}
      {showCreateModal && (
        <ModalShell
          title="Tambah Praktisi Baru"
          subtitle="Buat akun login Supabase Auth & profil praktisi sekaligus."
          onClose={() => setShowCreateModal(false)}
          maxWidth="max-w-3xl"
        >
          <form onSubmit={handleCreateSubmit} className="space-y-5">
            {createError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {createError}
              </div>
            )}

            {/* Tier selector */}
            <div>
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Jenis Praktisi *
              </span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    value: 'psychologist',
                    title: 'Psikolog',
                    desc: 'Wajib SIPP/SIPPK/SILP & kategori pengalaman 0–4 / 5+ thn.',
                  },
                  {
                    value: 'counselor',
                    title: 'Konselor Sebaya',
                    desc: 'Pendampingan awal non-klinis, tanpa izin SIPP.',
                  },
                ].map((opt) => {
                  const selected = createForm.provider_type === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setCreateForm((prev) => ({
                          ...prev,
                          provider_type: opt.value,
                          approach_slugs: [],
                        }))
                      }
                      className={`rounded-xl border p-4 text-left transition ${
                        selected
                          ? 'border-humind-cobalt bg-humind-primary-50/60 ring-2 ring-blue-100'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-sm font-bold text-slate-800">{opt.title}</p>
                      <p className="mt-1 text-xs text-slate-500">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Nama Lengkap & Gelar *
                </span>
                <input
                  required
                  value={createForm.full_name_with_title}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, full_name_with_title: e.target.value })
                  }
                  placeholder={
                    createForm.provider_type === 'counselor'
                      ? 'Contoh: Raka Pratama, S.Pd.'
                      : 'Contoh: Dimas Pratama, M.Psi., Psikolog'
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">Email Login *</span>
                <input
                  required
                  type="email"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  placeholder="nama.praktisi@domain.com"
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Password Sementara *
                </span>
                <input
                  required
                  type="password"
                  minLength={8}
                  value={createForm.temporary_password}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, temporary_password: e.target.value })
                  }
                  placeholder="Minimal 8 karakter"
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                />
              </label>
            </div>

            {/* License & experience (only for psychologist) */}
            {createForm.provider_type === 'psychologist' && (
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Jenis Izin *
                  </span>
                  <select
                    value={createForm.license_type}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, license_type: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                  >
                    <option value="SIPP">SIPP</option>
                    <option value="SIPPK">SIPPK</option>
                    <option value="SILP">SILP</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Nomor Izin (SIPP) *
                  </span>
                  <input
                    required
                    value={createForm.sipp_number}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, sipp_number: e.target.value })
                    }
                    placeholder="SIPP-2026-0002"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Masa Berlaku Izin
                  </span>
                  <input
                    type="date"
                    value={createForm.sipp_expires_at}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, sipp_expires_at: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Tier Pengalaman *
                    </span>
                    <select
                      value={createForm.experience_range}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, experience_range: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                    >
                      <option value="0-4">0–4 tahun</option>
                      <option value="5+">5+ tahun</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Lama (thn)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={createForm.years_of_experience}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          years_of_experience: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Status & methods */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Status Verifikasi Awal
                </span>
                <select
                  value={createForm.verification_status}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, verification_status: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                >
                  <option value="verified">Langsung Terverifikasi</option>
                  <option value="pending">Menunggu Verifikasi (Pending)</option>
                </select>
              </label>

              <div>
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Metode Konseling *
                </span>
                <div className="flex flex-wrap gap-2 pt-1">
                  {METHOD_OPTIONS.map((m) => {
                    const checked = createForm.supported_methods.includes(m.value);
                    return (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => toggleCreateArrayItem('supported_methods', m.value)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          checked
                            ? 'border-humind-cobalt bg-humind-cobalt text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Specialties */}
            <div>
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                Spesialisasi Topik * (min. 1)
              </span>
              <div className="flex flex-wrap gap-2">
                {specialties.map((spec) => {
                  const checked = createForm.specialty_slugs.includes(spec.slug);
                  return (
                    <button
                      key={spec.slug}
                      type="button"
                      onClick={() => toggleCreateArrayItem('specialty_slugs', spec.slug)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                        checked
                          ? 'border-humind-cobalt bg-humind-primary-50 text-humind-cobalt'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {spec.short_label || spec.display_name}
                    </button>
                  );
                })}
                {specialties.length === 0 && (
                  <p className="text-xs text-slate-400">
                    Daftar spesialisasi belum tersedia. Tambahkan di menu Katalog & Tarif.
                  </p>
                )}
              </div>
            </div>

            {/* Approaches */}
            <div>
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                Pendekatan (opsional, maks. 3)
              </span>
              <div className="flex flex-wrap gap-2">
                {activeApproachOptions.map((ap) => {
                  const checked = createForm.approach_slugs.includes(ap.slug);
                  const disabled = !checked && createForm.approach_slugs.length >= 3;
                  return (
                    <button
                      key={ap.slug}
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleCreateArrayItem('approach_slugs', ap.slug, 3)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-40 ${
                        checked
                          ? 'border-teal-600 bg-teal-50 text-teal-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {ap.short_label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bio */}
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                Ringkasan Profil
              </span>
              <textarea
                rows={3}
                value={createForm.bio_summary}
                onChange={(e) =>
                  setCreateForm({ ...createForm, bio_summary: e.target.value })
                }
                placeholder="Fokus pendampingan praktisi..."
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
              />
            </label>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingCreate}
                className="rounded-xl bg-humind-cobalt px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {submittingCreate ? 'Menyimpan...' : 'Buat Akun Praktisi'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Edit Modal */}
      {editTarget && (
        <ModalShell
          title="Edit Praktisi / SIPP"
          subtitle={editTarget.email}
          onClose={() => setEditTarget(null)}
          maxWidth="max-w-lg"
        >
          <form onSubmit={handleEditSubmit} className="space-y-4">
            {editError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {editError}
              </div>
            )}

            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                Nama Lengkap & Gelar
              </span>
              <input
                required
                minLength={3}
                value={editForm.full_name_with_title}
                onChange={(e) =>
                  setEditForm({ ...editForm, full_name_with_title: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
              />
            </label>

            {editTarget.providerType !== 'counselor' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Nomor SIPP
                  </span>
                  <input
                    value={editForm.sipp_number}
                    onChange={(e) =>
                      setEditForm({ ...editForm, sipp_number: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Masa Berlaku Izin
                  </span>
                  <input
                    type="date"
                    value={editForm.sipp_expires_at}
                    onChange={(e) =>
                      setEditForm({ ...editForm, sipp_expires_at: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Status Verifikasi
                </span>
                <select
                  value={editForm.verification_status}
                  onChange={(e) =>
                    setEditForm({ ...editForm, verification_status: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                >
                  <option value="pending">Menunggu Verifikasi</option>
                  <option value="verified">Terverifikasi</option>
                  <option value="expired">Izin Kedaluwarsa</option>
                  <option value="suspended">Ditangguhkan</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Status Akun
                </span>
                <select
                  value={editForm.is_active ? 'active' : 'inactive'}
                  onChange={(e) =>
                    setEditForm({ ...editForm, is_active: e.target.value === 'active' })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                >
                  <option value="active">Aktif</option>
                  <option value="inactive">Nonaktif</option>
                </select>
              </label>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingEdit}
                className="rounded-xl bg-humind-cobalt px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {submittingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
}
