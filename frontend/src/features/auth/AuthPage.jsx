import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Eye,
  EyeSlash,
  GraduationCap,
  User,
  Shuffle,
  ShieldCheck,
  Stethoscope,
  X,
} from '@phosphor-icons/react';
import HumindLogo from '../../components/common/HumindLogo';
import Button from '../../components/common/Button';
import AuthIllustrationSlider from './AuthIllustrationSlider';
import { useAuth, CALM_ALIAS_SUGGESTIONS, validateAlias } from '../../context/AuthContext';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

export default function AuthPage({ initialMode = 'login' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, login, register, loginDemo, loginDemoPsychologist } = useAuth();

  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [showCampusModal, setShowCampusModal] = useState(false);

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [alias, setAlias] = useState('Kawan Biru');

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setErrors({});
    setFormError('');
  }, [initialMode]);

const redirectAfterAuth = (authenticatedUser = user) => {
  // Admin diarahkan ke Admin Panel
  if (authenticatedUser?.role === 'admin') {
    navigate('/admin', { replace: true });
    return;
  }

  // Psikolog diarahkan ke halaman psikolog
  if (authenticatedUser?.role === 'psychologist') {
    const target =
      location.state?.from &&
      location.state.from.startsWith('/psychologist')
        ? location.state.from
        : '/psychologist';

    navigate(target, { replace: true });
    return;
  }

  // Mahasiswa/client tetap menggunakan alur sebelumnya
  const target =
    location.state?.from &&
    !location.state.from.startsWith('/psychologist') &&
    !location.state.from.startsWith('/admin')
      ? location.state.from
      : '/psychologists';

  const nextState = location.state?.pendingPsychologistId
    ? { pendingPsychologistId: location.state.pendingPsychologistId }
    : undefined;

  navigate(target, { replace: true, state: nextState });
};

  // Redirect if already signed in
  useEffect(() => {
    if (isAuthenticated && user) {
      redirectAfterAuth(user);
    }
  }, [isAuthenticated, user]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrors({});
    setFormError('');
    navigate(nextMode === 'login' ? '/login' : '/register', {
      replace: true,
      state: location.state,
    });
  };

  const handleRandomAlias = () => {
    const others = CALM_ALIAS_SUGGESTIONS.filter((a) => a !== alias);
    const chosen = others[Math.floor(Math.random() * others.length)] || 'Kawan Biru';
    setAlias(chosen);
    setErrors((prev) => ({ ...prev, alias: '' }));
  };

  const validate = () => {
    const nextErrors = {};
    const cleanEmail = email.trim();

    if (mode === 'register' && fullName.trim().length < 2) {
      nextErrors.fullName = 'Masukkan nama lengkap minimal 2 karakter.';
    }

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'Masukkan alamat email yang valid.';
    }

    if (password.length < 6) {
      nextErrors.password = 'Kata sandi minimal 6 karakter.';
    }

    if (mode === 'register' && isAnonymous) {
      const aliasErr = validateAlias(alias);
      if (aliasErr) {
        nextErrors.alias = aliasErr;
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (!validate()) return;

    if (mode === 'login') {
      const res = login({ email, password });
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      redirectAfterAuth(res.user);
    } else {
      const res = register({ fullName, email, password, isAnonymous, alias });
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      redirectAfterAuth(res.user);
    }
  };

  const handleDemoLogin = () => {
    const res = loginDemo();
    redirectAfterAuth(res.user);
  };

  const handleDemoPsychologistLogin = () => {
    const res = loginDemoPsychologist('psy-01');
    redirectAfterAuth(res.user);
  };

  return (
    <div className="min-h-[100dvh] bg-white text-humind-ink flex flex-col">
      <div className="humind-grain-overlay" aria-hidden="true" />

      <div className="flex-1 max-w-[1440px] w-full mx-auto p-3 sm:p-5 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left Column: Framed Cobalt Auto-Sliding Editorial Illustrations */}
        <div className="lg:col-span-6 order-2 lg:order-1 min-h-[420px] lg:min-h-[calc(100dvh-48px)]">
          <AuthIllustrationSlider />
        </div>

        {/* Right Column: Focused Auth + Anonymous Mode Setup */}
        <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col justify-between px-3 sm:px-8 lg:px-12 py-4 sm:py-6">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/"
              className="group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-xl"
              aria-label="Kembali ke beranda Humind"
            >
              <HumindLogo variant="light" />
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-neutral-600 hover:text-humind-ink transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Beranda</span>
            </Link>
          </div>

          {/* Center Form Area */}
          <div className="w-full max-w-[440px] mx-auto my-8 lg:my-auto py-4 space-y-6">
            {/* Pathway Selector per PRD 1.1 (Mahasiswa Mandiri vs Kampus Mitra) */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-humind-surface">
              <div className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white text-humind-ink text-xs font-semibold shadow-sm">
                <User weight="duotone" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
                <span>Mandiri</span>
              </div>
              <button
                type="button"
                onClick={() => setShowCampusModal(true)}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-humind-neutral-600 hover:text-humind-ink text-xs font-semibold transition-colors"
              >
                <GraduationCap weight="duotone" className="w-4 h-4 text-humind-neutral-500 shrink-0" aria-hidden="true" />
                <span>Kampus Mitra</span>
                <span className="px-1.5 py-0.5 text-[9px] font-semibold rounded-md bg-humind-primary-50 text-humind-cobalt">
                  Segera
                </span>
              </button>
            </div>

            {/* Heading + Mode Switch */}
            <div className="space-y-2">
              <h1 className="font-display text-3xl sm:text-[34px] font-semibold tracking-[-0.015em] leading-[1.14] text-humind-ink">
                {mode === 'login' ? 'Selamat datang kembali.' : 'Mulai ruang amanmu.'}
              </h1>
              <p className="text-sm text-humind-neutral-600 leading-relaxed">
                {mode === 'login'
                  ? 'Masuk untuk melihat jadwal konseling dan melanjutkan sesi bersama psikologmu.'
                  : 'Daftar dalam hitungan detik. Kamu bebas memilih pakai nama asli atau Mode Curhat Anonim.'}
              </p>
            </div>

            {/* Auth Mode Tabs */}
            <div className="flex items-center gap-6 border-b border-humind-neutral-200/80">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`pb-3 text-sm font-semibold border-b-2 transition-colors -mb-[1px] ${
                  mode === 'login'
                    ? 'border-humind-cobalt text-humind-cobalt'
                    : 'border-transparent text-humind-neutral-500 hover:text-humind-ink'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`pb-3 text-sm font-semibold border-b-2 transition-colors -mb-[1px] ${
                  mode === 'register'
                    ? 'border-humind-cobalt text-humind-cobalt'
                    : 'border-transparent text-humind-neutral-500 hover:text-humind-ink'
                }`}
              >
                Daftar Akun
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {location.state?.notice && !formError && (
                <div
                  role="status"
                  className="p-3.5 rounded-2xl bg-humind-primary-50 border border-humind-primary-100 text-xs font-medium text-humind-ink leading-relaxed"
                >
                  {location.state.notice}
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-[#FFF6F6] border border-rose-200/80 text-xs font-medium text-rose-700 leading-relaxed"
                >
                  {formError}
                </div>
              )}

              {mode === 'register' && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-fullname" className="block text-xs font-semibold text-humind-ink">
                    Nama lengkap
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors((p) => ({ ...p, fullName: '' }));
                    }}
                    placeholder="Untuk verifikasi akun (tidak tampil jika anonim)"
                    className={`w-full px-4 py-3 rounded-xl border bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent ${
                      errors.fullName ? 'border-rose-400' : 'border-humind-neutral-200'
                    }`}
                  />
                  {errors.fullName && (
                    <p className="text-xs font-medium text-rose-600">{errors.fullName}</p>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-xs font-semibold text-humind-ink">
                  Alamat email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                  }}
                  placeholder="nama@email.com"
                  className={`w-full px-4 py-3 rounded-xl border bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent ${
                    errors.email ? 'border-rose-400' : 'border-humind-neutral-200'
                  }`}
                />
                {errors.email && (
                  <p className="text-xs font-medium text-rose-600">{errors.email}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-humind-ink">
                  Kata sandi
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors((p) => ({ ...p, password: '' }));
                    }}
                    placeholder="Minimal 6 karakter"
                    className={`w-full pl-4 pr-11 py-3 rounded-xl border bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent ${
                      errors.password ? 'border-rose-400' : 'border-humind-neutral-200'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-humind-neutral-500 hover:text-humind-ink flex items-center justify-center"
                  >
                    {showPassword ? (
                      <EyeSlash weight="bold" className="w-4 h-4" />
                    ) : (
                      <Eye weight="bold" className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs font-medium text-rose-600">{errors.password}</p>
                )}
              </div>

              {/* Mode Curhat Anonim Setup (Register Mode) */}
              {mode === 'register' && (
                <div className="rounded-2xl bg-humind-surface p-4 space-y-3 border border-humind-neutral-200/70">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <EyeSlash
                        weight="duotone"
                        className="w-5 h-5 text-humind-cobalt shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs font-semibold text-humind-ink">
                          Mode Curhat Anonim
                        </p>
                        <p className="text-[11px] text-humind-neutral-500 leading-relaxed mt-0.5">
                          Sembunyikan nama aslimu dari psikolog dengan nama samaran pilihanmu.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isAnonymous}
                      aria-label="Aktifkan Mode Curhat Anonim"
                      onClick={() => {
                        setIsAnonymous((prev) => !prev);
                        setErrors((p) => ({ ...p, alias: '' }));
                      }}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                        isAnonymous ? 'bg-humind-cobalt' : 'bg-humind-neutral-300'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          isAnonymous ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {isAnonymous && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between">
                        <label htmlFor="auth-alias" className="text-xs font-semibold text-humind-ink">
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
                        id="auth-alias"
                        type="text"
                        value={alias}
                        maxLength={28}
                        onChange={(e) => {
                          setAlias(e.target.value);
                          if (errors.alias) setErrors((p) => ({ ...p, alias: '' }));
                        }}
                        placeholder="Contoh: Kawan Biru, Pelajar Rehat"
                        className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent ${
                          errors.alias ? 'border-rose-400' : 'border-humind-neutral-200'
                        }`}
                      />
                      {errors.alias ? (
                        <p className="text-xs font-medium text-rose-600">{errors.alias}</p>
                      ) : (
                        <p className="text-[11px] text-humind-neutral-500">
                          Tampil ke psikolog sebagai:{' '}
                          <strong className="text-humind-ink">{alias.trim() || 'Kawan Biru'}</strong>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2 space-y-2.5">
                <Button type="submit" variant="ink" size="lg" className="w-full">
                  {mode === 'login' ? 'Masuk ke Humind' : 'Buat Akun & Lanjutkan'}
                </Button>

                {mode === 'login' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleDemoLogin}
                      className="w-full py-2.5 px-3.5 rounded-full border border-humind-neutral-200 bg-white hover:bg-humind-surface text-xs font-semibold text-humind-neutral-700 hover:text-humind-ink transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <User weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt shrink-0" aria-hidden="true" />
                      <span>Demo Mahasiswa</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDemoPsychologistLogin}
                      className="w-full py-2.5 px-3.5 rounded-full border border-humind-primary-200 bg-humind-primary-50/60 hover:bg-humind-primary-50 text-xs font-semibold text-humind-cobalt transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <Stethoscope weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt shrink-0" aria-hidden="true" />
                      <span>Demo Psikolog</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleDemoLogin}
                    className="w-full py-2.5 px-4 rounded-full border border-humind-neutral-200 bg-white hover:bg-humind-surface text-xs font-semibold text-humind-neutral-700 hover:text-humind-ink transition-colors"
                  >
                    Coba Masuk Cepat (Akun Demo Mahasiswa)
                  </button>
                )}

                {mode === 'login' && (
                  <p className="text-[11px] text-humind-neutral-500 text-center leading-relaxed pt-1">
                    Psikolog mitra terverifikasi SIPP dapat langsung masuk di sini dengan akun terdaftar (contoh demo:{' '}
                    <span className="font-semibold text-humind-neutral-700">psikolog@humind.id</span> /{' '}
                    <span className="font-semibold text-humind-neutral-700">password123</span>).
                  </p>
                )}
              </div>
            </form>
          </div>

          {/* Bottom Calm Privacy Note */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-humind-neutral-100 text-[11px] text-humind-neutral-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck weight="duotone" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
              <span>Dilindungi UU PDP & Kode Etik HIMPSI</span>
            </span>
            <Link to="/wellness/grounding" className="font-semibold text-humind-cobalt hover:text-humind-ink whitespace-nowrap">
              Butuh napas 60s?
            </Link>
          </div>
        </div>
      </div>

      {/* Campus Partner Coming Soon Modal (PRD 1.1) */}
      <AnimatePresence>
        {showCampusModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-humind-ink/60 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            onClick={() => setShowCampusModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.24, ease: EASE_HUMIND }}
              className="bg-white rounded-[28px] max-w-md w-full p-6 sm:p-7 shadow-hero ring-1 ring-humind-ink/10 space-y-4 relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowCampusModal(false)}
                className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 hover:text-humind-ink flex items-center justify-center"
                aria-label="Tutup jendela"
              >
                <X weight="bold" className="w-4 h-4" />
              </button>

              <div className="w-11 h-11 rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
                <GraduationCap weight="duotone" className="w-6 h-6" aria-hidden="true" />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-sans text-lg font-semibold text-humind-ink">
                  Jalur Mahasiswa Kampus Mitra
                </h3>
                <p className="text-sm text-humind-neutral-600 leading-relaxed">
                  Akses subsidi kuota konseling menggunakan email resmi universitas (.ac.id) sedang kami siapkan bersama institusi mitra. Untuk saat ini, kamu bisa langsung menggunakan jalur Mandiri.
                </p>
              </div>

              <Button
                variant="ink"
                size="md"
                className="w-full"
                onClick={() => setShowCampusModal(false)}
              >
                Lanjut sebagai Mandiri
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
