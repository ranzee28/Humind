import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle,
  Eye,
  EyeSlash,
  LockKey,
  ShieldCheck,
  WarningCircle,
} from '@phosphor-icons/react';
import HumindLogo from '../../components/common/HumindLogo';
import Button from '../../components/common/Button';
import AuthIllustrationSlider from './AuthIllustrationSlider';
import { authApi } from '../../lib/humindApi';

/**
 * Membaca token recovery baik dari hash fragment Supabase Auth
 * (#access_token=...&type=recovery) maupun query string (?code=... / ?access_token=...).
 */
function parseRecoveryParams() {
  if (typeof window === 'undefined') {
    return { accessToken: '', code: '', errorMessage: '' };
  }

  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const queryParams = new URLSearchParams(window.location.search);

  const errorCode = hashParams.get('error') || queryParams.get('error');
  const errorDesc =
    hashParams.get('error_description') || queryParams.get('error_description');

  if (errorCode || errorDesc) {
    return {
      accessToken: '',
      code: '',
      errorMessage:
        errorDesc?.replace(/\+/g, ' ') ||
        'Tautan reset kata sandi tidak valid atau sudah kedaluwarsa.',
    };
  }

  const accessToken =
    hashParams.get('access_token') ||
    queryParams.get('access_token') ||
    queryParams.get('token') ||
    '';
  const code = queryParams.get('code') || '';

  return { accessToken, code, errorMessage: '' };
}

