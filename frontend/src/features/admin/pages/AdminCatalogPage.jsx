import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  PencilSimple,
  Trash,
  CheckCircle,
  XCircle,
} from '@phosphor-icons/react';
import { adminApi, catalogApi } from '../../../lib/humindApi';
import { formatCurrencyIDR } from '../utils/adminFormat';

const TIER_LABELS = {
  counselor: 'Konselor Sebaya',
  psychologist: 'Psikolog (0–4 Tahun)',
  psychologist_experienced: 'Psikolog (5+ Tahun)',
};

const METHOD_LABELS = {
  chat: 'Chat',
  call: 'Voice Call',
  video: 'Video Call',
};

const EMPTY_SPEC_FORM = {
  slug: '',
  tag: '',
  display_name: '',
  short_label: '',
  description: '',
};

const EMPTY_PKG_CREATE_FORM = {
  pricing_tier: 'psychologist',
  counseling_method: 'chat',
  session_count: 1,
  original_price_idr: 179000,
  discount_percentage: 0,
  is_active: true,
};

function ModalShell({ title, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-800">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-slate-100"
          >
            ×
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export default function AdminCatalogPage() {
  const [activeTab, setActiveTab] = useState('specialties'); // 'specialties' | 'packages'
  const [specialties, setSpecialties] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Specialty modal
  const [specModalOpen, setSpecModalOpen] = useState(false);
  const [editingSpec, setEditingSpec] = useState(null);
  const [specForm, setSpecForm] = useState(EMPTY_SPEC_FORM);
  const [specSubmitting, setSpecSubmitting] = useState(false);

  // Package modal
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState(null);
  const [pkgForm, setPkgForm] = useState(EMPTY_PKG_CREATE_FORM);
  const [pkgSubmitting, setPkgSubmitting] = useState(false);

  const showToast = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((curr) => (curr?.message === message ? null : curr));
    }, 5000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [specRes, pkgRes] = await Promise.all([
        catalogApi.getSpecialties(),
        catalogApi.getPackages(),
      ]);
      setSpecialties(Array.isArray(specRes?.data) ? specRes.data : []);
      setPackages(Array.isArray(pkgRes?.data) ? pkgRes.data : []);
    } catch (err) {
      setError(err?.message || 'Gagal memuat katalog spesialisasi & paket tarif.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // --- Specialty handlers ---
  const openCreateSpec = () => {
    setEditingSpec(null);
    setSpecForm(EMPTY_SPEC_FORM);
    setSpecModalOpen(true);
  };

  const openEditSpec = (spec) => {
    setEditingSpec(spec);
    setSpecForm({
      slug: spec.slug || '',
      tag: spec.tag || '',
      display_name: spec.display_name || '',
      short_label: spec.short_label || '',
      description: spec.description || '',
    });
    setSpecModalOpen(true);
  };

  const handleSaveSpec = async (e) => {
    e.preventDefault();
    const payload = {
      slug: specForm.slug.trim().toLowerCase(),
      tag: specForm.tag.trim() || undefined,
      display_name: specForm.display_name.trim(),
      short_label: specForm.short_label.trim(),
      description: specForm.description.trim() || undefined,
    };

    setSpecSubmitting(true);
    try {
      if (editingSpec) {
        await adminApi.updateSpecialty(editingSpec.id, payload);
        showToast('success', `Spesialisasi "${payload.display_name}" diperbarui.`);
      } else {
        await adminApi.createSpecialty(payload);
        showToast('success', `Spesialisasi "${payload.display_name}" ditambahkan.`);
      }
      setSpecModalOpen(false);
      await loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan spesialisasi.');
    } finally {
      setSpecSubmitting(false);
    }
  };

  const handleDeleteSpec = async (spec) => {
    if (
      !window.confirm(
        `Yakin ingin menghapus spesialisasi "${spec.display_name}"? Pastikan tidak sedang dipakai praktisi.`
      )
    ) {
      return;
    }
    try {
      await adminApi.deleteSpecialty(spec.id);
      showToast('success', `Spesialisasi "${spec.display_name}" dihapus.`);
      await loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menghapus spesialisasi.');
    }
  };

  // --- Package handlers ---
  const groupedPackages = useMemo(() => {
    const groups = {
      counselor: [],
      psychologist: [],
      psychologist_experienced: [],
    };
    packages.forEach((pkg) => {
      const tier = pkg.pricing_tier || 'psychologist';
      if (!groups[tier]) groups[tier] = [];
      groups[tier].push(pkg);
    });
    Object.values(groups).forEach((list) =>
      list.sort((a, b) => {
        if (a.counseling_method !== b.counseling_method) {
          return String(a.counseling_method).localeCompare(String(b.counseling_method));
        }
        return Number(a.session_count) - Number(b.session_count);
      })
    );
    return groups;
  }, [packages]);

  const openCreatePkg = () => {
    setEditingPkg(null);
    setPkgForm(EMPTY_PKG_CREATE_FORM);
    setPkgModalOpen(true);
  };

  const openEditPkg = (pkg) => {
    setEditingPkg(pkg);
    setPkgForm({
      pricing_tier: pkg.pricing_tier || 'psychologist',
      counseling_method: pkg.counseling_method || 'chat',
      session_count: Number(pkg.session_count || 1),
      original_price_idr: Number(pkg.original_price_idr || 0),
      discount_percentage: Number(pkg.discount_percentage || 0),
      is_active: Boolean(pkg.is_active),
    });
    setPkgModalOpen(true);
  };

  const handleSavePkg = async (e) => {
    e.preventDefault();
    setPkgSubmitting(true);
    try {
      if (editingPkg) {
        await adminApi.updatePackage(editingPkg.id, {
          original_price_idr: Number(pkgForm.original_price_idr),
          discount_percentage: Number(pkgForm.discount_percentage),
          is_active: Boolean(pkgForm.is_active),
        });
        showToast('success', 'Paket tarif berhasil diperbarui.');
      } else {
        const tier = pkgForm.pricing_tier;
        const provider_type = tier === 'counselor' ? 'counselor' : 'psychologist';
        const experience_range =
          tier === 'counselor'
            ? null
            : tier === 'psychologist_experienced'
              ? '5+'
              : '0-4';

        await adminApi.createPackage({
          pricing_tier: tier,
          provider_type,
          experience_range,
          counseling_method: pkgForm.counseling_method,
          session_count: Number(pkgForm.session_count),
          original_price_idr: Number(pkgForm.original_price_idr),
          discount_percentage: Number(pkgForm.discount_percentage),
          is_active: Boolean(pkgForm.is_active),
        });
        showToast('success', 'Paket tarif baru berhasil ditambahkan.');
      }
      setPkgModalOpen(false);
      await loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan paket tarif.');
    } finally {
      setPkgSubmitting(false);
    }
  };

  const handleTogglePkgActive = async (pkg) => {
    try {
      await adminApi.updatePackage(pkg.id, { is_active: !pkg.is_active });
      showToast(
        'success',
        `Paket ${METHOD_LABELS[pkg.counseling_method] || pkg.counseling_method} ${pkg.session_count} sesi ${!pkg.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`
      );
      await loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal mengubah status paket.');
    }
  };

  const previewFinalPrice = Math.round(
    Number(pkgForm.original_price_idr || 0) *
      (1 - Number(pkgForm.discount_percentage || 0) / 100)
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-humind-neutral-500">Administration / Katalog & Tarif</p>
          <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
            Master Spesialisasi & Paket Tarif
          </h1>
          <p className="mt-1 text-sm text-humind-neutral-500">
            Kelola kategori topik masalah mahasiswa dan konfigurasi 27 paket tarif flat Humind.
          </p>
        </div>

        <button
          type="button"
          onClick={activeTab === 'specialties' ? openCreateSpec : openCreatePkg}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-humind-cobalt px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
        >
          <Plus size={18} weight="bold" />
          {activeTab === 'specialties' ? 'Tambah Spesialisasi' : 'Tambah Paket'}
        </button>
      </div>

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

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-humind-neutral-200 bg-white p-1 shadow-sm">
        {[
          { id: 'specialties', label: `Spesialisasi (${specialties.length})` },
          { id: 'packages', label: `Paket Tarif (${packages.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.id
                ? 'bg-humind-cobalt text-white'
                : 'text-humind-neutral-600 hover:text-humind-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="rounded-2xl border border-humind-neutral-200 bg-white p-12 text-center text-sm text-slate-400">
          Memuat data katalog...
        </div>
      ) : activeTab === 'specialties' ? (
        <section className="overflow-hidden rounded-2xl border border-humind-neutral-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-6 py-4 font-semibold">Tag / Slug</th>
                  <th className="px-6 py-4 font-semibold">Nama Tampilan</th>
                  <th className="px-6 py-4 font-semibold">Deskripsi</th>
                  <th className="px-6 py-4 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {specialties.map((spec) => (
                  <tr key={spec.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      {spec.tag && (
                        <span className="inline-flex rounded-full bg-humind-primary-50 px-2.5 py-0.5 text-[11px] font-bold text-humind-cobalt">
                          {spec.tag}
                        </span>
                      )}
                      <p className="mt-1 font-mono text-xs text-slate-500">{spec.slug}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-slate-800">{spec.display_name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Label singkat: {spec.short_label}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs leading-5 text-slate-600">
                      <p className="max-w-md">{spec.description || '-'}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditSpec(spec)}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                        >
                          <PencilSimple size={14} />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSpec(spec)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          <Trash size={14} />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {specialties.length === 0 && (
                  <tr>
                    <td colSpan="4" className="px-6 py-12 text-center text-sm text-slate-400">
                      Belum ada spesialisasi terdaftar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedPackages).map(([tier, items]) => (
            <section
              key={tier}
              className="overflow-hidden rounded-2xl border border-humind-neutral-200 bg-white shadow-sm"
            >
              <div className="border-b border-humind-neutral-100 bg-slate-50/70 px-6 py-4">
                <h2 className="text-base font-bold text-humind-ink">
                  {TIER_LABELS[tier] || tier}
                </h2>
                <p className="mt-0.5 text-xs text-humind-neutral-500">
                  {items.length} paket konfigurasi
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left">
                  <thead className="bg-white">
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                      <th className="px-6 py-3 font-semibold">Metode</th>
                      <th className="px-6 py-3 font-semibold">Jumlah Sesi</th>
                      <th className="px-6 py-3 font-semibold">Harga Normal</th>
                      <th className="px-6 py-3 font-semibold">Diskon</th>
                      <th className="px-6 py-3 font-semibold">Harga Final</th>
                      <th className="px-6 py-3 font-semibold">Status</th>
                      <th className="px-6 py-3 text-right font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((pkg) => (
                      <tr key={pkg.id} className="hover:bg-slate-50/60">
                        <td className="px-6 py-3.5 text-sm font-semibold text-slate-800">
                          {METHOD_LABELS[pkg.counseling_method] || pkg.counseling_method}
                        </td>
                        <td className="px-6 py-3.5 text-sm text-slate-600">
                          {pkg.session_count} sesi (50 mnt)
                        </td>
                        <td className="px-6 py-3.5 text-sm text-slate-600">
                          {formatCurrencyIDR(pkg.original_price_idr)}
                        </td>
                        <td className="px-6 py-3.5 text-sm font-semibold text-emerald-700">
                          {pkg.discount_percentage}%
                        </td>
                        <td className="px-6 py-3.5 text-sm font-bold text-humind-ink">
                          {formatCurrencyIDR(pkg.final_price_idr)}
                        </td>
                        <td className="px-6 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                              pkg.is_active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {pkg.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="px-6 py-3.5">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditPkg(pkg)}
                              className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTogglePkgActive(pkg)}
                              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              {pkg.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {items.length === 0 && (
                      <tr>
                        <td colSpan="7" className="px-6 py-8 text-center text-xs text-slate-400">
                          Belum ada paket pada tier ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Specialty Create/Edit Modal */}
      {specModalOpen && (
        <ModalShell
          title={editingSpec ? 'Edit Spesialisasi' : 'Tambah Spesialisasi'}
          onClose={() => setSpecModalOpen(false)}
        >
          <form onSubmit={handleSaveSpec} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Slug *
                </span>
                <input
                  required
                  pattern="[a-z0-9-]+"
                  value={specForm.slug}
                  onChange={(e) =>
                    setSpecForm({ ...specForm, slug: e.target.value.toLowerCase() })
                  }
                  placeholder="manajemen-stres"
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">Tag</span>
                <input
                  value={specForm.tag}
                  onChange={(e) => setSpecForm({ ...specForm, tag: e.target.value })}
                  placeholder="TOPIK 07"
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                Nama Tampilan *
              </span>
              <input
                required
                minLength={2}
                value={specForm.display_name}
                onChange={(e) => setSpecForm({ ...specForm, display_name: e.target.value })}
                placeholder="Manajemen Stres Kuliah"
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                Label Singkat *
              </span>
              <input
                required
                minLength={2}
                value={specForm.short_label}
                onChange={(e) => setSpecForm({ ...specForm, short_label: e.target.value })}
                placeholder="Stres Kuliah"
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                Deskripsi
              </span>
              <textarea
                rows={3}
                value={specForm.description}
                onChange={(e) => setSpecForm({ ...specForm, description: e.target.value })}
                placeholder="Penjelasan singkat mengenai topik masalah..."
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
              />
            </label>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setSpecModalOpen(false)}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={specSubmitting}
                className="rounded-xl bg-humind-cobalt px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {specSubmitting ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Package Create/Edit Modal */}
      {pkgModalOpen && (
        <ModalShell
          title={editingPkg ? 'Edit Paket Tarif' : 'Tambah Paket Tarif'}
          onClose={() => setPkgModalOpen(false)}
        >
          <form onSubmit={handleSavePkg} className="space-y-4">
            {!editingPkg && (
              <>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Pricing Tier
                  </span>
                  <select
                    value={pkgForm.pricing_tier}
                    onChange={(e) => setPkgForm({ ...pkgForm, pricing_tier: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                  >
                    <option value="counselor">Konselor Sebaya</option>
                    <option value="psychologist">Psikolog (0–4 Tahun)</option>
                    <option value="psychologist_experienced">Psikolog (5+ Tahun)</option>
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-4">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Metode
                    </span>
                    <select
                      value={pkgForm.counseling_method}
                      onChange={(e) =>
                        setPkgForm({ ...pkgForm, counseling_method: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                    >
                      <option value="chat">Chat</option>
                      <option value="call">Voice Call</option>
                      <option value="video">Video Call</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Jumlah Sesi
                    </span>
                    <select
                      value={pkgForm.session_count}
                      onChange={(e) =>
                        setPkgForm({ ...pkgForm, session_count: Number(e.target.value) })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                    >
                      <option value={1}>1 Sesi</option>
                      <option value={2}>2 Sesi</option>
                      <option value={4}>4 Sesi</option>
                    </select>
                  </label>
                </div>
              </>
            )}

            {editingPkg && (
              <div className="rounded-xl bg-slate-50 p-3.5 text-sm">
                <p className="font-bold text-slate-800">
                  {TIER_LABELS[editingPkg.pricing_tier] || editingPkg.pricing_tier}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {METHOD_LABELS[editingPkg.counseling_method] || editingPkg.counseling_method} ·{' '}
                  {editingPkg.session_count} sesi (50 menit)
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Harga Normal (IDR)
                </span>
                <input
                  required
                  type="number"
                  min={0}
                  step={1000}
                  value={pkgForm.original_price_idr}
                  onChange={(e) =>
                    setPkgForm({ ...pkgForm, original_price_idr: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Diskon Bundling
                </span>
                <select
                  value={pkgForm.discount_percentage}
                  onChange={(e) =>
                    setPkgForm({ ...pkgForm, discount_percentage: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-humind-cobalt"
                >
                  <option value={0}>0% (Normal)</option>
                  <option value={10}>10% (Bundling 2 sesi)</option>
                  <option value={15}>15% (Bundling 4 sesi)</option>
                </select>
              </label>
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-sm">
              <p className="text-xs text-blue-700">Estimasi Harga Final</p>
              <p className="mt-0.5 text-lg font-bold text-humind-cobalt">
                {formatCurrencyIDR(previewFinalPrice)}
              </p>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={pkgForm.is_active}
                onChange={(e) => setPkgForm({ ...pkgForm, is_active: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-humind-cobalt"
              />
              Paket aktif & tersedia untuk klien
            </label>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setPkgModalOpen(false)}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={pkgSubmitting}
                className="rounded-xl bg-humind-cobalt px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {pkgSubmitting ? 'Menyimpan...' : 'Simpan Paket'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
}
