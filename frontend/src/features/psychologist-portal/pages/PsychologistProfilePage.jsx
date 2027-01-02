import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  LockSimple,
  CheckCircle,
  ChatCircleText,
  Phone,
  VideoCamera,
  Briefcase,
  Camera,
  ArrowCounterClockwise,
  Headset,
  ArrowUpRight,
  CalendarBlank,
  WarningCircle,
} from '@phosphor-icons/react';
import Button from '../../../components/common/Button';
import Badge from '../../../components/common/Badge';
import {
  SPECIALTIES,
  MOCK_PSYCHOLOGISTS,
  PSYCHOLOGY_APPROACHES,
  COUNSELOR_APPROACHES,
  MAX_PRACTITIONER_APPROACHES,
  formatApproachesLabel,
  getExperienceLabel,
  getExperienceTier,
  getTierPricing,
  formatRupiah,
} from '../../../data/specialties';
import { useAuth } from '../../../context/AuthContext';
import { usePsychologistPortal } from '../context/PsychologistPortalContext';
import { uploadPractitionerAvatarToSupabase } from '../../../utils/practitionerAvatars';

const METHOD_OPTIONS = [
  { id: 'chat', label: 'Chat Teks', icon: ChatCircleText },
  { id: 'call', label: 'Voice Call', icon: Phone },
  { id: 'video', label: 'Video Call', icon: VideoCamera },
];

function deriveInitialApproaches(profile) {
  const catalog =
    profile.provider_type === 'counselor' ? COUNSELOR_APPROACHES : PSYCHOLOGY_APPROACHES;
  if (Array.isArray(profile.approach_slugs)) {
    return {
      slugs: profile.approach_slugs.slice(0, MAX_PRACTITIONER_APPROACHES),
      custom: profile.approach_custom || '',
      hasOther: Boolean(profile.approach_custom),
    };
  }
  const text = String(profile.approach || '').toLowerCase();
  const matchedSlugs = catalog.filter(
    (a) =>
      text.includes(a.slug) ||
      text.includes(a.short_label.toLowerCase()) ||
      (a.slug === 'mindfulness' && text.includes('mindfulness'))
  )
    .map((a) => a.slug)
    .slice(0, MAX_PRACTITIONER_APPROACHES);
  return {
    slugs: matchedSlugs,
    custom: matchedSlugs.length === 0 && profile.approach ? profile.approach : '',
    hasOther: matchedSlugs.length === 0 && Boolean(profile.approach),
  };
}

