import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowCounterClockwise,
  BookOpenText,
  UsersThree,
  MoonStars,
  HeartBreak,
  Compass,
  Check,
  CheckCircle,
  ShieldCheck,
  ShieldWarning,
  PhoneCall,
  Heart,
  Wind,
  Stethoscope,
  ChatsCircle,
  CalendarBlank,
  ClipboardText,
  SunHorizon,
  CloudSun,
  CloudRain,
  WarningCircle,
  ListChecks,
  MagnifyingGlass,
  Brain,
  FileText,
} from '@phosphor-icons/react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { EMERGENCY_HOTLINES } from '../../components/layout/EmergencyBanner';
import {
  SPECIALTIES,
  getTierPricing,
  getExperienceTier,
  getTierPath,
  getPractitionerProfilePath,
  formatRupiah,
} from '../../data/specialties';
import { catalogApi, mapBackendPractitioner } from '../../lib/humindApi';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const SPECIALTY_MAP = Object.fromEntries(
  SPECIALTIES.map((s) => [s.slug, s.display_name])
);

const GUIDE_QUESTIONS = [
  {
    id: 'topic',
    shortLabel: 'Topik',
    stepLabel: 'Langkah 1 dari 4',
    title: 'Apa yang paling sering memenuhi pikiranmu akhir-akhir ini?',
    subtitle: 'Pilih satu yang paling dekat dengan ceritamu sekarang — tidak harus persis semuanya.',
    options: [
      {
        value: 'A',
        icon: BookOpenText,
        title: 'Tugas kuliah, skripsi, atau arah karier',
        desc: 'Buntu mengerjakan tugas, sering menunda, atau bingung menentukan langkah setelah lulus.',
        reasonText: 'fokus utamamu saat ini berada di seputar kuliah, manajemen diri, atau arah karier',
        specialtySlug: 'burnout-tugas',
        tierSignal: 'counselor',
      },
      {
        value: 'B',
        icon: UsersThree,
        title: 'Pertemanan, relasi, rasa percaya diri, atau finansial',
        desc: 'Lelah menghadapi lingkungan sekitar, ragu pada diri sendiri, atau cemas soal keuangan kuliah.',
        reasonText: 'kamu sedang ingin mengurai dinamika relasi, kepercayaan diri, atau tekanan harian',
        specialtySlug: 'toxic-circle',
        tierSignal: 'counselor',
      },
      {
        value: 'C',
        icon: MoonStars,
        title: 'Cemas berkepanjangan, susah tidur, atau emosi sangat turun',
        desc: 'Pikiran terus berputar sampai mengganggu tidur, mudah panik, atau terasa kosong terus-menerus.',
        reasonText: 'kamu merasakan kecemasan, gangguan tidur, atau penurunan emosi yang berkepanjangan',
        specialtySlug: 'insomnia-overthinking',
        tierSignal: 'psychologist',
      },
      {
        value: 'D',
        icon: HeartBreak,
        title: 'Luka lama, trauma, kehilangan, atau konflik mendalam',
        desc: 'Ada pengalaman masa lalu atau persoalan keluarga yang terasa berat dan sulit diurai sendiri.',
        reasonText: 'ceritamu menyangkut luka lama, trauma, atau konflik yang membutuhkan penanganan khusus',
        specialtySlug: null,
        tierSignal: 'psychologist',
      },
      {
        value: 'E',
        icon: Compass,
        title: 'Masih campur aduk, ingin dibantu memetakan dulu',
        desc: 'Belum yakin harus mulai cerita dari mana, hanya butuh ruang aman untuk didengarkan.',
        reasonText: 'kamu sedang ingin ruang aman terlebih dahulu untuk memilah dan memetakan pikiran',
        specialtySlug: null,
        tierSignal: 'counselor',
      },
    ],
  },
  {
    id: 'impact',
    shortLabel: 'Dampak',
    stepLabel: 'Langkah 2 dari 4',
    title: 'Dalam 2 minggu terakhir, seberapa besar hal ini mengganggu keseharianmu?',
    subtitle: 'Coba rasakan pengaruhnya ke kualitas tidur, makan, fokus kuliah, atau energimu berinteraksi.',
    options: [
      {
        value: 'A',
        icon: SunHorizon,
        title: 'Masih aman terkendali',
        desc: 'Aktivitas kuliah, tidur, dan rutinitas harian masih berjalan seperti biasa.',
        reasonText: 'rutinitas harianmu dalam 2 minggu terakhir masih dapat berjalan dengan baik',
        tierSignal: 'counselor',
      },
      {
        value: 'B',
        icon: CloudSun,
        title: 'Mulai terasa melelahkan',
        desc: 'Cukup menguras pikiran dan tenaga, tetapi masih bisa dijalani sehari-hari.',
        reasonText: 'bebannya mulai melelahkan namun kamu masih bisa menjalani aktivitas harian',
        tierSignal: 'counselor',
      },
      {
        value: 'C',
        icon: CloudRain,
        title: 'Cukup mengganggu ritme harian',
        desc: 'Sering susah tidur, sulit fokus kuliah, menunda banyak hal, atau mulai menarik diri.',
        reasonText: 'kondisi ini sudah cukup mengganggu tidur, fokus, dan ritme keseharianmu',
        tierSignal: 'psychologist',
      },
      {
        value: 'D',
        icon: WarningCircle,
        title: 'Sangat berat dijalani',
        desc: 'Bahkan hal dasar seperti bangun, makan, atau masuk kelas terasa sangat sulit dilakukan.',
        reasonText: 'dampaknya sudah terasa sangat berat hingga menyulitkan aktivitas dasar sehari-hari',
        tierSignal: 'psychologist_priority',
      },
    ],
  },
  {
    id: 'goal',
    shortLabel: 'Tujuan',
    stepLabel: 'Langkah 3 dari 4',
    title: 'Setelah sesi berakhir nanti, dukungan seperti apa yang paling kamu harapkan?',
    subtitle: 'Ini membantu kami menyarankan jenis layanan dengan pendekatan yang sesuai ekspektasimu.',
    options: [
      {
        value: 'A',
        icon: ListChecks,
        title: 'Teman diskusi terarah & langkah praktis',
        desc: 'Ingin menata pikiran lalu pulang membawa rencana aksi yang jelas dan realistis.',
        reasonText: 'kamu mencari diskusi terarah yang membantu menyusun langkah praktis',
        tierSignal: 'counselor',
      },
      {
        value: 'B',
        icon: MagnifyingGlass,
        title: 'Dibantu memetakan masalah dulu (screening awal)',
        desc: 'Belum tahu persis butuh apa, ingin dipandu melihat gambaran besarnya secara tenang.',
        reasonText: 'kamu ingin memulai dengan pemetaan awal sebelum menentukan langkah lanjutan',
        tierSignal: 'counselor',
      },
      {
        value: 'C',
        icon: Brain,
        title: 'Pendampingan mendalam bersama profesional',
        desc: 'Ingin mengurai pola emosi, kecemasan, atau beban batin secara lebih terstruktur.',
        reasonText: 'kamu membutuhkan pendampingan yang lebih mendalam dan terstruktur',
        tierSignal: 'psychologist',
      },
      {
        value: 'D',
        icon: FileText,
        title: 'Asesmen psikologis profesional',
        desc: 'Membutuhkan evaluasi menyeluruh dari psikolog.',
        reasonText: 'kamu membutuhkan asesmen profesional dari psikolog',
        tierSignal: 'psychologist_priority',
      },
    ],
  },
  {
    id: 'safety',
    shortLabel: 'Keamanan',
    stepLabel: 'Langkah 4 dari 4',
    title: 'Satu pertanyaan terakhir agar kami bisa menjagamu dengan tepat.',
    subtitle:
      'Saat ini, apakah kamu sedang mengalami dorongan kuat untuk menyakiti diri sendiri atau merasa tidak aman berada sendirian?',
    options: [
      {
        value: 'A',
        icon: ShieldCheck,
        title: 'Tidak, aku merasa aman saat ini',
        desc: 'Aku dalam kondisi aman dan siap melihat saran layanan yang sesuai.',
        tierSignal: 'safe',
      },
      {
        value: 'B',
        icon: Heart,
        title: 'Pernah terlintas samar beberapa waktu lalu, tapi sekarang aman',
        desc: 'Tidak ada dorongan saat ini, namun aku ingin pendampingan yang aman dan hati-hati.',
        reasonText: 'pernah ada pikiran berat yang terlintas, sehingga pendampingan Psikolog jauh lebih aman untukmu',
        tierSignal: 'psychologist_priority',
      },
      {
        value: 'C',
        icon: ShieldWarning,
        title: 'Ya, sedang terasa kuat atau aku merasa tidak aman sekarang',
        desc: 'Aku membutuhkan dukungan segera saat ini juga.',
        tierSignal: 'crisis',
      },
    ],
  },
];

