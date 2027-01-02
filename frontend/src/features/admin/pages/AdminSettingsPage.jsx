import React, { useEffect, useState } from 'react';
import {
  User,
  LockKey,
  Monitor,
  ShieldCheck,
  FloppyDisk,
  Eye,
  EyeSlash,
  Info,
  CheckCircle,
  XCircle,
} from '@phosphor-icons/react';
import { useAuth } from '../../../context/AuthContext';
import { authApi } from '../../../lib/humindApi';

const PREFS_STORAGE_KEY = 'humind_admin_ui_preferences_v1';

const DEFAULT_PREFS = {
  compactTable: false,
};

function loadPreferences() {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function SettingsSection({ icon: Icon, title, description, children }) {
  return (
    <section className="rounded-2xl border border-humind-neutral-200 bg-white shadow-sm">
      <div className="flex items-start gap-3 border-b border-slate-100 p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-humind-primary-50 text-humind-cobalt">
          <Icon size={21} weight="duotone" />
        </div>
        <div>
          <h2 className="font-bold text-humind-ink">{title}</h2>
          <p className="mt-1 text-sm text-humind-neutral-500">{description}</p>
        </div>
      </div>
      <div className="space-y-5 p-5">{children}</div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  readOnly = false,
  helperText,
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition ${
          readOnly
            ? 'cursor-not-allowed bg-slate-50 text-slate-500'
            : 'focus:border-humind-cobalt focus:ring-2 focus:ring-blue-100'
        }`}
      />
      {helperText && <p className="mt-1 text-xs text-slate-400">{helperText}</p>}
    </label>
  );
}

function Toggle({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-semibold text-slate-700">{label}</p>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked ? 'bg-humind-cobalt' : 'bg-slate-300'
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
            checked ? 'left-6' : 'left-1'
          }`}
        />
      </button>
    </div>
  );
}

