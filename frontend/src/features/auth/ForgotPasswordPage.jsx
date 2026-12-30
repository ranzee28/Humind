import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle,
  EnvelopeSimple,
  ShieldCheck,
} from '@phosphor-icons/react';
import HumindLogo from '../../components/common/HumindLogo';
import Button from '../../components/common/Button';
import AuthIllustrationSlider from './AuthIllustrationSlider';
import { authApi } from '../../lib/humindApi';

const RESEND_COOLDOWN_SECONDS = 60;

export default function ForgotPasswordPage() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || '');
  const [emailError, setEmailError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const sendResetRequest = async (targetEmail) => {
    setFormError('');
    setIsSubmitting(true);
    try {
      await authApi.forgotPassword({
        email: targetEmail,
        redirect_to: `${window.location.origin}/reset-password`,
      });
      setSubmittedEmail(targetEmail);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      if (err?.status === 404) {
        setFormError(
          'Layanan pemulihan kata sandi belum tersedia di server. Silakan hubungi tim admin Humind.'
        );
      } else {
        setFormError(
          err?.message || 'Gagal mengirim tautan pemulihan. Silakan coba lagi beberapa saat.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailError('Masukkan alamat email yang valid.');
      return;
    }

    setEmailError('');
    if (isSubmitting) return;
    await sendResetRequest(cleanEmail);
  };

  const handleResend = async () => {
    if (!submittedEmail || cooldown > 0 || isSubmitting) return;
    await sendResetRequest(submittedEmail);
  };

  return (
    <div className="min-h-[100dvh] bg-white text-humind-ink flex flex-col">
      <div className="humind-grain-overlay" aria-hidden="true" />

      <div className="flex-1 max-w-[1440px] w-full mx-auto p-3 sm:p-5 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left Column: Framed Cobalt Auto-Sliding Editorial Illustrations */}
        <div className="lg:col-span-6 order-2 lg:order-1 min-h-[420px] lg:min-h-[calc(100dvh-48px)]">
          <AuthIllustrationSlider />
        </div>

        {/* Right Column: Forgot Password Form */}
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
            {!submittedEmail ? (
              <>
                <div className="space-y-2">
                  <div className="w-11 h-11 rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center mb-3">
                    <EnvelopeSimple weight="fill" className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h1 className="font-display text-3xl sm:text-[34px] font-semibold tracking-[-0.015em] leading-[1.14] text-humind-ink">
                    Lupa kata sandi?
                  </h1>
                  <p className="text-sm text-humind-neutral-600 leading-relaxed">
                    Masukkan alamat email akunmu. Kami akan mengirimkan tautan aman untuk mengatur ulang kata sandimu.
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
                      htmlFor="forgot-email"
                      className="block text-xs font-semibold text-humind-ink"
                    >
                      Alamat email
                    </label>
                    <input
                      id="forgot-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (emailError) setEmailError('');
                      }}
                      placeholder="nama@email.com"
                      className={`w-full px-4 py-3 rounded-xl border bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent ${
                        emailError ? 'border-rose-400' : 'border-humind-neutral-200'
                      }`}
                    />
                    {emailError && (
                      <p className="text-xs font-medium text-rose-600">{emailError}</p>
                    )}
                  </div>

                  <div className="pt-2 space-y-4">
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      className="w-full"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Mengirim tautan...' : 'Kirim Tautan Reset'}
                    </Button>

                    <p className="text-xs text-humind-neutral-500 text-center">
                      Ingat kata sandimu?{' '}
                      <Link
                        to="/login"
                        className="font-semibold text-humind-cobalt hover:underline"
                      >
                        Masuk di sini
                      </Link>
                    </p>
                  </div>
                </form>
              </>
            ) : (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-humind-wellness-50 text-humind-wellness-700 flex items-center justify-center">
                    <CheckCircle weight="fill" className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h1 className="font-display text-3xl sm:text-[32px] font-semibold tracking-[-0.015em] leading-[1.14] text-humind-ink">
                    Cek kotak masukmu.
                  </h1>
                  <p className="text-sm text-humind-neutral-600 leading-relaxed">
                    Jika <strong className="text-humind-ink">{submittedEmail}</strong> terdaftar di Humind, kami telah mengirimkan tautan untuk mengatur ulang kata sandi. Periksa juga folder <em>Spam</em> atau <em>Promosi</em> jika belum terlihat.
                  </p>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-2xl bg-[#FFF6F6] border border-rose-200/80 text-xs font-medium text-rose-700 leading-relaxed"
                  >
                    {formError}
                  </div>
                )}

                <div className="space-y-3 pt-1">
                  <Link to="/login" className="block">
                    <Button variant="primary" size="lg" className="w-full">
                      Kembali ke Halaman Masuk
                    </Button>
                  </Link>

                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    className="w-full"
                    disabled={cooldown > 0 || isSubmitting}
                    onClick={handleResend}
                  >
                    {isSubmitting
                      ? 'Mengirim ulang...'
                      : cooldown > 0
                        ? `Kirim ulang dalam ${cooldown} dtk`
                        : 'Kirim Ulang Tautan'}
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedEmail('');
                      setFormError('');
                      setCooldown(0);
                    }}
                    className="w-full text-xs font-semibold text-humind-neutral-500 hover:text-humind-ink transition-colors pt-1"
                  >
                    Ganti alamat email
                  </button>
                </div>
              </div>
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
