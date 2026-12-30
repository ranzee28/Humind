import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarBlank,
  CaretDown,
  CheckCircle,
  Clock,
  Drop,
  Eye,
  EyeSlash,
  Key,
  LockSimple,
  Monitor,
  Notebook,
  Phone,
  Receipt,
  ShieldCheck,
  Shuffle,
  Smiley,
  Trash,
  UserCircle,
  WarningCircle,
  Wind,
} from '@phosphor-icons/react';
import Button, { ActionPill } from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import MoodFaceSvg, { MOOD_PALETTE } from '../wellness/MoodFaceSvg';
import {
  useAuth,
  CALM_ALIAS_SUGGESTIONS,
  EMERGENCY_RELATIONS,
  validateAlias,
  validatePhone,
} from '../../context/AuthContext';
import { formatRupiah } from '../../data/specialties';
import {
  loadMoodLogs,
  saveMoodLogs,
  clearMoodLogs,
  getGuestMoodLogs,
  clearGuestMoodLogs,
  mergeGuestMoodLogsIntoUser,
  computeMoodStats,
  formatMoodDateTime,
  MOOD_SHORT_LABELS,
} from '../../utils/moodStorage';
import {
  formatOrderDate,
  METHOD_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../../utils/clientOrders';
import { bookingApi, mapBackendOrder, moodApi } from '../../lib/humindApi';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const TABS = [
  { id: 'identity', label: 'Identitas & Privasi', icon: EyeSlash },
  { id: 'emergency', label: 'Kontak Darurat', icon: Phone },
  { id: 'payments', label: 'Riwayat Pembayaran', icon: Receipt },
  { id: 'mood', label: 'Mood Tracker Akun', icon: Smiley },
];

const ORDER_STATUS_META = {
  pending_payment: { label: 'Menunggu Bayar', variant: 'warning' },
  paid: { label: 'Lunas', variant: 'success' },
  completed: { label: 'Selesai', variant: 'primary' },
  cancelled: { label: 'Dibatalkan', variant: 'default' },
  expired: { label: 'Kedaluwarsa', variant: 'crisis' },
};

const PAYMENT_FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'paid', label: 'Lunas' },
  { id: 'completed', label: 'Selesai' },
  { id: 'pending_payment', label: 'Menunggu' },
  { id: 'expired', label: 'Kedaluwarsa' },
];

const EMERGENCY_HOTLINES = [
  {
    name: 'SEJIWA (Kemenkes RI)',
    number: '119 ext 8',
    note: '24 jam · Bebas pulsa',
  },
  {
    name: 'LISA Suicide Prevention Helpline',
    number: '0811-3815-472',
    note: '24/7 · Bahasa ID & EN',
  },
  {
    name: 'Yayasan Pulih',
    number: '0811-8436-633',
    note: 'Layanan dukungan psikologis',
  },
  {
    name: 'Kedaruratan Nasional',
    number: '112',
    note: 'Darurat medis & IGD terdekat',
  },
];