export default function PsychologistProfilePage() {
  const { user } = useAuth();
  const { profile, isCounselor, sippExpiryInfo, updateProfile } = usePsychologistPortal();
  const fileInputRef = useRef(null);

  const defaultAvatarUrl = isCounselor
    ? ''
    : MOCK_PSYCHOLOGISTS.find((p) => p.id === profile.id)?.avatar_url ||
      '/images/psychologist-session.jpg';

  const fallbackInitials =
    profile.initials ||
    (profile.full_name_with_title || 'P')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();

  const initialApproach = deriveInitialApproaches(profile);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || defaultAvatarUrl);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [approachSlugs, setApproachSlugs] = useState(initialApproach.slugs);
  const [hasOtherApproach, setHasOtherApproach] = useState(initialApproach.hasOther);
  const [customApproach, setCustomApproach] = useState(initialApproach.custom);
  const [bioSummary, setBioSummary] = useState(profile.bio_summary || '');
  const [supportedMethods, setSupportedMethods] = useState(profile.supported_methods || ['chat']);
  const [specialtySlugs, setSpecialtySlugs] = useState(profile.specialty_slugs || []);
  const [savedNotice, setSavedNotice] = useState('');
  const [errorNotice, setErrorNotice] = useState('');

  useEffect(() => {
    const next = deriveInitialApproaches(profile);
    setAvatarUrl(profile.avatar_url || defaultAvatarUrl);
    setApproachSlugs(next.slugs);
    setHasOtherApproach(next.hasOther);
    setCustomApproach(next.custom);
    setBioSummary(profile.bio_summary || '');
    setSupportedMethods(profile.supported_methods || ['chat']);
    setSpecialtySlugs(profile.specialty_slugs || []);
  }, [profile, defaultAvatarUrl]);

  const isCustomAvatar = Boolean(
    avatarUrl &&
      (avatarUrl.startsWith('data:image/') ||
        avatarUrl.includes('/storage/v1/object/public/practitioner-avatars/'))
  );

  const handleAvatarFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSavedNotice('');
    setErrorNotice('');
    setIsUploadingAvatar(true);

    try {
      const result = await uploadPractitionerAvatarToSupabase({
        file,
        userId: user?.id,
      });
      setAvatarUrl(result.url);
      const saveRes = await updateProfile({ avatar_url: result.url });
      if (!saveRes?.ok) {
        setErrorNotice(saveRes?.error || 'Foto diunggah, namun gagal menyimpan URL ke profil.');
      } else {
        setSavedNotice(result.notice);
      }
    } catch (err) {
      setErrorNotice(err?.message || 'Gagal mengganti foto profil.');
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleResetAvatar = () => {
    setSavedNotice('');
    setErrorNotice('');
    setAvatarUrl(defaultAvatarUrl);
    updateProfile({ avatar_url: defaultAvatarUrl });
    setSavedNotice('Foto profil dikembalikan ke foto bawaan.');
  };

  const totalSelectedApproaches = approachSlugs.length + (hasOtherApproach ? 1 : 0);
  const computedApproachLabel = formatApproachesLabel(
    approachSlugs,
    hasOtherApproach ? customApproach : '',
    ''
  );

  const toggleApproach = (slug) => {
    setSavedNotice('');
    setErrorNotice('');
    setApproachSlugs((prev) => {
      if (prev.includes(slug)) {
        return prev.filter((item) => item !== slug);
      }
      if (prev.length + (hasOtherApproach ? 1 : 0) >= MAX_PRACTITIONER_APPROACHES) {
        setErrorNotice(`Maksimal ${MAX_PRACTITIONER_APPROACHES} pendekatan yang dapat dipilih.`);
        return prev;
      }
      return [...prev, slug];
    });
  };

  const toggleOtherApproach = () => {
    setSavedNotice('');
    setErrorNotice('');
    if (hasOtherApproach) {
      setHasOtherApproach(false);
      setCustomApproach('');
      return;
    }
    if (approachSlugs.length >= MAX_PRACTITIONER_APPROACHES) {
      setErrorNotice(`Maksimal ${MAX_PRACTITIONER_APPROACHES} pendekatan yang dapat dipilih.`);
      return;
    }
    setHasOtherApproach(true);
  };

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

  const handleSave = async (e) => {
    e.preventDefault();
    setSavedNotice('');
    setErrorNotice('');

    if (bioSummary.trim().length < 20) {
      setErrorNotice('Ringkasan biografi faktual minimal 20 karakter.');
      return;
    }

    if (totalSelectedApproaches === 0) {
      setErrorNotice('Pilih minimal 1 pendekatan konseling/terapi.');
      return;
    }

    if (hasOtherApproach && !customApproach.trim()) {
      setErrorNotice('Isi singkat nama pendekatan pada kolom Lainnya atau nonaktifkan opsi tersebut.');
      return;
    }

    const finalCustom = hasOtherApproach ? customApproach.trim() : '';

    const res = await updateProfile({
      avatar_url: avatarUrl,
      approach: formatApproachesLabel(approachSlugs, finalCustom, ''),
      approach_slugs: approachSlugs,
      approach_custom: finalCustom,
      bio_summary: bioSummary.trim(),
      supported_methods: supportedMethods,
      specialty_slugs: specialtySlugs,
    });

    if (!res?.ok) {
      setErrorNotice(res?.error || 'Gagal menyimpan perubahan profil.');
      return;
    }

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
            {isCounselor ? 'Profil Konselor Sebaya' : 'Profil Faktual Praktisi'}
          </h2>
          <p className="text-xs text-humind-neutral-500 mt-0.5">
            {isCounselor
              ? 'Informasi ini tampil di Direktori Konselor Sebaya publik (tanpa tarif per individu & tanpa rating bintang).'
              : 'Informasi ini tampil di Direktori Psikolog publik sesuai standar etika HIMPSI (tanpa tarif per individu & tanpa rating bintang).'}
          </p>
        </div>

        {/* Locked Identity / Legal SIPP (Psychologist shows SIPP; Konselor Sebaya shows name only without license info) */}
        <div className="p-4 rounded-2xl bg-humind-surface border border-humind-neutral-200/70 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-ink">
              <LockSimple weight="duotone" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
              <span>{isCounselor ? 'Identitas Akun (Terkunci)' : 'Identitas Legal & SIPP (Terkunci)'}</span>
            </span>
            {!isCounselor && (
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
            )}
          </div>
          <div className={`grid grid-cols-1 ${isCounselor ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-3 pt-1 text-xs`}>
            <div>
              <p className="text-humind-neutral-500">Nama Lengkap &amp; Gelar</p>
              <p className="font-semibold text-humind-ink mt-0.5">{profile.full_name_with_title}</p>
            </div>
            {isCounselor ? (
              <div>
                <p className="text-humind-neutral-500">Peran Layanan</p>
                <p className="font-semibold text-humind-cobalt mt-0.5">Konselor Sebaya</p>
              </div>
            ) : (
              <>
                <div>
                  <p className="text-humind-neutral-500">Nomor SIPP Aktif</p>
                  <p className="font-semibold text-humind-cobalt mt-0.5">{profile.sipp_number}</p>
                </div>
                <div>
                  <p className="text-humind-neutral-500">Masa Berlaku Izin</p>
                  <p className="font-semibold text-humind-ink mt-0.5 inline-flex items-center gap-1">
                    <CalendarBlank weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt shrink-0" aria-hidden="true" />
                    <span>{sippExpiryInfo.formatted || '-'}</span>
                  </p>
                </div>
              </>
            )}
          </div>

          {!isCounselor && (
            <div className="pt-2.5 border-t border-humind-neutral-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 text-humind-neutral-600">
                <Briefcase weight="duotone" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
                <span>
                  Tier Pengalaman:{' '}
                  <strong className="text-humind-ink">
                    {getExperienceLabel(profile)}
                  </strong>
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-white border border-humind-neutral-200 text-[11px] font-semibold text-humind-cobalt tabular-nums-clean">
                Tarif sesi:{' '}
                {formatRupiah(
                  getTierPricing(profile.provider_type, getExperienceTier(profile)).chat
                    .base_price_idr
                )}
              </span>
            </div>
          )}

          {!isCounselor && sippExpiryInfo.status === 'expiring_soon' && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-900 flex items-start gap-2">
              <WarningCircle weight="duotone" className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Masa berlaku SIPP Anda akan berakhir dalam <strong>{sippExpiryInfo.daysLeft} hari</strong>. Segera ajukan perpanjangan dokumen ke tim admin agar profil tetap tayang di direktori publik.
              </span>
            </div>
          )}

          {!isCounselor && sippExpiryInfo.status === 'expired' && (
            <div className="p-3 rounded-xl bg-humind-crisis-50 border border-humind-crisis-200 text-[11px] text-humind-crisis-700 flex items-start gap-2">
              <WarningCircle weight="duotone" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                SIPP telah melewati masa berlaku sehingga profil sementara disembunyikan dari direktori publik. Kirim dokumen perpanjangan ke admin untuk mengaktifkan kembali.
              </span>
            </div>
          )}

          <div className="pt-2 border-t border-humind-neutral-200/70 flex flex-wrap items-center justify-between gap-2.5">
            <p className="text-[11px] text-humind-neutral-500">
              {isCounselor
                ? 'Perlu memperbarui nama lengkap atau gelar akademik?'
                : 'Perlu memperbarui nomor SIPP atau gelar profesi?'}
            </p>
            <Link
              to={isCounselor ? '/psychologist/support' : '/psychologist/support?topic=sipp'}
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

        {/* Foto Profil Praktisi */}
        <div className="p-4 rounded-2xl border border-humind-neutral-200/80 bg-white flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative shrink-0 self-start">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={profile.full_name_with_title}
                className="w-20 h-20 rounded-2xl object-cover object-top ring-1 ring-humind-ink/10 bg-humind-surface"
              />
            ) : (
              <div
                className={`w-20 h-20 rounded-2xl flex items-center justify-center font-display text-2xl font-bold ring-1 ring-humind-ink/10 ${
                  profile.avatar_tone || 'bg-humind-wellness-50 text-humind-wellness-700'
                }`}
                aria-hidden="true"
              >
                {fallbackInitials}
              </div>
            )}
            <button
              type="button"
              disabled={isUploadingAvatar}
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-humind-cobalt text-white hover:bg-humind-cobalt-dark shadow-soft flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
              aria-label="Unggah foto profil baru"
              title="Ganti foto profil"
            >
              <Camera weight="fill" className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-2 min-w-0 flex-1">
            <div>
              <p className="text-xs font-semibold text-humind-ink">Foto Profil Praktisi</p>
              <p className="text-[11px] text-humind-neutral-500 leading-relaxed mt-0.5">
                Format JPG, PNG, atau WebP (maks. 5 MB). Foto otomatis disesuaikan persegi dan tersimpan pada akun Anda.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-humind-primary-50 text-humind-cobalt hover:bg-humind-primary-100 text-xs font-semibold transition-colors disabled:opacity-60"
              >
                <Camera weight="duotone" className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isUploadingAvatar ? 'Memproses foto...' : 'Ganti Foto'}</span>
              </button>
              {isCustomAvatar && (
                <button
                  type="button"
                  disabled={isUploadingAvatar}
                  onClick={handleResetAvatar}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-humind-surface text-humind-neutral-600 hover:text-humind-ink text-xs font-semibold transition-colors"
                >
                  <ArrowCounterClockwise weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Foto Awal</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Multi-Select Approach Picker (separated for Psikolog vs Konselor Sebaya, max 3 + Lainnya) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-humind-ink">
              {isCounselor ? 'Pendekatan Konselor Sebaya (Ringan & Praktis)' : 'Pendekatan Konseling / Terapi'}
            </p>
            <span className="text-[11px] font-semibold text-humind-cobalt tabular-nums-clean">
              {totalSelectedApproaches}/{MAX_PRACTITIONER_APPROACHES} dipilih
            </span>
          </div>
          <p className="text-[11px] text-humind-neutral-500">
            Pilih maksimal {MAX_PRACTITIONER_APPROACHES} pendekatan utama yang paling sering Anda gunakan.
          </p>
          <div className="flex flex-wrap gap-2">
            {(isCounselor ? COUNSELOR_APPROACHES : PSYCHOLOGY_APPROACHES).map((item) => {
              const active = approachSlugs.includes(item.slug);
              return (
                <button
                  key={item.slug}
                  type="button"
                  title={item.summary}
                  onClick={() => toggleApproach(item.slug)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all ${
                    active
                      ? 'bg-humind-cobalt text-white border-humind-cobalt shadow-soft'
                      : 'bg-humind-surface text-humind-neutral-700 border-transparent hover:border-humind-cobalt/40 hover:text-humind-cobalt'
                  }`}
                >
                  {item.short_label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={toggleOtherApproach}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all ${
                hasOtherApproach
                  ? 'bg-humind-ink text-white border-humind-ink'
                  : 'bg-white text-humind-neutral-700 border-dashed border-humind-neutral-300 hover:border-humind-cobalt hover:text-humind-cobalt'
              }`}
            >
              + Lainnya
            </button>
          </div>

          {hasOtherApproach && (
            <div className="pt-1 space-y-1">
              <label htmlFor="prof-approach-custom" className="block text-[11px] font-semibold text-humind-ink">
                Sebutkan singkat pendekatan lainnya
              </label>
              <input
                id="prof-approach-custom"
                type="text"
                maxLength={40}
                value={customApproach}
                onChange={(e) => {
                  setSavedNotice('');
                  setErrorNotice('');
                  setCustomApproach(e.target.value);
                }}
                placeholder="Contoh: Solution-Focused Brief Counseling"
                className="w-full px-3.5 py-2.5 rounded-xl border border-humind-neutral-200 text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt"
              />
            </div>
          )}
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
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={profile.full_name_with_title}
                  className="w-14 h-14 rounded-2xl object-cover object-top shrink-0 ring-1 ring-humind-ink/10 bg-humind-surface"
                />
              ) : (
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center font-display text-lg font-bold shrink-0 ring-1 ring-humind-ink/10 ${
                    profile.avatar_tone || 'bg-humind-wellness-50 text-humind-wellness-700'
                  }`}
                  aria-hidden="true"
                >
                  {fallbackInitials}
                </div>
              )}
              <div className="min-w-0 space-y-1">
                <h3 className="text-base font-semibold text-humind-ink leading-snug">
                  {profile.full_name_with_title}
                </h3>
                <p className="text-xs font-medium text-humind-cobalt">
                  {isCounselor
                    ? 'Konselor Sebaya'
                    : `${profile.clinical_role} · ${profile.sipp_number}`}
                </p>
                {!isCounselor && (
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-humind-neutral-600 pt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Briefcase weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                      <span>{getExperienceLabel(profile)}</span>
                    </span>
                  </div>
                )}
              </div>
            </div>

            {computedApproachLabel && (
              <p className="text-xs font-semibold text-humind-ink bg-white px-3 py-2 rounded-xl border border-humind-neutral-200/60">
                {computedApproachLabel}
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