export default function AdminSettingsPage() {
  const { user, refreshUser } = useAuth();

  const [profile, setProfile] = useState({
    legal_full_name: user?.legalFullName || user?.fullName || '',
    phone_number: user?.phoneNumber || '',
    email: user?.email || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [password, setPassword] = useState({
    current_password: '',
    new_password: '',
    confirmation: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [preferences, setPreferences] = useState(() => loadPreferences());
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!user) return;
    setProfile({
      legal_full_name: user.legalFullName || user.fullName || '',
      phone_number: user.phoneNumber || '',
      email: user.email || '',
    });
  }, [user]);

  const showToast = (type, message) => {
    setFeedback({ type, message });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const cleanName = profile.legal_full_name.trim();
    if (cleanName.length < 2) {
      showToast('error', 'Nama lengkap minimal 2 karakter.');
      return;
    }

    setSavingProfile(true);
    setFeedback(null);
    try {
      await authApi.updateMe({
        legal_full_name: cleanName,
        phone_number: profile.phone_number.trim(),
      });
      if (typeof refreshUser === 'function') {
        await refreshUser();
      }
      showToast('success', 'Profil administrator berhasil diperbarui.');
    } catch (err) {
      showToast('error', err?.message || 'Gagal memperbarui profil administrator.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!password.current_password || !password.new_password || !password.confirmation) {
      showToast('error', 'Lengkapi seluruh kolom kata sandi.');
      return;
    }
    if (password.new_password.length < 6) {
      showToast('error', 'Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (password.new_password !== password.confirmation) {
      showToast('error', 'Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setSavingPassword(true);
    setFeedback(null);
    try {
      await authApi.changePassword({
        current_password: password.current_password,
        new_password: password.new_password,
      });
      setPassword({ current_password: '', new_password: '', confirmation: '' });
      showToast('success', 'Kata sandi berhasil diperbarui.');
    } catch (err) {
      showToast('error', err?.message || 'Gagal memperbarui kata sandi.');
    } finally {
      setSavingPassword(false);
    }
  };

  const updatePreference = (field, value) => {
    const next = { ...preferences, [field]: value };
    setPreferences(next);
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
      showToast('success', 'Preferensi tampilan disimpan di perangkat ini.');
    } catch {
      showToast('error', 'Gagal menyimpan preferensi tampilan.');
    }
  };

  const resetPreferences = () => {
    setPreferences(DEFAULT_PREFS);
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(DEFAULT_PREFS));
    } catch {
      // ignore storage quota errors
    }
    showToast('success', 'Preferensi tampilan dikembalikan ke pengaturan awal.');
  };

  return (
    <div className="space-y-7">
      {/* Heading */}
      <section>
        <p className="text-sm text-humind-neutral-500">Administration / Pengaturan</p>
        <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
          Pengaturan Admin
        </h1>
        <p className="mt-1 text-sm text-humind-neutral-500">
          Kelola profil asli akun administrator, ubah kata sandi, dan atur preferensi tampilan panel.
        </p>
      </section>

      {/* Feedback */}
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

      {/* Profile */}
      <SettingsSection
        icon={User}
        title="Profil Administrator"
        description="Perubahan tersimpan langsung ke profil akun Humind."
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <Field
            label="Nama Lengkap"
            value={profile.legal_full_name}
            onChange={(e) => setProfile({ ...profile, legal_full_name: e.target.value })}
            placeholder="Masukkan nama lengkap administrator"
          />

          <Field
            label="Nomor Telepon"
            value={profile.phone_number}
            onChange={(e) => setProfile({ ...profile, phone_number: e.target.value })}
            placeholder="08xxxxxxxxxx"
          />

          <Field
            label="Email Akun"
            type="email"
            value={profile.email}
            readOnly
            helperText="Alamat email dikunci demi keamanan akun administrator."
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="flex items-center gap-2 rounded-xl bg-humind-cobalt px-5 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              <FloppyDisk size={18} />
              {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          </div>
        </form>
      </SettingsSection>

      {/* Security */}
      <SettingsSection
        icon={ShieldCheck}
        title="Keamanan Akun"
        description="Perbarui kata sandi login akun administrator di Supabase Auth."
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <Field
            label="Kata Sandi Saat Ini"
            type={showPassword ? 'text' : 'password'}
            value={password.current_password}
            onChange={(e) =>
              setPassword((prev) => ({ ...prev, current_password: e.target.value }))
            }
            placeholder="Masukkan kata sandi saat ini"
          />

          <Field
            label="Kata Sandi Baru"
            type={showPassword ? 'text' : 'password'}
            value={password.new_password}
            onChange={(e) =>
              setPassword((prev) => ({ ...prev, new_password: e.target.value }))
            }
            placeholder="Minimal 6 karakter"
          />

          <Field
            label="Konfirmasi Kata Sandi Baru"
            type={showPassword ? 'text' : 'password'}
            value={password.confirmation}
            onChange={(e) =>
              setPassword((prev) => ({ ...prev, confirmation: e.target.value }))
            }
            placeholder="Ulangi kata sandi baru"
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="flex items-center gap-2 text-xs font-semibold text-humind-cobalt"
          >
            {showPassword ? <EyeSlash size={17} /> : <Eye size={17} />}
            {showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          </button>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPassword}
              className="flex items-center gap-2 rounded-xl bg-humind-cobalt px-5 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              <LockKey size={18} />
              {savingPassword ? 'Memproses...' : 'Ubah Kata Sandi'}
            </button>
          </div>
        </form>
      </SettingsSection>

      {/* Appearance */}
      <SettingsSection
        icon={Monitor}
        title="Preferensi Tampilan"
        description="Disimpan secara lokal pada browser perangkat ini."
      >
        <Toggle
          label="Tampilan Tabel Ringkas"
          description="Simpan preferensi tampilan tabel yang lebih padat."
          checked={preferences.compactTable}
          onChange={(value) => updatePreference('compactTable', value)}
        />

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={resetPreferences}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Reset Preferensi
          </button>
        </div>
      </SettingsSection>

      {/* Application Information */}
      <SettingsSection
        icon={Info}
        title="Informasi Panel"
        description="Ringkasan konfigurasi Admin Panel Humind."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-400">Platform</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">Humind</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Panel</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">Administration Panel</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Skema Referensi</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">v2.0.0</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Status API</p>
            <span className="mt-1 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Terhubung
            </span>
          </div>
        </div>
      </SettingsSection>
    </div>
  );
}