function IdentityPrivacyTab({ user, updateProfile, changePassword }) {
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [isAnonymous, setIsAnonymous] = useState(user?.isAnonymous ?? true);
  const [alias, setAlias] = useState(user?.alias || 'Kawan Biru');
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [isSavingPwd, setIsSavingPwd] = useState(false);

  useEffect(() => {
    setFullName(user?.fullName || '');
    setPhoneNumber(user?.phoneNumber || '');
    setIsAnonymous(user?.isAnonymous ?? true);
    setAlias(user?.alias || 'Kawan Biru');
  }, [user]);

  const handleRandomAlias = () => {
    const others = CALM_ALIAS_SUGGESTIONS.filter((a) => a !== alias);
    const picked = others[Math.floor(Math.random() * others.length)] || 'Kawan Biru';
    setAlias(picked);
    setError('');
    setSavedMsg('');
  };

  const handleSaveIdentity = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    setError('');
    setSavedMsg('');

    if (fullName.trim().length < 2) {
      setError('Nama lengkap legal minimal 2 karakter.');
      return;
    }
    if (isAnonymous) {
      const aliasErr = validateAlias(alias);
      if (aliasErr) {
        setError(aliasErr);
        return;
      }
    }
    const phoneErr = validatePhone(phoneNumber, { required: false });
    if (phoneErr) {
      setError(phoneErr);
      return;
    }

    setIsSaving(true);
    try {
      const res = await updateProfile({
        fullName,
        phoneNumber,
        isAnonymous,
        alias,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSavedMsg('Pengaturan identitas dan privasi berhasil disimpan.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (isSavingPwd) return;
    setPwdError('');
    setPwdSuccess('');

    if (!currentPassword) {
      setPwdError('Masukkan kata sandi saat ini.');
      return;
    }
    if (newPassword.length < 6) {
      setPwdError('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Konfirmasi kata sandi baru belum cocok.');
      return;
    }

    setIsSavingPwd(true);
    try {
      const res = await changePassword({ currentPassword, newPassword });
      if (!res.ok) {
        setPwdError(res.error);
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdSuccess('Kata sandi akun berhasil diperbarui.');
    } finally {
      setIsSavingPwd(false);
    }
  };

  const previewName = isAnonymous ? alias.trim() || 'Kawan Biru' : fullName.trim() || user?.fullName;
  const isDemoAccount = false;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Main Identity & Privacy Form */}
      <div className="lg:col-span-7 p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06]">
        <form onSubmit={handleSaveIdentity} className="bg-white rounded-[22px] p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.015em] text-humind-ink">
              Identitas Legal & Mode Anonim
            </h2>
            <p className="text-xs sm:text-sm text-humind-neutral-500 leading-relaxed">
              Identitas legal disimpan terpisah untuk administrasi dan kepatuhan hukum. Saat Mode Anonim aktif, psikolog hanya melihat nama samaranmu.
            </p>
          </div>

          {/* Anonymous vs Real Name Toggle Cards */}
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-humind-ink">
              Nama yang tampil di ruang sesi konseling
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsAnonymous(true);
                  setError('');
                  setSavedMsg('');
                }}
                className={`p-4 rounded-2xl border text-left transition-all space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                  isAnonymous
                    ? 'bg-humind-cobalt text-white border-humind-cobalt shadow-soft'
                    : 'bg-humind-surface text-humind-ink border-humind-neutral-200 hover:border-humind-cobalt/40'
                }`}
              >
                <EyeSlash
                  weight="fill"
                  className={`w-5 h-5 ${isAnonymous ? 'text-humind-lime' : 'text-humind-cobalt'}`}
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold">Mode Curhat Anonim</p>
                <p className={`text-xs leading-relaxed ${isAnonymous ? 'text-white/80' : 'text-humind-neutral-500'}`}>
                  Gunakan nama samaran agar lebih nyaman bercerita.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsAnonymous(false);
                  setError('');
                  setSavedMsg('');
                }}
                className={`p-4 rounded-2xl border text-left transition-all space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                  !isAnonymous
                    ? 'bg-humind-cobalt text-white border-humind-cobalt shadow-soft'
                    : 'bg-humind-surface text-humind-ink border-humind-neutral-200 hover:border-humind-cobalt/40'
                }`}
              >
                <UserCircle
                  weight="fill"
                  className={`w-5 h-5 ${!isAnonymous ? 'text-humind-lime' : 'text-humind-cobalt'}`}
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold">Gunakan Nama Asli</p>
                <p className={`text-xs leading-relaxed truncate ${!isAnonymous ? 'text-white/80' : 'text-humind-neutral-500'}`}>
                  {fullName.trim() || user?.fullName}
                </p>
              </button>
            </div>
          </div>

          {/* Alias Input */}
          <AnimatePresence initial={false}>
            {isAnonymous && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.24, ease: EASE_HUMIND }}
                className="overflow-hidden"
              >
                <div className="p-4 rounded-2xl bg-humind-surface space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="account-alias" className="text-xs font-semibold text-humind-ink">
                      Nama samaran (Alias)
                    </label>
                    <button
                      type="button"
                      onClick={handleRandomAlias}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-humind-cobalt hover:text-humind-ink transition-colors"
                    >
                      <Shuffle weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Acak nama</span>
                    </button>
                  </div>
                  <input
                    id="account-alias"
                    type="text"
                    maxLength={28}
                    value={alias}
                    onChange={(e) => {
                      setAlias(e.target.value);
                      setError('');
                      setSavedMsg('');
                    }}
                    placeholder="Contoh: Kawan Biru"
                    className="w-full px-4 py-2.5 rounded-xl border border-humind-neutral-200 bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent"
                  />
                  <p className="text-[11px] text-humind-neutral-500">
                    2–28 karakter, bebas kata kasar atau SARA. Perubahan berlaku untuk sesi baru berikutnya.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Live Preview */}
          <div className="rounded-2xl bg-humind-primary-50/70 border border-humind-primary-100 p-4 flex items-center gap-3">
            <ShieldCheck weight="fill" className="w-5 h-5 text-humind-cobalt shrink-0" aria-hidden="true" />
            <p className="text-xs text-humind-neutral-700 leading-relaxed">
              Tampil di antarmuka psikolog sebagai:{' '}
              <strong className="text-humind-ink font-semibold">{previewName}</strong>
              {isAnonymous && (
                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full bg-humind-cobalt text-humind-lime text-[10px] font-semibold">
                  Anonim
                </span>
              )}
            </p>
          </div>

          {/* Legal Identity Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-humind-neutral-100">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="account-fullname" className="block text-xs font-semibold text-humind-ink">
                Nama lengkap legal
              </label>
              <input
                id="account-fullname"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setError('');
                  setSavedMsg('');
                }}
                placeholder="Nama sesuai kartu identitas"
                className="w-full px-4 py-2.5 rounded-xl border border-humind-neutral-200 bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="account-email" className="block text-xs font-semibold text-humind-ink">
                Email akun
              </label>
              <div className="relative">
                <input
                  id="account-email"
                  type="email"
                  value={user?.email || ''}
                  readOnly
                  className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-humind-neutral-200 bg-humind-surface text-sm text-humind-neutral-500 cursor-not-allowed"
                />
                <LockSimple
                  weight="bold"
                  className="w-4 h-4 text-humind-neutral-400 absolute right-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="account-phone" className="block text-xs font-semibold text-humind-ink">
                Nomor HP / WhatsApp pribadi (opsional)
              </label>
              <input
                id="account-phone"
                type="tel"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  setError('');
                  setSavedMsg('');
                }}
                placeholder="08xx-xxxx-xxxx"
                className="w-full px-4 py-2.5 rounded-xl border border-humind-neutral-200 bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent tabular-nums-clean"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200/70 text-xs font-medium text-rose-700"
            >
              <WarningCircle weight="fill" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {savedMsg && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-humind-wellness-50 border border-humind-wellness-100 text-xs font-medium text-humind-wellness-700"
            >
              <CheckCircle weight="fill" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{savedMsg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Button type="submit" variant="ink" size="md">
              Simpan Perubahan
            </Button>
            {user?.updatedAt && (
              <span className="text-[11px] text-humind-neutral-400 tabular-nums-clean">
                Diperbarui {formatOrderDate(user.updatedAt)}
              </span>
            )}
          </div>
        </form>
      </div>

      {/* Right: Account Pathway & Security Password */}
      <aside className="lg:col-span-5 space-y-5">
        <div className="p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06]">
          <div className="bg-white rounded-[22px] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-sans text-sm font-semibold text-humind-ink">Status Akun</h3>
              <Badge variant="primary" size="sm">
                Jalur {user?.pathway === 'partner' ? 'Kampus Mitra' : 'Mandiri'}
              </Badge>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2 py-2 border-b border-humind-neutral-100">
                <span className="text-humind-neutral-500">Peran</span>
                <span className="font-semibold text-humind-ink">Klien / Mahasiswa</span>
              </div>
              <div className="flex items-center justify-between gap-2 py-2 border-b border-humind-neutral-100">
                <span className="text-humind-neutral-500">Bergabung</span>
                <span className="font-semibold text-humind-ink tabular-nums-clean">
                  {user?.createdAt ? formatOrderDate(user.createdAt) : '-'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2">
                <span className="text-humind-neutral-500">Isolasi data mood</span>
                <span className="font-semibold text-humind-wellness-700 inline-flex items-center gap-1">
                  <CheckCircle weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Terpisah per akun</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Password Card */}
        <div className="p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06]">
          <form onSubmit={handleChangePassword} className="bg-white rounded-[22px] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Key weight="fill" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
                <h3 className="font-sans text-sm font-semibold text-humind-ink">Keamanan Kata Sandi</h3>
              </div>
              {!isDemoAccount && (
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="text-xs font-semibold text-humind-neutral-500 hover:text-humind-cobalt inline-flex items-center gap-1"
                >
                  {showPasswords ? (
                    <>
                      <EyeSlash weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sembunyikan</span>
                    </>
                  ) : (
                    <>
                      <Eye weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Lihat</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {isDemoAccount ? (
              <p className="text-xs text-humind-neutral-500 leading-relaxed bg-humind-surface rounded-2xl p-4">
                Kamu sedang memakai akun demo <strong className="text-humind-ink">mahasiswa@humind.id</strong>. Pengubahan kata sandi tersedia pada akun yang didaftarkan melalui halaman Daftar.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="pwd-current" className="block text-xs font-medium text-humind-neutral-600">
                    Kata sandi saat ini
                  </label>
                  <input
                    id="pwd-current"
                    type={showPasswords ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      setPwdError('');
                      setPwdSuccess('');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-humind-neutral-200 bg-white text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pwd-new" className="block text-xs font-medium text-humind-neutral-600">
                    Kata sandi baru
                  </label>
                  <input
                    id="pwd-new"
                    type={showPasswords ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setPwdError('');
                      setPwdSuccess('');
                    }}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-humind-neutral-200 bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pwd-confirm" className="block text-xs font-medium text-humind-neutral-600">
                    Ulangi kata sandi baru
                  </label>
                  <input
                    id="pwd-confirm"
                    type={showPasswords ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setPwdError('');
                      setPwdSuccess('');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-humind-neutral-200 bg-white text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent"
                  />
                </div>

                {pwdError && (
                  <p role="alert" className="text-xs font-medium text-rose-600">
                    {pwdError}
                  </p>
                )}
                {pwdSuccess && (
                  <p role="status" className="text-xs font-medium text-humind-wellness-700">
                    {pwdSuccess}
                  </p>
                )}

                <Button type="submit" variant="outline" size="sm" className="w-full">
                  Perbarui Kata Sandi
                </Button>
              </div>
            )}
          </form>
        </div>
      </aside>
    </div>
  );
}

function EmergencyContactTab({ user, updateProfile }) {
  const [name, setName] = useState(user?.emergencyContact?.name || '');
  const [relation, setRelation] = useState(user?.emergencyContact?.relation || 'Orang Tua / Wali');
  const [phone, setPhone] = useState(user?.emergencyContact?.phone || '');
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setName(user?.emergencyContact?.name || '');
    setRelation(user?.emergencyContact?.relation || 'Orang Tua / Wali');
    setPhone(user?.emergencyContact?.phone || '');
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');

    const res = await updateProfile({
      emergencyContact: {
        name,
        relation,
        phone,
      },
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSavedMsg(
      name.trim()
        ? 'Kontak darurat berhasil disimpan dengan aman.'
        : 'Kontak darurat telah dikosongkan.'
    );
  };

  const handleClear = async () => {
    setName('');
    setPhone('');
    setError('');
    const res = await updateProfile({
      emergencyContact: { name: '', relation: '', phone: '' },
    });
    if (res.ok) {
      setSavedMsg('Kontak darurat telah dihapus dari akunmu.');
    }
  };

  const hasSavedContact = Boolean(user?.emergencyContact?.name && user?.emergencyContact?.phone);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06]">
        <form onSubmit={handleSave} className="bg-white rounded-[22px] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 max-w-lg">
              <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.015em] text-humind-ink">
                Kontak Darurat Pendamping
              </h2>
              <p className="text-xs sm:text-sm text-humind-neutral-500 leading-relaxed">
                Opsional, disimpan privat untuk situasi keselamatan mendesak. Sesuai Kode Etik Psikologi HIMPSI, Humind tidak menghubungi kontak ini kecuali ada ancaman nyata terhadap keselamatan jiwa.
              </p>
            </div>
            <Badge variant={hasSavedContact ? 'success' : 'default'} size="sm">
              {hasSavedContact ? 'Tersimpan' : 'Belum Diatur'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="ec-name" className="block text-xs font-semibold text-humind-ink">
                Nama lengkap kontak darurat
              </label>
              <input
                id="ec-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                  setSavedMsg('');
                }}
                placeholder="Contoh: Ibu Rina Wijaya"
                className="w-full px-4 py-2.5 rounded-xl border border-humind-neutral-200 bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ec-relation" className="block text-xs font-semibold text-humind-ink">
                Hubungan
              </label>
              <select
                id="ec-relation"
                value={relation}
                onChange={(e) => {
                  setRelation(e.target.value);
                  setSavedMsg('');
                }}
                className="w-full px-4 py-2.5 rounded-xl border border-humind-neutral-200 bg-white text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent"
              >
                {EMERGENCY_RELATIONS.map((rel) => (
                  <option key={rel} value={rel}>
                    {rel}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ec-phone" className="block text-xs font-semibold text-humind-ink">
                Nomor telepon / WhatsApp
              </label>
              <input
                id="ec-phone"
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setError('');
                  setSavedMsg('');
                }}
                placeholder="08xx-xxxx-xxxx"
                className="w-full px-4 py-2.5 rounded-xl border border-humind-neutral-200 bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent tabular-nums-clean"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-humind-surface p-4 flex items-start gap-3 text-xs text-humind-neutral-600 leading-relaxed">
            <ShieldCheck weight="fill" className="w-4 h-4 text-humind-cobalt shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Kontak darurat <strong className="text-humind-ink">tidak pernah ditampilkan</strong> di ruang sesi anonim psikolog. Psikolog tetap hanya melihat nama samaranmu.
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200/70 text-xs font-medium text-rose-700"
            >
              <WarningCircle weight="fill" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {savedMsg && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-humind-wellness-50 border border-humind-wellness-100 text-xs font-medium text-humind-wellness-700"
            >
              <CheckCircle weight="fill" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{savedMsg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="ink" size="md">
              Simpan Kontak Darurat
            </Button>
            {hasSavedContact && (
              <Button type="button" variant="outline" size="md" onClick={handleClear}>
                Hapus Kontak
              </Button>
            )}
          </div>
        </form>
      </div>

      {/* Right: Persistent 24/7 Hotlines */}
      <aside className="lg:col-span-5">
        <div className="rounded-[28px] bg-humind-cobalt text-white p-6 sm:p-7 space-y-5 shadow-soft">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-humind-lime">
              Bukan Layanan IGD
            </p>
            <h3 className="font-display text-xl font-semibold text-white">
              Hotline Darurat 24 Jam
            </h3>
            <p className="text-xs text-white/80 leading-relaxed">
              Jika kamu atau orang terdekat sedang berada dalam kondisi krisis akut, segera hubungi layanan darurat berikut.
            </p>
          </div>

          <div className="space-y-2.5">
            {EMERGENCY_HOTLINES.map((line) => (
              <div
                key={line.name}
                className="rounded-2xl bg-white/10 border border-white/15 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white">{line.name}</p>
                  <p className="text-[11px] text-white/75 mt-0.5">{line.note}</p>
                </div>
                <span className="shrink-0 text-xs font-bold text-humind-lime tabular-nums-clean">
                  {line.number}
                </span>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

function PaymentsHistoryTab({ orders }) {
  const [filter, setFilter] = useState('all');
  const [expandedId, setExpandedId] = useState(null);

  const summary = useMemo(() => {
    const settled = orders.filter(
      (o) => o.order_status === 'paid' || o.order_status === 'completed'
    );
    const totalPaid = settled.reduce(
      (sum, o) => sum + Number(o.transaction?.gross_amount_idr || 0),
      0
    );
    const remainingQuota = orders.reduce(
      (sum, o) => sum + (o.order_status === 'paid' ? Number(o.remaining_sessions || 0) : 0),
      0
    );
    return {
      totalPaid,
      settledCount: settled.length,
      remainingQuota,
      totalCount: orders.length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (filter === 'all') return orders;
    return orders.filter((o) => o.order_status === filter);
  }, [orders, filter]);

  return (
    <div className="space-y-6">
      {/* Compact Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-[24px] bg-humind-surface p-5 space-y-1">
          <p className="text-xs font-medium text-humind-neutral-500">Total Pembayaran Lunas</p>
          <p className="font-display text-2xl font-semibold text-humind-ink tabular-nums-clean">
            {formatRupiah(summary.totalPaid)}
          </p>
          <p className="text-[11px] text-humind-neutral-500 tabular-nums-clean">
            Dari {summary.settledCount} transaksi berhasil
          </p>
        </div>

        <div className="rounded-[24px] bg-humind-surface p-5 space-y-1">
          <p className="text-xs font-medium text-humind-neutral-500">Sisa Kuota Bundling Aktif</p>
          <p className="font-display text-2xl font-semibold text-humind-cobalt tabular-nums-clean">
            {summary.remainingQuota} sesi
          </p>
          <Link
            to="/my-schedules"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-humind-cobalt hover:underline"
          >
            <span>Lihat di Jadwal Saya</span>
            <ArrowUpRight weight="bold" className="w-3 h-3" aria-hidden="true" />
          </Link>
        </div>

        <div className="rounded-[24px] bg-humind-surface p-5 space-y-1">
          <p className="text-xs font-medium text-humind-neutral-500">Total Riwayat Order</p>
          <p className="font-display text-2xl font-semibold text-humind-ink tabular-nums-clean">
            {summary.totalCount} order
          </p>
          <p className="text-[11px] text-humind-neutral-500">
            Metode QRIS & Virtual Account
          </p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter status pembayaran">
        {PAYMENT_FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(item.id)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                active
                  ? 'bg-humind-ink text-white'
                  : 'bg-humind-surface text-humind-neutral-700 hover:bg-humind-primary-50 hover:text-humind-cobalt'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Orders List or Empty State */}
      {filteredOrders.length > 0 ? (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const statusMeta = ORDER_STATUS_META[order.order_status] || ORDER_STATUS_META.pending_payment;
            const trx = order.transaction || {};
            const isExpanded = expandedId === order.id;
            const methodLabel = METHOD_LABELS[order.package_method] || order.package_method;
            const paymentLabel = PAYMENT_METHOD_LABELS[trx.payment_method] || trx.payment_method || '-';
            const discountAmount = Math.max(
              0,
              Number(trx.original_price_idr || 0) - Number(trx.gross_amount_idr || 0)
            );

            return (
              <div
                key={order.id}
                className="p-1.5 rounded-[26px] bg-humind-surface ring-1 ring-humind-ink/[0.06]"
              >
                <div className="bg-white rounded-[20px] p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-humind-ink tabular-nums-clean">
                          {order.order_number}
                        </span>
                        <Badge variant={statusMeta.variant} size="sm">
                          {statusMeta.label}
                        </Badge>
                        {order.remaining_sessions > 0 && order.order_status === 'paid' && (
                          <Badge variant="primary" size="sm">
                            Sisa {order.remaining_sessions} sesi
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-humind-ink">
                        Paket {order.session_count}× {methodLabel} ({order.duration_minutes} menit)
                      </p>
                      <p className="text-xs text-humind-neutral-500">
                        {order.psychologist_name} · {formatOrderDate(order.created_at)}
                      </p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <span className="font-display text-lg font-semibold text-humind-ink tabular-nums-clean">
                        {formatRupiah(trx.gross_amount_idr || 0)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : order.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-humind-cobalt hover:text-humind-ink transition-colors"
                      >
                        <span>{isExpanded ? 'Tutup rincian' : 'Rincian invoice'}</span>
                        <CaretDown
                          weight="bold"
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24, ease: EASE_HUMIND }}
                        className="overflow-hidden"
                      >
                        <div className="mt-4 pt-4 border-t border-humind-neutral-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                          <div className="space-y-2">
                            <div className="flex justify-between gap-2">
                              <span className="text-humind-neutral-500">Referensi Invoice</span>
                              <span className="font-semibold text-humind-ink tabular-nums-clean">
                                {trx.payment_gateway_ref || '-'}
                              </span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-humind-neutral-500">Metode Bayar</span>
                              <span className="font-semibold text-humind-ink">{paymentLabel}</span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-humind-neutral-500">Identitas Sesi</span>
                              <span className="font-semibold text-humind-ink">
                                {order.identity_mode === 'anonymous'
                                  ? `Anonim (${order.client_display_name})`
                                  : order.client_display_name}
                              </span>
                            </div>
                            {trx.paid_at && (
                              <div className="flex justify-between gap-2">
                                <span className="text-humind-neutral-500">Waktu Lunas</span>
                                <span className="font-semibold text-humind-ink tabular-nums-clean">
                                  {formatOrderDate(trx.paid_at)}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="rounded-2xl bg-humind-surface p-3.5 space-y-1.5">
                            <div className="flex justify-between gap-2 text-humind-neutral-600">
                              <span>Harga normal</span>
                              <span className="tabular-nums-clean">
                                {formatRupiah(trx.original_price_idr || trx.gross_amount_idr || 0)}
                              </span>
                            </div>
                            {discountAmount > 0 && (
                              <div className="flex justify-between gap-2 text-humind-cobalt font-semibold">
                                <span>Diskon bundling ({trx.discount_percentage}%)</span>
                                <span className="tabular-nums-clean">-{formatRupiah(discountAmount)}</span>
                              </div>
                            )}
                            <div className="flex justify-between gap-2 pt-1.5 border-t border-humind-neutral-200/80 font-semibold text-humind-ink">
                              <span>Total tagihan</span>
                              <span className="tabular-nums-clean">
                                {formatRupiah(trx.gross_amount_idr || 0)}
                              </span>
                            </div>
                            <p className="text-[11px] text-humind-neutral-500 pt-1 tabular-nums-clean">
                              Kuota terpakai: {order.used_sessions}/{order.total_sessions} sesi · Sisa: {order.remaining_sessions}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06]">
          <div className="bg-white rounded-[22px] p-8 sm:p-12 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
              <Receipt weight="fill" className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="font-display text-xl font-semibold text-humind-ink">
                {orders.length === 0
                  ? 'Belum ada riwayat pembayaran.'
                  : 'Tidak ada transaksi dengan status ini.'}
              </h3>
              <p className="text-xs sm:text-sm text-humind-neutral-500 leading-relaxed">
                {orders.length === 0
                  ? 'Seluruh tagihan QRIS maupun Virtual Account beserta sisa kuota paketmu akan tercatat rapi di sini.'
                  : 'Ubah filter status untuk melihat riwayat order lainnya.'}
              </p>
            </div>
            {orders.length === 0 ? (
              <div className="pt-1">
                <Link to="/psikolog">
                  <ActionPill tone="ink" size="md">
                    Pilih Psikolog
                  </ActionPill>
                </Link>
              </div>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setFilter('all')}>
                Tampilkan Semua
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AccountMoodTab({ user, logs, setLogs, guestCount, onImportGuest, onDismissGuest }) {
  const stats = useMemo(() => computeMoodStats(logs), [logs]);
  const maxDistCount = Math.max(1, ...stats.distribution.map((d) => d.count));

  const handleDeleteEntry = async (entryId) => {
    try {
      await moodApi.remove(entryId);
      setLogs((prev) => prev.filter((l) => l.id !== entryId));
    } catch {
      const next = logs.filter((l) => l.id !== entryId);
      setLogs(saveMoodLogs(user, next));
    }
  };

  const handleClearAll = async () => {
    const current = [...logs];
    setLogs([]);
    clearMoodLogs(user);
    await Promise.allSettled(current.map((item) => moodApi.remove(item.id)));
  };

  return (
    <div className="space-y-6">
      {/* Guest migration banner */}
      {guestCount > 0 && (
        <div className="rounded-[24px] bg-humind-primary-50 border border-humind-primary-100 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-humind-ink">
              Ditemukan {guestCount} catatan mood dari mode tamu
            </p>
            <p className="text-xs text-humind-neutral-600 leading-relaxed">
              Impor ke akun ini agar seluruh riwayatmu tersimpan terpisah khusus untuk akunmu.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button variant="primary" size="sm" onClick={onImportGuest}>
              Impor ke Akun
            </Button>
            <Button variant="ghost" size="sm" onClick={onDismissGuest}>
              Abaikan
            </Button>
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-[24px] bg-humind-surface p-5 space-y-1">
          <p className="text-xs font-medium text-humind-neutral-500">Total Check-In Akun</p>
          <p className="font-display text-2xl font-semibold text-humind-ink tabular-nums-clean">
            {stats.total} catatan
          </p>
          <p className="text-[11px] text-humind-neutral-500">
            Terisolasi untuk akun ini
          </p>
        </div>

        <div className="rounded-[24px] bg-humind-surface p-5 flex items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium text-humind-neutral-500">Rata-rata Suasana Hati</p>
            <p className="font-display text-2xl font-semibold text-humind-cobalt tabular-nums-clean">
              {stats.total > 0 ? `${stats.averageScore} / 5` : '-'}
            </p>
            <p className="text-[11px] text-humind-neutral-500">
              {stats.total > 0
                ? `Cenderung ${MOOD_SHORT_LABELS[Math.round(stats.averageScore)] || 'Netral'}`
                : 'Belum ada data check-in'}
            </p>
          </div>
          {stats.total > 0 && (
            <div className="shrink-0">
              <MoodFaceSvg level={Math.round(stats.averageScore)} size={46} />
            </div>
          )}
        </div>

        <div className="rounded-[24px] bg-humind-surface p-5 space-y-2">
          <p className="text-xs font-medium text-humind-neutral-500">Kebiasaan Baik Tercatat</p>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-humind-ink tabular-nums-clean">
              <Drop weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
              <span>{stats.habits.water}× Air</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-humind-ink tabular-nums-clean">
              <Monitor weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
              <span>{stats.habits.screenBreak}× Rehat</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-humind-ink tabular-nums-clean">
              <Wind weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
              <span>{stats.habits.breathing}× Napas</span>
            </span>
          </div>
        </div>
      </div>

      {/* Distribution + Top Triggers */}
      {stats.total > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 p-2 rounded-[28px] bg-humind-surface ring-1 ring-humind-ink/[0.06]">
            <div className="bg-white rounded-[20px] p-6 space-y-4">
              <h3 className="font-sans text-sm font-semibold text-humind-ink">
                Distribusi Skala Emosi
              </h3>
              <div className="space-y-2.5">
                {stats.distribution.map((row) => {
                  const pct = Math.round((row.count / maxDistCount) * 100);
                  const barColor = (MOOD_PALETTE[row.score] || MOOD_PALETTE[3]).color;
                  return (
                    <div key={row.score} className="flex items-center gap-3 text-xs">
                      <span className="w-24 shrink-0 inline-flex items-center gap-2 font-medium text-humind-neutral-700">
                        <MoodFaceSvg level={row.score} size={22} />
                        <span>{MOOD_SHORT_LABELS[row.score]}</span>
                      </span>
                      <div className="flex-1 h-2.5 rounded-full bg-humind-surface overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${row.count > 0 ? Math.max(8, pct) : 0}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </div>
                      <span className="w-8 text-right font-semibold text-humind-ink tabular-nums-clean">
                        {row.count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 p-2 rounded-[28px] bg-humind-surface ring-1 ring-humind-ink/[0.06]">
            <div className="bg-white rounded-[20px] p-6 space-y-4 h-full flex flex-col justify-between">
              <div className="space-y-3">
                <h3 className="font-sans text-sm font-semibold text-humind-ink">
                  Pemicu Paling Sering
                </h3>
                {stats.topTriggers.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {stats.topTriggers.map((t) => (
                      <span
                        key={t.label}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-humind-surface text-xs font-semibold text-humind-ink"
                      >
                        <span>{t.label}</span>
                        <span className="px-1.5 py-0.5 rounded-full bg-white text-[10px] text-humind-cobalt tabular-nums-clean">
                          {t.count}
                        </span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-humind-neutral-500">
                    Belum ada tag pemicu yang dipilih pada catatanmu.
                  </p>
                )}
              </div>

              <div className="pt-4">
                <Link
                  to="/self-care/mood-tracker"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt hover:text-humind-ink transition-colors"
                >
                  <span>Tambah check-in baru</span>
                  <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Account Log List */}
      <div className="p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06]">
        <div className="bg-white rounded-[22px] p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Notebook weight="fill" className="w-5 h-5 text-humind-cobalt" aria-hidden="true" />
              <h3 className="font-sans text-base font-semibold text-humind-ink">
                Riwayat Check-In Pribadi
              </h3>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/self-care/mood-tracker">
                <Button variant="primary" size="sm">
                  Check-In Baru
                </Button>
              </Link>
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-humind-neutral-500 hover:text-rose-600 transition-colors"
                >
                  <Trash weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Bersihkan semua</span>
                </button>
              )}
            </div>
          </div>

          {logs.length > 0 ? (
            <div className="divide-y divide-humind-neutral-100">
              {logs.map((entry) => {
                const score = entry.mood_score ?? entry.value ?? 3;
                const pal = MOOD_PALETTE[score] || MOOD_PALETTE[3];
                const tags = entry.trigger_tags || entry.tags || [];
                const noteText = entry.notes || entry.note || '';
                const completedHabits = [
                  entry.habit_water && 'Air 2L',
                  entry.habit_screen_break && 'Rehat layar 15m',
                  entry.habit_breathing && 'Napas 60s',
                ].filter(Boolean);

                return (
                  <div key={entry.id} className="py-4 first:pt-1 last:pb-1 flex items-start gap-3.5">
                    <div className="shrink-0 mt-0.5">
                      <MoodFaceSvg level={score} size={38} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-humind-ink">
                            {entry.label}
                          </span>
                          <span
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums-clean border"
                            style={{
                              backgroundColor: pal.tintBg,
                              borderColor: pal.tintBorder,
                              color: pal.textAccent,
                            }}
                          >
                            Skala {score}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] text-humind-neutral-400 tabular-nums-clean">
                          <Clock weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{formatMoodDateTime(entry.logged_at)}</span>
                        </span>
                      </div>

                      {(tags.length > 0 || completedHabits.length > 0) && (
                        <div className="flex flex-wrap gap-1.5">
                          {tags.map((tag) => (
                            <span
                              key={tag}
                              className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-humind-surface text-humind-neutral-700"
                            >
                              {tag}
                            </span>
                          ))}
                          {completedHabits.map((h) => (
                            <span
                              key={h}
                              className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-humind-primary-50 text-humind-cobalt"
                            >
                              {h}
                            </span>
                          ))}
                        </div>
                      )}

                      {noteText && (
                        <p className="text-xs sm:text-sm text-humind-neutral-600 leading-relaxed">
                          {noteText}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteEntry(entry.id)}
                      aria-label={`Hapus catatan mood ${entry.label}`}
                      className="w-8 h-8 rounded-full text-humind-neutral-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0 transition-colors"
                    >
                      <Trash weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm font-semibold text-humind-ink">
                Belum ada catatan mood pada akun ini.
              </p>
              <p className="text-xs text-humind-neutral-500 max-w-md mx-auto leading-relaxed">
                Check-in harianmu akan tersimpan terpisah dari akun lain dan tamu di perangkat ini.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ClientAccountPage() {
  const { user, displayName, updateProfile, changePassword } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab');
  const validTab = TABS.some((t) => t.id === initialTab) ? initialTab : 'identity';
  const [activeTab, setActiveTab] = useState(validTab);

  const [moodLogs, setMoodLogs] = useState([]);
  const [guestCount, setGuestCount] = useState(() => getGuestMoodLogs().length);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && TABS.some((t) => t.id === paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setGuestCount(getGuestMoodLogs().length);
    if (!user?.id) {
      setMoodLogs([]);
      setOrders([]);
      return undefined;
    }

    moodApi
      .list()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setMoodLogs(rows);
      })
      .catch(() => {
        if (active) setMoodLogs(loadMoodLogs(user));
      });

    bookingApi
      .listMyOrders()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data.map(mapBackendOrder) : [];
        setOrders(rows);
      })
      .catch(() => {
        if (active) setOrders([]);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'identity') {
      searchParams.delete('tab');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ tab: tabId }, { replace: true });
    }
  };

  const handleImportGuest = async () => {
    const guestItems = getGuestMoodLogs();
    if (guestItems.length === 0) return;
    try {
      const payload = guestItems.slice(0, 30).map((item) => ({
        client_local_id: String(item.id || `local-${Date.now()}-${Math.random()}`),
        mood_score: Number(item.mood_score || 3),
        trigger_tags: Array.isArray(item.trigger_tags) ? item.trigger_tags.slice(0, 3) : [],
        habit_water: Boolean(item.habit_water),
        habit_screen_break: Boolean(item.habit_screen_break),
        habit_breathing: Boolean(item.habit_breathing),
        notes: item.notes || '',
        logged_at: item.logged_at || new Date().toISOString(),
      }));
      await moodApi.sync(payload);
      clearGuestMoodLogs();
      setGuestCount(0);
      const res = await moodApi.list();
      if (Array.isArray(res?.data)) setMoodLogs(res.data);
    } catch {
      const merged = mergeGuestMoodLogsIntoUser(user);
      setMoodLogs(merged);
      setGuestCount(0);
    }
  };

  const handleDismissGuest = () => {
    clearGuestMoodLogs();
    setGuestCount(0);
  };

  const paidOrdersCount = orders.filter(
    (o) => o.order_status === 'paid' || o.order_status === 'completed'
  ).length;

  return (
    <div className="bg-white pb-16">
      {/* Framed Cobalt Header */}
      <section className="px-3 sm:px-5 lg:px-6 pt-1 pb-8">
        <div className="max-w-[1400px] mx-auto rounded-[28px] sm:rounded-[36px] bg-humind-cobalt text-white p-7 sm:p-10 lg:p-14 shadow-hero flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/15 text-xs font-semibold text-white">
                  {user?.isAnonymous ? (
                    <EyeSlash weight="fill" className="w-3.5 h-3.5 text-humind-lime" aria-hidden="true" />
                  ) : (
                    <UserCircle weight="fill" className="w-3.5 h-3.5 text-humind-lime" aria-hidden="true" />
                  )}
                  <span>{user?.isAnonymous ? 'Mode Anonim Aktif' : 'Nama Asli Aktif'}</span>
                </span>
                <span className="text-xs text-white/75 truncate">{user?.email}</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-semibold tracking-[-0.015em] leading-[1.12] text-white">
                Akun & privasi{' '}
                <span className="text-humind-lime">{displayName}.</span>
              </h1>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-[54ch]">
                Kelola identitas ruang konseling, kontak darurat opsional, riwayat pembayaran, serta catatan Daily Mood Tracker yang terpisah khusus untuk akunmu.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-end">
            <Link
              to="/my-schedules"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-semibold text-white bg-humind-ink/30 hover:bg-humind-ink/50 ring-1 ring-white/25 transition-colors whitespace-nowrap"
            >
              <CalendarBlank weight="fill" className="w-4 h-4 text-humind-lime" aria-hidden="true" />
              <span>Jadwal Saya</span>
            </Link>
            <Link
              to="/self-care/mood-tracker"
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-full"
            >
              <ActionPill tone="white" size="md">
                Check-In Mood
              </ActionPill>
            </Link>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        {/* Tab Switcher */}
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Navigasi pengaturan akun"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const badgeCount =
              tab.id === 'payments' ? paidOrdersCount : tab.id === 'mood' ? moodLogs.length : null;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                  active
                    ? 'bg-humind-ink text-white shadow-soft'
                    : 'bg-humind-surface text-humind-neutral-700 hover:bg-humind-primary-50 hover:text-humind-cobalt'
                }`}
              >
                <Icon
                  weight="fill"
                  className={`w-4 h-4 ${active ? 'text-humind-lime' : 'text-humind-cobalt'}`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                {badgeCount !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums-clean ${
                      active ? 'bg-white/15 text-white' : 'bg-white text-humind-neutral-600'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: EASE_HUMIND }}
          >
            {activeTab === 'identity' && (
              <IdentityPrivacyTab
                user={user}
                updateProfile={updateProfile}
                changePassword={changePassword}
              />
            )}
            {activeTab === 'emergency' && (
              <EmergencyContactTab user={user} updateProfile={updateProfile} />
            )}
            {activeTab === 'payments' && <PaymentsHistoryTab orders={orders} />}
            {activeTab === 'mood' && (
              <AccountMoodTab
                user={user}
                logs={moodLogs}
                setLogs={setMoodLogs}
                guestCount={guestCount}
                onImportGuest={handleImportGuest}
                onDismissGuest={handleDismissGuest}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  );
}