function evaluateGuideAnswers(answers) {
  const q1 = GUIDE_QUESTIONS[0].options.find((o) => o.value === answers.topic);
  const q2 = GUIDE_QUESTIONS[1].options.find((o) => o.value === answers.impact);
  const q3 = GUIDE_QUESTIONS[2].options.find((o) => o.value === answers.goal);
  const q4 = GUIDE_QUESTIONS[3].options.find((o) => o.value === answers.safety);

  const specialtySlug = q1?.specialtySlug || null;

  if (q4?.value === 'C') {
    return {
      outcome: 'crisis',
      recommendedTier: null,
      specialtySlug: null,
      hadPassiveRisk: false,
      reasons: [],
    };
  }

  const reasons = [];

  // Priority Psychologist branch
  if (q4?.value === 'B' || q2?.value === 'D' || q3?.value === 'D') {
    if (q4?.value === 'B' && q4.reasonText) reasons.push(q4.reasonText);
    if (q2?.value === 'D' && q2.reasonText) reasons.push(q2.reasonText);
    if (q3?.value === 'D' && q3.reasonText) reasons.push(q3.reasonText);
    if (reasons.length < 2 && q1?.reasonText) reasons.push(q1.reasonText);

    return {
      outcome: 'psychologist_priority',
      recommendedTier: 'psychologist',
      specialtySlug,
      hadPassiveRisk: q4?.value === 'B',
      reasons,
    };
  }

  // Standard Psychologist branch
  if (
    q1?.tierSignal === 'psychologist' ||
    q2?.tierSignal === 'psychologist' ||
    q3?.tierSignal === 'psychologist'
  ) {
    if (q1?.tierSignal === 'psychologist' && q1.reasonText) reasons.push(q1.reasonText);
    if (q2?.tierSignal === 'psychologist' && q2.reasonText) reasons.push(q2.reasonText);
    if (q3?.tierSignal === 'psychologist' && q3.reasonText) reasons.push(q3.reasonText);
    if (reasons.length === 1 && q1?.reasonText && q1.tierSignal !== 'psychologist') {
      reasons.push(q1.reasonText);
    } else if (reasons.length === 1 && q2?.reasonText && q2.tierSignal !== 'psychologist') {
      reasons.push(q2.reasonText);
    }

    return {
      outcome: 'psychologist',
      recommendedTier: 'psychologist',
      specialtySlug,
      hadPassiveRisk: false,
      reasons,
    };
  }

  // Counselor branch
  if (q1?.reasonText) reasons.push(q1.reasonText);
  if (q2?.reasonText) reasons.push(q2.reasonText);
  if (q3?.reasonText) reasons.push(q3.reasonText);

  return {
    outcome: 'counselor',
    recommendedTier: 'counselor',
    specialtySlug,
    hadPassiveRisk: false,
    reasons: reasons.slice(0, 3),
  };
}

