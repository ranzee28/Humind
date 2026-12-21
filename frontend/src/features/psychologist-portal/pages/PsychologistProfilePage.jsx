import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  LockSimple,
  CheckCircle,
  ChatCircleText,
  Phone,
  VideoCamera,
  Briefcase,
  GlobeSimple,
  Headset,
  ArrowUpRight,
  CalendarBlank,
  WarningCircle,
} from '@phosphor-icons/react';
import Button from '../../../components/common/Button';
import Badge from '../../../components/common/Badge';
import { SPECIALTIES } from '../../../data/specialties';
import { usePsychologistPortal } from '../context/PsychologistPortalContext';

const METHOD_OPTIONS = [
  { id: 'chat', label: 'Chat Teks', icon: ChatCircleText },
  { id: 'call', label: 'Voice Call', icon: Phone },
  { id: 'video', label: 'Video Call', icon: VideoCamera },
];

export default function PsychologistProfilePage() {
  const { profile, sippExpiryInfo, updateProfile } = usePsychologistPortal();

  const [approach, setApproach] = useState(profile.approach || '');
  const [languages, setLanguages] = useState(profile.languages || 'ID');
  const [yearsOfExperience, setYearsOfExperience] = useState(profile.years_of_experience || 0);
  const [bioSummary, setBioSummary] = useState(profile.bio_summary || '');
  const [supportedMethods, setSupportedMethods] = useState(profile.supported_methods || ['chat']);
  const [specialtySlugs, setSpecialtySlugs] = useState(profile.specialty_slugs || []);
  const [savedNotice, setSavedNotice] = useState('');
  const [errorNotice, setErrorNotice] = useState('');

  useEffect(() => {
    setApproach(profile.approach || '');
    setLanguages(profile.languages || 'ID');
    setYearsOfExperience(profile.years_of_experience || 0);
    setBioSummary(profile.bio_summary || '');
    setSupportedMethods(profile.supported_methods || ['chat']);
    setSpecialtySlugs(profile.specialty_slugs || []);
  }, [profile]);

  const toggleMethod = (methodId) => {
    setSavedNotice('');
    setErrorNotice('');
    setSupportedMethods((prev) => {
      if (prev.includes(methodId)) {
        if (prev.length === 1) {
          setErrorNotice('Minimal 1 metode konseling harus aktif.');
          return prev;
        }
        return prev.filter((m) => m !== methodId);
      }
      return [...prev, methodId];
    });
  };

  const toggleSpecialty = (slug) => {
    setSavedNotice('');
    setErrorNotice('');
    setSpecialtySlugs((prev) => {
      if (prev.includes(slug)) {
        if (prev.length === 1) {
          setErrorNotice('Pilih minimal 1 kategori spesialisasi isu mahasiswa.');
          return prev;
        }
        return prev.filter((s) => s !== slug);
      }
      return [...prev, slug];
    });
  };

  const handleSave = (e) => {
    e.preventDefault();
    setSavedNotice('');
    setErrorNotice('');

    if (bioSummary.trim().length < 20) {
      setErrorNotice('Ringkasan biografi faktual minimal 20 karakter.');
      return;
    }

    updateProfile({
      approach: approach.trim(),
      languages: languages.trim() || 'ID',
      years_of_experience: Math.max(0, Number(yearsOfExperience) || 0),
      bio_summary: bioSummary.trim(),
      supported_methods: supportedMethods,
      specialty_slugs: specialtySlugs,
    });

    setSavedNotice('Perubahan profil faktual berhasil disimpan.');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left 7 Cols: Editable Profile Form */}
      <form
        onSubmit={handleSave}
        className="xl:col-span-7 min-w-0 bg-white rounded-[26px] p-5 sm:p-6 border border-humind-neutral-200/75 space-y-5"
      >
        <div>
          <h2 className="font-display text-xl font-semibold text-humind-ink">
            Profil Faktual Praktisi
          </h2>
          <p className="text-xs text-humind-neutral-500 mt-0.5">
            Informasi ini tampil di Direktori Psikolog publik sesuai standar etika HIMPSI (tanpa tarif per individu & tanpa rating bintang).
          </p>
        </div>

        {/* Locked Legal Identity / SIPP */}
        <div className="p-4 rounded-2xl bg-humind-surface border border-humind-neutral-200/70 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-ink">
              <LockSimple weight="duotone" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
              <span>Identitas Legal &amp; SIPP (Terkunci)</span>
            </span>
            <Badge
              variant={
                sippExpiryInfo.status === 'expired'
                  ? 'crisis'
                  : sippExpiryInfo.status === 'expiring_soon'
                    ? 'warning'
                    : 'sipp'
              }
              size="sm"
              icon={sippExpiryInfo.status === 'expired' ? WarningCircle : ShieldCheck}
            >
              {sippExpiryInfo.status === 'expired'
                ? 'SIPP Kedaluwarsa'
                : sippExpiryInfo.status === 'expiring_soon'
                  ? `Berakhir ${sippExpiryInfo.daysLeft} Hari Lagi`
                  : 'Terverifikasi Admin'}
            </Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
            <div>
              <p className="text-humind-neutral-500">Nama Lengkap &amp; Gelar</p>
              <p className="font-semibold text-humind-ink mt-0.5">{profile.full_name_with_title}</p>
            </div>
            <div>
              <p className="text-humind-neutral-500">Nomor SIPP Aktif</p>
              <p className="font-semibold text-humind-cobalt mt-0.5">{profile.sipp_number}</p>
            </div>
            <div>
              <p className="text-humind-neutral-500">Masa Berlaku SIPP</p>
              <p className="font-semibold text-humind-ink mt-0.5 inline-flex items-center gap-1">
                <CalendarBlank weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt shrink-0" aria-hidden="true" />
                <span>{sippExpiryInfo.formatted || '-'}</span>
              </p>
            </div>
          </div>

          {sippExpiryInfo.status === 'expiring_soon' && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-900 flex items-start gap-2">
              <WarningCircle weight="duotone" className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Masa berlaku SIPP Anda akan berakhir dalam <strong>{sippExpiryInfo.daysLeft} hari</strong>. Segera ajukan perpanjangan dokumen ke tim admin agar profil tetap tayang di direktori publik.
              </span>
            </div>
          )}

          {sippExpiryInfo.status === 'expired' && (
            <div className="p-3 rounded-xl bg-humind-crisis-50 border border-humind-crisis-200 text-[11px] text-humind-crisis-700 flex items-start gap-2">
              <WarningCircle weight="duotone" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                SIPP telah melewati masa berlaku sehingga profil sementara disembunyikan dari direktori publik. Kirim dokumen perpanjangan ke admin untuk mengaktifkan kembali.
              </span>
            </div>
          )}

          <div className="pt-2 border-t border-humind-neutral-200/70 flex flex-wrap items-center justify-between gap-2.5">
            <p className="text-[11px] text-humind-neutral-500">
              Perlu memperbarui nomor SIPP atau gelar profesi?
            </p>
            <Link
              to="/psychologist/support?topic=sipp"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-humind-primary-50 border border-humind-neutral-200 hover:border-humind-cobalt/35 text-xs font-semibold text-humind-cobalt transition-colors shrink-0"
            >
              <Headset weight="duotone" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ajukan ke Admin Humind</span>
              <ArrowUpRight weight="bold" className="w-3 h-3" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {errorNotice && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-[#FFF6F6] border border-rose-200 text-xs font-medium text-rose-700"
          >
            {errorNotice}
          </div>
        )}

        {savedNotice && (
          <div
            role="status"
            className="p-3.5 rounded-2xl bg-humind-wellness-50 border border-humind-wellness-100 text-xs font-medium text-humind-wellness-700 flex items-center gap-2"
          >
            <CheckCircle weight="duotone" className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{savedNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 min-w-0">
            <label htmlFor="prof-approach" className="block text-xs font-semibold text-humind-ink">
              Pendekatan Terapi
            </label>
            <input
              id="prof-approach"
              type="text"
              value={approach}
              onChange={(e) => setApproach(e.target.value)}
              placeholder="Contoh: Pendekatan CBT & Mindfulness"
              className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-humind-neutral-200 text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 min-w-0">
            <div className="space-y-1.5 min-w-0">
              <label htmlFor="prof-lang" className="block text-xs font-semibold text-humind-ink">
                Bahasa
              </label>
              <input
                id="prof-lang"
                type="text"
                value={languages}
                onChange={(e) => setLanguages(e.target.value)}
                placeholder="ID / EN"
                className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-humind-neutral-200 text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt"
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label htmlFor="prof-exp" className="block text-xs font-semibold text-humind-ink">
                Praktik (Thn)
              </label>
              <input
                id="prof-exp"
                type="number"
                min={0}
                max={60}
                value={yearsOfExperience}
                onChange={(e) => setYearsOfExperience(e.target.value)}
                className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-humind-neutral-200 text-sm text-humind-ink tabular-nums-clean focus:outline-none focus:ring-2 focus:ring-humind-cobalt"
              />
            </div>
          </div>
        </div>

        {/* Supported Methods */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-humind-ink">Metode Sesi yang Didukung</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {METHOD_OPTIONS.map((item) => {
              const Icon = item.icon;
              const active = supportedMethods.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleMethod(item.id)}
                  className={`p-3 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                    active
                      ? 'bg-humind-primary-50 border-humind-cobalt text-humind-cobalt'
                      : 'bg-white border-humind-neutral-200 text-humind-neutral-600 hover:bg-humind-surface'
                  }`}
                >
                  <Icon weight="duotone" className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Specialties (6 Master Student Categories) */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-humind-ink">
            Fokus Isu Mahasiswa (6 Kategori Master)
          </p>
          <div className="flex flex-wrap gap-2">
            {SPECIALTIES.map((spec) => {
              const active = specialtySlugs.includes(spec.slug);
              return (
                <button
                  key={spec.slug}
                  type="button"
                  onClick={() => toggleSpecialty(spec.slug)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-humind-ink text-white border-humind-ink'
                      : 'bg-humind-surface text-humind-neutral-700 border-transparent hover:border-humind-neutral-300'
                  }`}
                >
                  {spec.display_name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bio Summary */}
        <div className="space-y-1.5">
          <label htmlFor="prof-bio" className="block text-xs font-semibold text-humind-ink">
            Ringkasan Biografi Faktual
          </label>
          <textarea
            id="prof-bio"
            rows={4}
            value={bioSummary}
            onChange={(e) => setBioSummary(e.target.value)}
            placeholder="Jelaskan secara faktual fokus pendampingan Anda tanpa klaim penyembuhan berlebihan..."
            className="w-full px-4 py-3 rounded-2xl border border-humind-neutral-200 text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt leading-relaxed"
          />
        </div>

        <div className="flex justify-end pt-1">
          <Button type="submit" variant="ink" size="md" iconLeft={CheckCircle}>
            Simpan Perubahan Profil
          </Button>
        </div>
      </form>

      {/* Right 5 Cols: Live Public Directory Preview Card */}
      <aside className="xl:col-span-5 min-w-0 space-y-4">
        <div className="p-2 rounded-[30px] bg-white border border-humind-neutral-200/75 shadow-soft">
          <div className="rounded-[22px] bg-humind-surface/65 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-humind-neutral-400">
                Pratinjau Kartu Direktori Klien
              </span>
              <Badge variant={profile.is_active ? 'success' : 'default'} size="sm">
                {profile.is_active ? 'Tayang' : 'Disembunyikan'}
              </Badge>
            </div>

            <div className="flex items-start gap-3.5">
              <img
                src={profile.avatar_url}
                alt={profile.full_name_with_title}
                className="w-14 h-14 rounded-2xl object-cover shrink-0 ring-1 ring-humind-ink/10"
              />
              <div className="min-w-0 space-y-1">
                <h3 className="text-base font-semibold text-humind-ink leading-snug">
                  {profile.full_name_with_title}
                </h3>
                <p className="text-xs font-medium text-humind-cobalt">
                  {profile.clinical_role} · {profile.sipp_number}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-humind-neutral-600 pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <Briefcase weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                    <span>{yearsOfExperience} tahun praktik</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GlobeSimple weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                    <span>{languages}</span>
                  </span>
                </div>
              </div>
            </div>

            {approach && (
              <p className="text-xs font-semibold text-humind-ink bg-white px-3 py-2 rounded-xl border border-humind-neutral-200/60">
                {approach}
              </p>
            )}

            <p className="text-xs text-humind-neutral-600 leading-relaxed">
              {bioSummary}
            </p>

            <div className="flex flex-wrap gap-1.5">
              {specialtySlugs.map((slug) => {
                const spec = SPECIALTIES.find((s) => s.slug === slug);
                if (!spec) return null;
                return (
                  <Badge key={slug} variant="default" size="sm" className="bg-white">
                    {spec.short_label}
                  </Badge>
                );
              })}
            </div>

            <div className="pt-2 border-t border-humind-neutral-200/70 text-[11px] text-humind-neutral-500">
              Tarif mengikuti paket terstandar Humind (50 menit) — tidak ditampilkan sebagai harga individu.
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