export default function ResetPasswordPage() {
  const [recovery] = useState(() => parseRecoveryParams());
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Bersihkan token sensitif dari address bar setelah dibaca ke state
  useEffect(() => {
    if (typeof window !== 'undefined' && (window.location.hash || window.location.search)) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  const hasValidToken = Boolean(recovery.accessToken || recovery.code);

  const validate = () => {
    const nextErrors = {};
    if (newPassword.length < 6) {
      nextErrors.newPassword = 'Kata sandi baru minimal 6 karakter.';
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Konfirmasi kata sandi tidak sama.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!validate() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const payload = { new_password: newPassword };
      if (recovery.accessToken) payload.access_token = recovery.accessToken;
      if (recovery.code) payload.code = recovery.code;

      await authApi.resetPassword(payload);
      setIsSuccess(true);
    } catch (err) {
      if (err?.status === 404) {
        setFormError(
          'Endpoint reset kata sandi belum tersedia di server. Silakan hubungi tim admin Humind.'
        );
      } else {
        setFormError(
          err?.message ||
            'Tautan mungkin sudah kedaluwarsa atau gagal diproses. Silakan minta tautan baru.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-white text-humind-ink flex flex-col">
      <div className="humind-grain-overlay" aria-hidden="true" />

      <div className="flex-1 max-w-[1440px] w-full mx-auto p-3 sm:p-5 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left Column: Framed Cobalt Auto-Sliding Editorial Illustrations */}
        <div className="lg:col-span-6 order-2 lg:order-1 min-h-[420px] lg:min-h-[calc(100dvh-48px)]">
          <AuthIllustrationSlider />
        </div>

        {/* Right Column: Reset Password Form */}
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
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-neutral-600 hover:text-humind-ink transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali masuk</span>
            </Link>
          </div>

          {/* Center Form Area */}
          <div className="w-full max-w-[440px] mx-auto my-8 lg:my-auto py-4 space-y-6">
            {isSuccess ? (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-humind-wellness-50 text-humind-wellness-700 flex items-center justify-center">
                    <CheckCircle weight="fill" className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h1 className="font-display text-3xl sm:text-[32px] font-semibold tracking-[-0.015em] leading-[1.14] text-humind-ink">
                    Kata sandi diperbarui.
                  </h1>
                  <p className="text-sm text-humind-neutral-600 leading-relaxed">
                    Kata sandi barumu sudah tersimpan. Silakan masuk kembali menggunakan kata sandi tersebut.
                  </p>
                </div>

                <Link
                  to="/login"
                  state={{ notice: 'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi barumu.' }}
                  className="block"
                >
                  <Button variant="primary" size="lg" className="w-full">
                    Masuk Sekarang
                  </Button>
                </Link>
              </div>
            ) : !hasValidToken ? (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#FFF6F6] text-rose-600 flex items-center justify-center">
                    <WarningCircle weight="fill" className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h1 className="font-display text-3xl sm:text-[32px] font-semibold tracking-[-0.015em] leading-[1.14] text-humind-ink">
                    Tautan tidak valid.
                  </h1>
                  <p className="text-sm text-humind-neutral-600 leading-relaxed">
                    {recovery.errorMessage ||
                      'Tautan atur ulang kata sandi tidak ditemukan atau sudah kedaluwarsa. Minta tautan baru melalui halaman Lupa Kata Sandi.'}
                  </p>
                </div>

                <div className="space-y-3">
                  <Link to="/forgot-password" className="block">
                    <Button variant="primary" size="lg" className="w-full">
                      Minta Tautan Baru
                    </Button>
                  </Link>
                  <Link
                    to="/login"
                    className="block text-center text-xs font-semibold text-humind-neutral-500 hover:text-humind-ink transition-colors pt-1"
                  >
                    Kembali ke halaman masuk
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="w-11 h-11 rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center mb-3">
                    <LockKey weight="fill" className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h1 className="font-display text-3xl sm:text-[34px] font-semibold tracking-[-0.015em] leading-[1.14] text-humind-ink">
                    Buat kata sandi baru.
                  </h1>
                  <p className="text-sm text-humind-neutral-600 leading-relaxed">
                    Pilih kata sandi yang kuat dan mudah kamu ingat untuk melindungi ruang amanmu.
                  </p>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  {formError && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-2xl bg-[#FFF6F6] border border-rose-200/80 text-xs font-medium text-rose-700 leading-relaxed"
                    >
                      {formError}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="reset-new-password"
                      className="block text-xs font-semibold text-humind-ink"
                    >
                      Kata sandi baru
                    </label>
                    <div className="relative">
                      <input
                        id="reset-new-password"
                        type={showNewPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          if (errors.newPassword) setErrors((p) => ({ ...p, newPassword: '' }));
                        }}
                        placeholder="Minimal 6 karakter"
                        className={`w-full pl-4 pr-11 py-3 rounded-xl border bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent ${
                          errors.newPassword ? 'border-rose-400' : 'border-humind-neutral-200'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label={showNewPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-humind-neutral-500 hover:text-humind-ink flex items-center justify-center"
                      >
                        {showNewPassword ? (
                          <EyeSlash weight="bold" className="w-4 h-4" />
                        ) : (
                          <Eye weight="bold" className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {errors.newPassword && (
                      <p className="text-xs font-medium text-rose-600">{errors.newPassword}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="reset-confirm-password"
                      className="block text-xs font-semibold text-humind-ink"
                    >
                      Ulangi kata sandi baru
                    </label>
                    <div className="relative">
                      <input
                        id="reset-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          if (errors.confirmPassword) {
                            setErrors((p) => ({ ...p, confirmPassword: '' }));
                          }
                        }}
                        placeholder="Ketik ulang kata sandi baru"
                        className={`w-full pl-4 pr-11 py-3 rounded-xl border bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent ${
                          errors.confirmPassword ? 'border-rose-400' : 'border-humind-neutral-200'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-humind-neutral-500 hover:text-humind-ink flex items-center justify-center"
                      >
                        {showConfirmPassword ? (
                          <EyeSlash weight="bold" className="w-4 h-4" />
                        ) : (
                          <Eye weight="bold" className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <p className="text-xs font-medium text-rose-600">{errors.confirmPassword}</p>
                    )}
                  </div>

                  <div className="pt-2">
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      className="w-full"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
                    </Button>
                  </div>
                </form>
              </>
            )}
          </div>

          {/* Bottom Calm Privacy Note */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-humind-neutral-100 text-[11px] text-humind-neutral-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck weight="fill" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
              <span>Dilindungi UU PDP &amp; Etika Profesi</span>
            </span>
            <Link
              to="/self-care/latihan-napas"
              className="font-semibold text-humind-cobalt hover:text-humind-ink whitespace-nowrap"
            >
              Butuh napas 60s?
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