function capitalizeFirst(text) {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default function ServiceGuidePage() {
  const navigate = useNavigate();
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [result]);

  const currentQuestion = GUIDE_QUESTIONS[stepIndex];
  const currentValue = answers[currentQuestion?.id];
  const progressPct = result
    ? 100
    : Math.round(((stepIndex + (currentValue ? 1 : 0)) / GUIDE_QUESTIONS.length) * 100);

  const handleSelectOption = (value) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: value,
    }));
  };

  const handleNext = () => {
    if (!currentValue) return;
    setDirection(1);
    if (stepIndex < GUIDE_QUESTIONS.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      setResult(evaluateGuideAnswers(answers));
    }
  };

  const handleBack = () => {
    setDirection(-1);
    if (result) {
      setResult(null);
      setStepIndex(GUIDE_QUESTIONS.length - 1);
    } else if (stepIndex > 0) {
      setStepIndex((prev) => prev - 1);
    }
  };

  const handleJumpToStep = (targetIdx) => {
    if (result) {
      setResult(null);
      setDirection(-1);
      setStepIndex(targetIdx);
      return;
    }
    // Allow jumping to already-answered steps or the current step
    const canJump =
      targetIdx <= stepIndex ||
      GUIDE_QUESTIONS.slice(0, targetIdx).every((q) => Boolean(answers[q.id]));
    if (!canJump) return;
    setDirection(targetIdx > stepIndex ? 1 : -1);
    setStepIndex(targetIdx);
  };

  const handleRestart = () => {
    setDirection(-1);
    setAnswers({});
    setResult(null);
    setStepIndex(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goToDirectory = (tier, specialtySlug = null) => {
    const basePath = getTierPath(tier);
    const params = new URLSearchParams();
    if (specialtySlug) params.set('specialty', specialtySlug);
    const query = params.toString();
    navigate(query ? `${basePath}?${query}` : basePath);
  };

  const [practitioners, setPractitioners] = useState([]);

  useEffect(() => {
    let active = true;
    catalogApi
      .getPractitioners()
      .then((res) => {
        if (!active) return;
        setPractitioners(Array.isArray(res?.data) ? res.data.map(mapBackendPractitioner) : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Matching practitioners preview for the result screen
  const suggestedPractitioners = useMemo(() => {
    if (!result?.recommendedTier) return [];
    const pool = practitioners.filter((p) =>
      result.recommendedTier === 'psychologist'
        ? p.provider_type !== 'counselor'
        : p.provider_type === 'counselor'
    );
    if (result.specialtySlug) {
      const exact = pool.filter((p) => p.specialty_slugs.includes(result.specialtySlug));
      if (exact.length > 0) return exact.slice(0, 2);
    }
    return pool.slice(0, 2);
  }, [result, practitioners]);

  return (
    <div className="bg-white min-h-[calc(100dvh-80px)] pb-20">
      {/* Compact Top Navigation + Progress Header */}
      <section className="px-3 sm:px-5 lg:px-6 pt-1 pb-6">
        <div className="max-w-[1040px] mx-auto rounded-[28px] bg-humind-cobalt text-white px-6 py-6 sm:px-9 sm:py-7 shadow-hero">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <Link
              to="/konseling"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors self-start"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Pilihan Layanan</span>
            </Link>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/12 border border-white/15 text-[11px] font-semibold text-white/95 self-start sm:self-auto">
              Panduan Langkah Awal · Bukan Tes Psikotes
            </span>
          </div>

          {/* Interactive Stepper */}
          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-white">
                {result ? 'Rekomendasi siap dilihat' : currentQuestion.stepLabel}
              </span>
              <span className="text-white/75 tabular-nums-clean font-medium">
                {progressPct}% selesai
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-humind-lime"
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.35, ease: EASE_HUMIND }}
              />
            </div>

            <div className="grid grid-cols-4 gap-2 pt-1">
              {GUIDE_QUESTIONS.map((q, idx) => {
                const isDone = Boolean(answers[q.id]);
                const isCurrent = !result && idx === stepIndex;
                const isClickable =
                  Boolean(result) ||
                  idx <= stepIndex ||
                  GUIDE_QUESTIONS.slice(0, idx).every((item) => Boolean(answers[item.id]));
                return (
                  <button
                    key={q.id}
                    type="button"
                    disabled={!isClickable}
                    onClick={() => handleJumpToStep(idx)}
                    className={`flex items-center justify-center sm:justify-start gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-colors text-left ${
                      isCurrent
                        ? 'bg-white text-humind-ink'
                        : isDone
                        ? 'bg-white/15 text-white hover:bg-white/25'
                        : 'bg-white/[0.06] text-white/45 cursor-not-allowed'
                    }`}
                  >
                    <span className="tabular-nums-clean">
                      {isDone && !isCurrent ? (
                        <Check weight="bold" className="w-3 h-3 text-humind-lime" aria-hidden="true" />
                      ) : (
                        `${idx + 1}.`
                      )}
                    </span>
                    <span className="truncate">{q.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Main Interactive Stage */}
      <section className="max-w-[1040px] mx-auto px-3 sm:px-5 lg:px-6">
        <AnimatePresence mode="wait" custom={direction}>
          {!result ? (
            <motion.div
              key={currentQuestion.id}
              custom={direction}
              initial={{ opacity: 0, x: direction > 0 ? 22 : -22 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction > 0 ? -22 : 22 }}
              transition={{ duration: 0.28, ease: EASE_HUMIND }}
              className="p-2 rounded-[32px] bg-humind-surface ring-1 ring-humind-ink/[0.06]"
            >
              <div className="bg-white rounded-[24px] p-6 sm:p-8 space-y-5">
                {/* Question Heading */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-humind-cobalt">
                    {currentQuestion.stepLabel}
                  </p>
                  <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-humind-ink leading-snug tracking-[-0.015em]">
                    {currentQuestion.title}
                  </h1>
                  <p className="text-sm text-humind-neutral-600 leading-relaxed max-w-[70ch]">
                    {currentQuestion.subtitle}
                  </p>
                </div>

                {/* Options Grid (2 columns on desktop so it stays compact & balanced) */}
                <div
                  className="grid grid-cols-1 md:grid-cols-2 gap-3"
                  role="radiogroup"
                  aria-label={currentQuestion.title}
                >
                  {currentQuestion.options.map((option, idx) => {
                    const Icon = option.icon;
                    const selected = currentValue === option.value;
                    const isCrisisOption =
                      currentQuestion.id === 'safety' && option.value === 'C';
                    const isLastOddItem =
                      currentQuestion.options.length % 2 === 1 &&
                      idx === currentQuestion.options.length - 1;

                    return (
                      <motion.button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        whileTap={{ scale: 0.992 }}
                        onClick={() => handleSelectOption(option.value)}
                        className={`group w-full h-full text-left p-4 rounded-2xl border-2 transition-all duration-200 flex items-start gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                          isLastOddItem ? 'md:col-span-2' : ''
                        } ${
                          selected
                            ? isCrisisOption
                              ? 'bg-rose-50/70 border-rose-500 shadow-soft'
                              : 'bg-humind-primary-50/70 border-humind-cobalt shadow-soft'
                            : 'bg-white border-humind-neutral-100 hover:border-humind-cobalt/35 hover:bg-humind-surface/50'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                            selected
                              ? isCrisisOption
                                ? 'bg-rose-600 text-white'
                                : 'bg-humind-cobalt text-white'
                              : 'bg-humind-surface text-humind-cobalt group-hover:bg-humind-primary-50'
                          }`}
                        >
                          <Icon weight="fill" className="w-5 h-5" aria-hidden="true" />
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          <span className="block text-sm sm:text-[15px] font-semibold text-humind-ink leading-snug">
                            {option.title}
                          </span>
                          <span className="block text-xs sm:text-[13px] text-humind-neutral-600 leading-relaxed">
                            {option.desc}
                          </span>
                        </div>

                        <span
                          className={`mt-1 w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center transition-colors ${
                            selected
                              ? isCrisisOption
                                ? 'border-rose-600 bg-rose-600 text-white'
                                : 'border-humind-cobalt bg-humind-cobalt text-white'
                              : 'border-humind-neutral-300 bg-white'
                          }`}
                          aria-hidden="true"
                        >
                          {selected && <Check weight="bold" className="w-3 h-3" />}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Footer Controls */}
                <div className="pt-4 border-t border-humind-neutral-100 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {stepIndex > 0 ? (
                      <button
                        type="button"
                        onClick={handleBack}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold text-humind-neutral-600 hover:text-humind-ink hover:bg-humind-surface transition-colors"
                      >
                        <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sebelumnya</span>
                      </button>
                    ) : (
                      <Link
                        to="/konseling"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold text-humind-neutral-500 hover:text-humind-ink hover:bg-humind-surface transition-colors"
                      >
                        <span>Lewati, pilih sendiri</span>
                      </Link>
                    )}
                  </div>

                  <Button
                    variant="primary"
                    size="md"
                    disabled={!currentValue}
                    onClick={handleNext}
                    className="w-full sm:w-auto"
                    iconRight={ArrowRight}
                  >
                    {stepIndex === GUIDE_QUESTIONS.length - 1
                      ? 'Lihat Rekomendasi'
                      : 'Lanjut'}
                  </Button>
                </div>

                <p className="text-[11px] text-humind-neutral-500 leading-relaxed">
                  Jawabanmu hanya diproses sementara di perangkat ini untuk membantu mengarahkan layanan — tidak disimpan sebagai rekam medis dan tidak menghasilkan skor.
                </p>
              </div>
            </motion.div>
          ) : result.outcome === 'crisis' ? (
            /* RESULT: CRISIS SUPPORT */
            <motion.div
              key="result-crisis"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.32, ease: EASE_HUMIND }}
              className="p-2 rounded-[32px] bg-rose-50/70 ring-1 ring-rose-200"
            >
              <div className="bg-white rounded-[24px] p-6 sm:p-9 space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <ShieldWarning weight="fill" className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.06em] text-rose-600">
                      Dukungan Segera 24 Jam
                    </p>
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-humind-ink leading-snug">
                      Kamu tidak harus menghadapi ini sendirian.
                    </h1>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-humind-neutral-600 leading-relaxed">
                  Saat kondisi terasa sangat berat atau tidak aman, layanan konseling terjadwal online bukanlah pertolongan tercepat untuk menjagamu. Mohon segera hubungi layanan krisis 24 jam di bawah ini, atau hubungi orang terdekat yang kamu percaya sekarang juga:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {EMERGENCY_HOTLINES.map((line) => (
                    <a
                      key={line.id}
                      href={`tel:${line.tel}`}
                      className="rounded-2xl border border-rose-200/80 bg-rose-50/40 hover:bg-rose-50 p-4 transition-colors flex items-start gap-3"
                    >
                      <PhoneCall
                        weight="fill"
                        className="w-5 h-5 text-rose-600 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-humind-ink">{line.name}</p>
                        <p className="text-base font-bold text-rose-700 tabular-nums-clean mt-0.5">
                          {line.displayNumber}
                        </p>
                        <p className="text-[11px] text-humind-neutral-500 mt-0.5">
                          {line.institution}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-humind-neutral-100">
                  <Link to="/self-care/latihan-napas">
                    <Button variant="primary" size="md" iconLeft={Wind}>
                      Buka Latihan Napas 60 Detik
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => goToDirectory('psychologist', null)}
                  >
                    Lihat Daftar Psikolog
                  </Button>
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-humind-neutral-500 hover:text-humind-ink sm:ml-auto"
                  >
                    <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ubah jawaban terakhir</span>
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            /* RESULT: PSYCHOLOGIST OR COUNSELOR RECOMMENDATION */
            <motion.div
              key={`result-${result.outcome}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.32, ease: EASE_HUMIND }}
              className="space-y-6"
            >
              {/* Primary Recommendation Card */}
              <div className="p-2 rounded-[32px] bg-humind-surface ring-1 ring-humind-ink/[0.06]">
                <div className="bg-white rounded-[24px] p-6 sm:p-9 space-y-6">
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                        result.recommendedTier === 'psychologist'
                          ? 'bg-humind-primary-50 text-humind-cobalt'
                          : 'bg-humind-wellness-50 text-humind-wellness-700'
                      }`}
                    >
                      {result.recommendedTier === 'psychologist' ? (
                        <Stethoscope weight="fill" className="w-6 h-6" aria-hidden="true" />
                      ) : (
                        <ChatsCircle weight="fill" className="w-6 h-6" aria-hidden="true" />
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <p
                        className={`text-xs font-semibold uppercase tracking-[0.06em] ${
                          result.recommendedTier === 'psychologist'
                            ? 'text-humind-cobalt'
                            : 'text-humind-wellness-700'
                        }`}
                      >
                        Rekomendasi Langkah Awal · Bukan Diagnosis
                      </p>
                      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-humind-ink leading-snug">
                        {result.recommendedTier === 'psychologist'
                          ? 'Sesi bersama Psikolog paling sesuai untukmu.'
                          : 'Kamu bisa mulai bersama Konselor Sebaya.'}
                      </h1>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-humind-neutral-600 leading-relaxed">
                    {result.outcome === 'psychologist_priority'
                      ? 'Berdasarkan jawabanmu, pendampingan langsung bersama Psikolog akan jauh lebih aman, menyeluruh, dan tepat sasaran untuk kondisimu saat ini.'
                      : result.outcome === 'psychologist'
                      ? 'Karena apa yang kamu rasakan sudah cukup memengaruhi keseharianmu, bercerita dengan Psikolog akan membantumu mengurainya secara lebih mendalam dan terarah.'
                      : 'Dari jawabanmu, kamu sedang membutuhkan ruang bicara yang aman untuk menata pikiran, screening awal, dan menyusun langkah praktis tanpa terasa terburu-buru. Jika saat sesi nanti terasa butuh pendampingan lebih mendalam, konselor sebaya akan membantumu beralih ke Psikolog.'}
                  </p>

                  {/* Personalized Reasons Recap (shows WHY this matches their answers) */}
                  {result.reasons.length > 0 && (
                    <div className="rounded-2xl bg-humind-surface p-5 space-y-2.5">
                      <p className="text-xs font-semibold text-humind-ink inline-flex items-center gap-1.5">
                        <CheckCircle
                          weight="fill"
                          className="w-4 h-4 text-humind-cobalt"
                          aria-hidden="true"
                        />
                        <span>Kenapa langkah ini cocok berdasarkan jawabanmu:</span>
                      </p>
                      <ul className="space-y-2 text-xs sm:text-sm text-humind-neutral-700 leading-relaxed">
                        {result.reasons.map((reason) => (
                          <li key={reason} className="flex items-start gap-2.5">
                            <Check
                              weight="bold"
                              className="w-3.5 h-3.5 text-humind-cobalt shrink-0 mt-1"
                              aria-hidden="true"
                            />
                            <span>{capitalizeFirst(reason)}.</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Passive Risk Reassurance Notice */}
                  {result.hadPassiveRisk && (
                    <div className="rounded-2xl bg-rose-50/70 border border-rose-200/80 p-4 flex items-start gap-3 text-xs text-humind-neutral-700 leading-relaxed">
                      <Heart
                        weight="fill"
                        className="w-4 h-4 text-rose-600 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <p>
                        Jika sewaktu-waktu perasaan terasa berat sebelum jadwal sesimu tiba, kamu selalu bisa menghubungi layanan krisis 24 jam <strong>SEJIWA 119 (tekan 8)</strong> atau <strong>LISA 0811-3815-472</strong>.
                      </p>
                    </div>
                  )}

                  {/* DASS-21 Pre-session transparency for Psychologist */}
                  {result.recommendedTier === 'psychologist' && (
                    <div className="rounded-2xl bg-humind-primary-50/70 border border-humind-primary-100 p-4 flex items-start gap-3 text-xs text-humind-neutral-700 leading-relaxed">
                      <ClipboardText
                        weight="fill"
                        className="w-4 h-4 text-humind-cobalt shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <p>
                        <strong className="text-humind-ink">Persiapan sebelum sesi:</strong> Setelah memesan jadwal psikolog, kamu dapat mengisi inventori awal (DASS-21). Hasilnya <strong>tidak ditampilkan otomatis</strong> dan hanya dibaca oleh psikologmu untuk dibahas bersama saat sesi.
                      </p>
                    </div>
                  )}

                  {/* Primary & Secondary Actions */}
                  <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-humind-neutral-100">
                    <Button
                      variant="primary"
                      size="md"
                      iconRight={ArrowUpRight}
                      onClick={() =>
                        goToDirectory(result.recommendedTier, result.specialtySlug)
                      }
                    >
                      {result.recommendedTier === 'psychologist'
                        ? 'Lihat Daftar Psikolog'
                        : 'Lihat Daftar Konselor Sebaya'}
                    </Button>
                    <Button
                      variant="outline"
                      size="md"
                      onClick={() =>
                        goToDirectory(
                          result.recommendedTier === 'psychologist'
                            ? 'counselor'
                            : 'psychologist',
                          result.specialtySlug
                        )
                      }
                    >
                      {result.recommendedTier === 'psychologist'
                        ? 'Bandingkan dengan Konselor Sebaya'
                        : 'Lihat Psikolog Juga'}
                    </Button>
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-humind-neutral-500 hover:text-humind-ink hover:bg-humind-surface transition-colors sm:ml-auto"
                    >
                      <ArrowCounterClockwise weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ulangi Panduan</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Matching Practitioners Preview */}
              {suggestedPractitioners.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <div>
                      <h2 className="font-display text-lg sm:text-xl font-semibold text-humind-ink">
                        Contoh{' '}
                        {result.recommendedTier === 'psychologist'
                          ? 'Psikolog'
                          : 'Konselor Sebaya'}{' '}
                        yang cocok untukmu
                      </h2>
                      {result.specialtySlug && (
                        <p className="text-xs text-humind-neutral-500 mt-0.5">
                          Disaring untuk topik:{' '}
                          <strong className="text-humind-ink">
                            {SPECIALTY_MAP[result.specialtySlug] || result.specialtySlug}
                          </strong>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        goToDirectory(result.recommendedTier, result.specialtySlug)
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-humind-cobalt hover:underline"
                    >
                      <span>Lihat semua</span>
                      <ArrowRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {suggestedPractitioners.map((person) => {
                      const isCsl = person.provider_type === 'counselor';
                      const tierPrice = getTierPricing(
                        person.provider_type,
                        getExperienceTier(person)
                      ).chat.base_price_idr;
                      return (
                        <button
                          key={person.id}
                          type="button"
                          onClick={() => navigate(getPractitionerProfilePath(person))}
                          className="group text-left p-2 rounded-[26px] bg-humind-surface ring-1 ring-humind-ink/[0.06] hover:ring-humind-cobalt/30 hover:shadow-soft-hover hover:-translate-y-0.5 transition-all duration-300 ease-humind"
                        >
                          <div className="bg-white rounded-[18px] p-5 space-y-3 h-full flex flex-col justify-between">
                            <div className="flex items-start gap-3.5">
                              {person.avatar_url ? (
                                <img
                                  src={person.avatar_url}
                                  alt={person.full_name_with_title}
                                  className="w-12 h-12 rounded-2xl object-cover object-top ring-1 ring-humind-ink/10 shrink-0 bg-humind-surface"
                                />
                              ) : (
                                <div
                                  className={`w-12 h-12 rounded-2xl flex items-center justify-center font-display text-sm font-bold ring-1 ring-humind-ink/10 shrink-0 ${
                                    person.avatar_tone || 'bg-humind-primary-50 text-humind-cobalt'
                                  }`}
                                  aria-hidden="true"
                                >
                                  {person.initials}
                                </div>
                              )}
                              <div className="min-w-0 space-y-1">
                                <p className="font-sans text-sm font-semibold text-humind-ink leading-snug group-hover:text-humind-cobalt transition-colors">
                                  {person.full_name_with_title}
                                </p>
                                <Badge
                                  variant={isCsl ? 'success' : 'sipp'}
                                  size="sm"
                                  icon={ShieldCheck}
                                >
                                  {isCsl ? 'Konselor Sebaya' : 'Psikolog'}
                                </Badge>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-3 border-t border-humind-neutral-100 text-xs">
                              <span className="inline-flex items-center gap-1 text-humind-neutral-600 tabular-nums-clean">
                                <CalendarBlank
                                  weight="fill"
                                  className="w-3.5 h-3.5 text-humind-cobalt"
                                  aria-hidden="true"
                                />
                                <span>Lihat jadwal tersedia</span>
                              </span>
                              <span className="font-bold text-humind-ink tabular-nums-clean">
                                {formatRupiah(tierPrice)} / sesi
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
