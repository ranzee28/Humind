
import React, { useState } from 'react';
import {
  User,
  LockKey,
  Bell,
  Monitor,
  ShieldCheck,
  FloppyDisk,
  Eye,
  EyeSlash,
  Info,
} from '@phosphor-icons/react';
import { useAuth } from '../../../context/AuthContext';

function SettingsSection({ icon: Icon, title, description, children }) {
  return (
    <section className="rounded-2xl border border-humind-neutral-200 bg-white shadow-sm">
      <div className="flex items-start gap-3 border-b border-slate-100 p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-humind-primary-50 text-humind-cobalt">
          <Icon size={21} weight="duotone" />
        </div>
        <div>
          <h2 className="font-bold text-humind-ink">{title}</h2>
          <p className="mt-1 text-sm text-humind-neutral-500">
            {description}
          </p>
        </div>
      </div>
      <div className="space-y-5 p-5">{children}</div>
    </section>
  );
}

function Field({ label, value, onChange, type = 'text', placeholder }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-humind-cobalt focus:ring-2 focus:ring-blue-100"
      />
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
  const { user, displayName } = useAuth();

  const [profile, setProfile] = useState({
    name: displayName || user?.fullName || 'Administrator Humind',
    email: user?.email || 'admin@humind.id',
  });

  const [password, setPassword] = useState({
    current: '',
    next: '',
    confirmation: '',
  });

  const [showPassword, setShowPassword] = useState(false);

  const [preferences, setPreferences] = useState({
    emailNotifications: true,
    activityNotifications: true,
    compactTable: false,
  });

  const [message, setMessage] = useState('');

  const updateProfile = (field, value) => {
    setProfile((previous) => ({ ...previous, [field]: value }));
    setMessage('');
  };

  const updatePreference = (field, value) => {
    setPreferences((previous) => ({ ...previous, [field]: value }));
  };

  const saveProfile = (event) => {
    event.preventDefault();

    if (!profile.name.trim() || !profile.email.trim()) {
      setMessage('Nama dan email wajib diisi.');
      return;
    }

    setMessage(
      'Profil berhasil disimpan pada tampilan sementara. Data belum dikirim ke backend.'
    );
  };

  const changePassword = (event) => {
    event.preventDefault();

    if (!password.current || !password.next || !password.confirmation) {
      setMessage('Lengkapi seluruh kolom kata sandi.');
      return;
    }

    if (password.next.length < 8) {
      setMessage('Kata sandi baru minimal 8 karakter.');
      return;
    }

    if (password.next !== password.confirmation) {
      setMessage('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setMessage(
      'Simulasi perubahan kata sandi berhasil. Kata sandi asli belum diubah.'
    );

    setPassword({ current: '', next: '', confirmation: '' });
  };

  const resetPreferences = () => {
    setPreferences({
      emailNotifications: true,
      activityNotifications: true,
      compactTable: false,
    });
    setMessage('Preferensi berhasil dikembalikan ke pengaturan awal.');
  };

  return (
    <div className="space-y-7">
      {/* Heading */}
      <section>
        <p className="text-sm text-humind-neutral-500">
          Administration / Pengaturan
        </p>
        <h1 className="mt-1 text-2xl font-bold text-humind-ink sm:text-3xl">
          Pengaturan Admin
        </h1>
        <p className="mt-2 text-sm text-humind-neutral-500">
          Kelola profil, keamanan akun, dan preferensi Admin Panel Humind.
        </p>
      </section>

      {/* Feedback */}
      {message && (
        <div
          role="status"
          className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700"
        >
          {message}
        </div>
      )}

      {/* Profile */}
      <SettingsSection
        icon={User}
        title="Profil Administrator"
        description="Informasi dasar akun administrator."
      >
        <form onSubmit={saveProfile} className="space-y-4">
          <Field
            label="Nama Lengkap"
            value={profile.name}
            onChange={(event) => updateProfile('name', event.target.value)}
            placeholder="Masukkan nama administrator"
          />

          <Field
            label="Email"
            type="email"
            value={profile.email}
            onChange={(event) => updateProfile('email', event.target.value)}
            placeholder="admin@humind.id"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              className="flex items-center gap-2 rounded-xl bg-humind-cobalt px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              <FloppyDisk size={18} />
              Simpan Profil
            </button>
          </div>
        </form>
      </SettingsSection>

      {/* Security */}
      <SettingsSection
        icon={ShieldCheck}
        title="Keamanan Akun"
        description="Pengaturan kata sandi administrator."
      >
        <form onSubmit={changePassword} className="space-y-4">
          <Field
            label="Kata Sandi Saat Ini"
            type={showPassword ? 'text' : 'password'}
            value={password.current}
            onChange={(event) =>
              setPassword((previous) => ({
                ...previous,
                current: event.target.value,
              }))
            }
            placeholder="Masukkan kata sandi saat ini"
          />

          <Field
            label="Kata Sandi Baru"
            type={showPassword ? 'text' : 'password'}
            value={password.next}
            onChange={(event) =>
              setPassword((previous) => ({
                ...previous,
                next: event.target.value,
              }))
            }
            placeholder="Minimal 8 karakter"
          />

          <Field
            label="Konfirmasi Kata Sandi Baru"
            type={showPassword ? 'text' : 'password'}
            value={password.confirmation}
            onChange={(event) =>
              setPassword((previous) => ({
                ...previous,
                confirmation: event.target.value,
              }))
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
              className="flex items-center gap-2 rounded-xl bg-humind-cobalt px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              <LockKey size={18} />
              Ubah Kata Sandi
            </button>
          </div>
        </form>
      </SettingsSection>

      {/* Notifications */}
      <SettingsSection
        icon={Bell}
        title="Preferensi Notifikasi"
        description="Atur notifikasi yang ditampilkan pada panel."
      >
        <Toggle
          label="Notifikasi Email"
          description="Simulasi pemberitahuan melalui email."
          checked={preferences.emailNotifications}
          onChange={(value) =>
            updatePreference('emailNotifications', value)
          }
        />

        <div className="border-t border-slate-100" />

        <Toggle
          label="Notifikasi Aktivitas"
          description="Pemberitahuan aktivitas pengguna dan konseling."
          checked={preferences.activityNotifications}
          onChange={(value) =>
            updatePreference('activityNotifications', value)
          }
        />
      </SettingsSection>

      {/* Appearance */}
      <SettingsSection
        icon={Monitor}
        title="Preferensi Tampilan"
        description="Pengaturan tampilan tabel Admin Panel."
      >
        <Toggle
          label="Tampilan Tabel Ringkas"
          description="Preferensi tampilan tabel yang lebih padat."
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
        title="Informasi Aplikasi"
        description="Informasi dasar platform Humind."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-400">Nama Aplikasi</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              Humind
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Panel</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              Administration Panel
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Versi</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              1.0.0
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Status</p>
            <span className="mt-1 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Development
            </span>
          </div>
        </div>
      </SettingsSection>

      <p className="text-xs text-slate-400">
        Catatan: Pengaturan ini masih berupa simulasi frontend. Perubahan profil,
        kata sandi, dan preferensi belum disimpan secara permanen.
      </p>
    </div>
  );
}
