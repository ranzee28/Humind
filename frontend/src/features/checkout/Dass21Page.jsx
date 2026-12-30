import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarBlank,
  CheckCircle,
  ClipboardText,
  LockSimple,
  ShieldCheck,
  WarningCircle,
} from '@phosphor-icons/react';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { formatSessionDate } from '../../utils/clientSessions';
import {
  DASS21_ITEMS,
  DASS21_SCALE_OPTIONS,
} from '../../utils/dass21';
import {
  bookingApi,
  engagementApi,
  mapBackendClientSession,
} from '../../lib/humindApi';

const EASE_HUMIND = [0.22, 1, 0.36, 1];
const ITEMS_PER_STEP = 7;
const TOTAL_STEPS = Math.ceil(DASS21_ITEMS.length / ITEMS_PER_STEP); // 3 langkah × 7 pernyataan

export default function Dass21Page() {
  const { sessionId } = useParams();
  const { user } = useAuth();

  const [session, setSession] = useState(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [existingSubmission, setExistingSubmission] = useState(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [stepError, setStepError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [stepIndex, existingSubmission]);

  useEffect(() => {
    let active = true;
    setIsLoadingSession(true);
    setStepIndex(0);
    setAnswers({});
    setStepError('');

    Promise.all([
      bookingApi.listMySessions(),
      engagementApi.getDass21Status(sessionId).catch(() => null),
    ])
      .then(([sessionsRes, statusRes]) => {
        if (!active) return;
        const list = Array.isArray(sessionsRes?.data)
          ? sessionsRes.data.map(mapBackendClientSession)
          : [];
        const matched = list.find((s) => s.id === sessionId) || null;
        setSession(matched);
        if (statusRes?.data?.submitted) {
          setExistingSubmission(statusRes.data);
        } else {
          setExistingSubmission(null);
        }
      })
      .catch(() => {
        if (active) setSession(null);
      })
      .finally(() => {
        if (active) setIsLoadingSession(false);
      });

    return () => {
      active = false;
    };
  }, [sessionId, user?.id]);

  if (isLoadingSession) {
    return (
      <div className="bg-humind-surface/40 min-h-[70dvh] py-16 px-4 flex items-center justify-center">
        <div className="w-full max-w-md space-y-3 animate-pulse">
          <div className="h-6 w-48 mx-auto rounded-full bg-humind-neutral-100" />
          <div className="h-40 rounded-[26px] bg-white" />
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="bg-humind-surface/40 min-h-[70dvh] py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-[26px] p-8 text-center shadow-soft ring-1 ring-humind-ink/[0.06] space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
            <ClipboardText weight="fill" className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-humind-ink">
              Sesi tidak ditemukan
            </h1>
            <p className="text-sm text-humind-neutral-600 leading-relaxed">
              Tautan inventori pra-sesi tidak cocok dengan jadwal aktif di akunmu.
            </p>
          </div>
          <div className="pt-2">
            <Link to="/my-schedules">
              <Button variant="primary" size="md">
                Kembali ke Jadwal Saya
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Konselor Sebaya tidak memakai inventori DASS-21
  if (session.practitioner?.provider_type === 'counselor') {
    return (
      <div className="bg-white min-h-[70dvh] py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-[26px] border border-humind-neutral-200/80 p-8 text-center shadow-soft space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-humind-wellness-50 text-humind-wellness-700 flex items-center justify-center">
            <CheckCircle weight="fill" className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-humind-ink">
              Tidak perlu mengisi DASS-21
            </h1>
            <p className="text-sm text-humind-neutral-600 leading-relaxed">
              Inventori awal DASS-21 khusus untuk sesi bersama Psikolog. Untuk sesi bersama Konselor Sebaya, kamu bisa langsung hadir sesuai jadwal.
            </p>
          </div>
          <div className="pt-2">
            <Link to="/my-schedules" state={{ defaultTab: 'upcoming' }}>
              <Button variant="primary" size="md">
                Lihat Jadwal Saya
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Confirmation screen after submission (STRICT: zero score, zero severity label)
  if (existingSubmission) {
    return (
      <div className="bg-white min-h-[calc(100dvh-76px)] pb-16">
        <div className="max-w-[600px] mx-auto px-4 sm:px-6 pt-12 sm:pt-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: EASE_HUMIND }}
            className="bg-white rounded-[26px] border border-humind-neutral-200/80 shadow-soft p-7 sm:p-9 space-y-6"
          >
            <div className="w-12 h-12 rounded-2xl bg-humind-wellness-50 text-humind-wellness-700 flex items-center justify-center">
              <CheckCircle weight="fill" className="w-7 h-7" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-humind-cobalt">
                Inventori Pra-Sesi Terkirim
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-humind-ink leading-snug">
                Terima kasih sudah meluangkan waktu.
              </h1>
              <p className="text-sm text-humind-neutral-600 leading-relaxed max-w-[52ch]">
                Seluruh jawabanmu sudah diteruskan secara rahasia kepada{' '}
                <strong className="text-humind-ink">
                  {session.practitioner?.full_name_with_title}
                </strong>{' '}
                sebagai gambaran awal sebelum sesi dimulai.
              </p>
            </div>

            <div className="rounded-2xl bg-humind-surface/80 border border-humind-neutral-200/70 p-4 space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5 text-humind-neutral-700 leading-relaxed">
                <LockSimple weight="fill" className="w-4 h-4 text-humind-cobalt shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Sesuai etika profesi psikologi, hasil inventori <strong>tidak ditampilkan secara otomatis</strong> dan hanya dibaca oleh psikologmu untuk dibahas bersama saat sesi.
                </span>
              </div>
              <div className="pt-2 border-t border-humind-neutral-200/70 flex flex-wrap items-center justify-between gap-2 text-humind-neutral-600 tabular-nums-clean">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarBlank weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                  <span>{formatSessionDate(session.scheduled_date)}</span>
                </span>
                <span className="font-semibold text-humind-ink">
                  {session.start_time}–{session.end_time} WIB
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link
                to="/my-schedules"
                state={{ defaultTab: 'upcoming' }}
                className="flex-1"
              >
                <Button variant="primary" size="lg" className="w-full">
                  Lihat Jadwal Saya
                </Button>
              </Link>
              <Link to="/self-care/latihan-napas" className="flex-1">
                <Button variant="outline" size="lg" className="w-full">
                  Latihan Napas 60s
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  const startIdx = stepIndex * ITEMS_PER_STEP;
  const currentItems = DASS21_ITEMS.slice(startIdx, startIdx + ITEMS_PER_STEP);
  const totalAnswered = Object.keys(answers).length;
  const currentStepUnanswered = currentItems.filter(
    (item) => answers[item.id] === undefined
  );
  const isLastStep = stepIndex === TOTAL_STEPS - 1;

  const handleSelectAnswer = (itemId, value) => {
    setAnswers((prev) => ({ ...prev, [itemId]: value }));
    if (stepError) setStepError('');
  };

  const handleNextStep = async () => {
    if (isSubmitting) return;
    if (currentStepUnanswered.length > 0) {
      setStepError(
        `Masih ada ${currentStepUnanswered.length} pernyataan yang belum dijawab pada bagian ini.`
      );
      const firstMissing = document.getElementById(
        `dass-item-${currentStepUnanswered[0].id}`
      );
      firstMissing?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (!isLastStep) {
      setStepIndex((prev) => prev + 1);
      return;
    }

    setIsSubmitting(true);
    setStepError('');
    try {
      const normalizedAnswers = {};
      DASS21_ITEMS.forEach((item) => {
        normalizedAnswers[String(item.id)] = Number(answers[item.id] ?? 0);
      });
      const res = await engagementApi.submitDass21(session.id, normalizedAnswers);
      setExistingSubmission(res?.data || { submitted: true, submitted_at: new Date().toISOString() });
    } catch (err) {
      setStepError(err?.message || 'Gagal mengirim jawaban DASS-21. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white min-h-[calc(100dvh-76px)] pb-16">
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-6">
        {/* Top Back Link & Calm Header */}
        <div className="space-y-4">
          <Link
            to="/my-schedules"
            state={{ defaultTab: 'upcoming' }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-neutral-500 hover:text-humind-cobalt transition-colors"
          >
            <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Isi Nanti · Kembali ke Jadwal Saya</span>
          </Link>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt">
              <ClipboardText weight="fill" className="w-4 h-4" aria-hidden="true" />
              <span>Persiapan Sesi · DASS-21</span>
            </div>
            <h1 className="font-display text-2xl sm:text-[32px] font-bold tracking-[-0.02em] text-humind-ink leading-[1.18]">
              Gambaran kondisimu selama 1 minggu terakhir
            </h1>
            <p className="text-sm text-humind-neutral-600 leading-relaxed max-w-[60ch]">
              Pilih jawaban yang paling menggambarkan kondisimu belakangan ini. Tidak ada jawaban benar atau salah — hasilnya hanya dibaca oleh{' '}
              <strong className="text-humind-ink">
                {session.practitioner?.full_name_with_title}
              </strong>
              .
            </p>
          </div>
        </div>

        {/* Segmented Progress Bar + Privacy Strip */}
        <div className="rounded-2xl bg-humind-surface/80 border border-humind-neutral-200/70 px-5 py-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-humind-ink tabular-nums-clean">
              Bagian {stepIndex + 1} dari {TOTAL_STEPS}
            </span>
            <span className="text-humind-neutral-500 tabular-nums-clean">
              {totalAnswered} / {DASS21_ITEMS.length} pernyataan terjawab
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2" aria-hidden="true">
            {[0, 1, 2].map((seg) => {
              const filled = seg < stepIndex;
              const current = seg === stepIndex;
              return (
                <div
                  key={seg}
                  className="h-1.5 rounded-full bg-humind-neutral-200/80 overflow-hidden"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      filled
                        ? 'w-full bg-humind-cobalt'
                        : current
                        ? 'bg-humind-cobalt'
                        : 'w-0'
                    }`}
                    style={
                      current
                        ? {
                            width: `${Math.max(
                              14,
                              ((ITEMS_PER_STEP - currentStepUnanswered.length) /
                                ITEMS_PER_STEP) *
                                100
                            )}%`,
                          }
                        : undefined
                    }
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-[11px] text-humind-neutral-600">
            <ShieldCheck weight="fill" className="w-3.5 h-3.5 text-humind-cobalt shrink-0" aria-hidden="true" />
            <span>
              Skor tidak ditampilkan otomatis. Jawabanmu terenkripsi khusus untuk psikologmu.
            </span>
          </div>
        </div>

        {/* Scale Legend (Compact) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          {DASS21_SCALE_OPTIONS.map((opt) => (
            <div
              key={opt.value}
              className="rounded-xl bg-humind-primary-50/50 border border-humind-primary-100/80 px-3 py-2 flex items-center gap-2"
            >
              <span className="w-5 h-5 rounded-md bg-humind-cobalt text-white font-bold flex items-center justify-center shrink-0 tabular-nums-clean">
                {opt.short}
              </span>
              <span className="font-medium text-humind-ink truncate">{opt.label}</span>
            </div>
          ))}
        </div>

        {/* Questions Surface (Hairline Dividers, Not Nested Cards) */}
        <AnimatePresence mode="wait">
          <motion.div
            key={stepIndex}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: EASE_HUMIND }}
            className="bg-white rounded-[26px] border border-humind-neutral-200/80 shadow-soft divide-y divide-humind-neutral-100 overflow-hidden"
          >
            {currentItems.map((item) => {
              const picked = answers[item.id];
              const isMissing = stepError && picked === undefined;
              return (
                <div
                  key={item.id}
                  id={`dass-item-${item.id}`}
                  className={`p-5 sm:p-6 space-y-3.5 transition-colors ${
                    isMissing ? 'bg-rose-50/50' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-humind-surface text-humind-cobalt text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums-clean">
                      {item.id}
                    </span>
                    <p className="text-sm sm:text-[15px] font-medium text-humind-ink leading-relaxed">
                      {item.text}
                    </p>
                  </div>

                  <div
                    className="grid grid-cols-2 sm:grid-cols-4 gap-2 pl-0 sm:pl-9"
                    role="radiogroup"
                    aria-label={`Pernyataan nomor ${item.id}`}
                  >
                    {DASS21_SCALE_OPTIONS.map((opt) => {
                      const active = picked === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => handleSelectAnswer(item.id, opt.value)}
                          className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                            active
                              ? 'bg-humind-cobalt border-humind-cobalt text-white shadow-soft'
                              : 'bg-white border-humind-neutral-200 text-humind-neutral-700 hover:border-humind-cobalt/50 hover:bg-humind-primary-50/40'
                          }`}
                        >
                          <span
                            className={`text-[11px] font-bold tabular-nums-clean ${
                              active ? 'text-humind-lime' : 'text-humind-neutral-400'
                            }`}
                          >
                            {opt.short}
                          </span>
                          <span className="truncate">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {/* Inline Validation Error */}
        {stepError && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-rose-700"
          >
            <WarningCircle weight="fill" className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{stepError}</span>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {stepIndex > 0 ? (
            <Button
              variant="outline"
              size="md"
              iconLeft={ArrowLeft}
              onClick={() => {
                setStepError('');
                setStepIndex((prev) => prev - 1);
              }}
            >
              Sebelumnya
            </Button>
          ) : (
            <Link to="/my-schedules" state={{ defaultTab: 'upcoming' }}>
              <Button variant="outline" size="md">
                Isi Nanti
              </Button>
            </Link>
          )}

          <Button
            variant="primary"
            size="lg"
            iconRight={isLastStep ? CheckCircle : ArrowRight}
            onClick={handleNextStep}
          >
            {isLastStep ? 'Kirim ke Psikolog' : 'Lanjut'}
          </Button>
        </div>
      </div>
    </div>
  );
}
