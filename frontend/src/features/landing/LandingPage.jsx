import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowDown,
  ArrowUpRight,
  Wind,
  Smiley,
  ChatCircleText,
  Phone,
  VideoCamera,
} from '@phosphor-icons/react';
import { ActionPill } from '../../components/common/Button';
import { EmergencyModal } from '../../components/layout/EmergencyBanner';
import HorizontalTopicsSection from './HorizontalTopicsSection';
import HowItWorksSection from './HowItWorksSection';
import { SPECIALTIES } from '../../data/specialties';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const STUDENT_TOPICS = SPECIALTIES.map((item) => ({
  id: item.slug,
  tag: item.tag,
  title: item.display_name,
  desc: item.description,
  icon: item.icon,
}));

const FAQ_ITEMS = [
  {
    id: 'anonim',
    question: 'Apakah identitas dan cerita saya benar-benar dirahasiakan?',
    answer:
      'Ya, privasimu jadi prioritas utama kami. Seluruh percakapan, catatan sesi, dan hasil persiapan pra-sesi dijaga kerahasiaannya sesuai kode etik serta perlindungan data pribadi. Kamu juga bisa mengaktifkan Mode Curhat Anonim agar Psikolog maupun Konselor Sebaya hanya melihat nama samaran yang kamu pilih.',
  },
  {
    id: 'beda-layanan',
    question: 'Apa bedanya Konselor Sebaya dan Psikolog di Humind?',
    answer:
      'Kamu bisa memilih sesuai kebutuhanmu. Konselor Sebaya (Rp59.000/sesi) cocok untuk bercerita ringan, menata pikiran, dan menyusun langkah praktis sehari-hari tanpa diagnosis. Sementara Psikolog berizin praktik resmi (Rp179.000–Rp249.000/sesi) siap membantumu dengan asesmen dan pendampingan psikologis yang lebih mendalam.',
  },
  {
    id: 'durasi',
    question: 'Berapa lama durasi sesi dan metode apa saja yang tersedia?',
    answer:
      'Setiap sesi berlangsung selama 50 menit penuh. Kamu bebas memilih Chat, Voice Call, atau Video Call dengan tarif yang sama di tiap layanan — tanpa biaya tambahan untuk ganti metode. Tersedia juga paket 2 sesi (hemat 10%) dan 4 sesi (hemat 15%) untuk pendampingan berkelanjutan.',
  },
  {
    id: 'pertama-kali',
    question: 'Saya belum pernah konseling sebelumnya, harus mulai dari mana?',
    answer:
      'Tidak apa-apa kalau kamu masih bingung mau cerita dari mana atau ragu memilih layanan. Coba Panduan 4 Pertanyaan (< 1 menit, tanpa skor dan tanpa diagnosis) untuk mendapat saran langkah awal, lalu ceritakan hal yang paling terasa hari ini — praktisi kami akan memandumu perlahan tanpa menghakimi.',
  },
  {
    id: 'gratis-tools',
    question: 'Apakah fitur Latihan Napas dan Mood Tracker berbayar?',
    answer:
      'Gratis sepenuhnya. Fitur Latihan Napas 60 detik (Box Breathing) dan Mood Tracker Harian di menu Self-Care bisa langsung kamu pakai kapan saja untuk menenangkan pikiran atau mencatat perasaan harian — tanpa harus memesan sesi konseling dulu.',
  },
  {
    id: 'darurat',
    question: 'Bagaimana jika saya sedang dalam kondisi krisis darurat?',
    answer:
      'Humind adalah layanan konseling terjadwal, bukan layanan gawat darurat (IGD) maupun peresepan obat. Jika kamu atau orang terdekat sedang berada dalam kondisi darurat keselamatan jiwa, segera hubungi layanan krisis 24 jam SEJIWA di 119 (tekan 8), LISA di 0811-3815-472, atau layanan darurat 112.',
  },
];

const revealProps = {
  initial: { opacity: 1, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 'some' },
  transition: { duration: 0.55, ease: EASE_HUMIND },
};

export default function LandingPage() {
  const location = useLocation();
  const [activeFaqId, setActiveFaqId] = useState(FAQ_ITEMS[0].id);
  const [isEmergencyOpen, setIsEmergencyOpen] = useState(false);

  const activeFaq = FAQ_ITEMS.find((item) => item.id === activeFaqId) || FAQ_ITEMS[0];

  useEffect(() => {
    if (!location.hash) return undefined;
    const id = location.hash.replace('#', '');
    const timer = setTimeout(() => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }, 80);
    return () => clearTimeout(timer);
  }, [location.hash]);

  const scrollToNextSection = () => {
    const nextSection = document.getElementById('manifesto');
    if (nextSection) {
      nextSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-white">
      {/* ═══════════════════════════════════════════════════════
          SECTION 1: FRAMED COBALT HERO (White Outer + Humind Blue Core)
      ═══════════════════════════════════════════════════════ */}
      <section id="hero" className="px-3 sm:px-5 lg:px-6 pt-1 pb-6">
        <div className="max-w-[1400px] mx-auto">
          <div className="relative rounded-[24px] sm:rounded-[36px] bg-humind-cobalt overflow-hidden min-h-[540px] sm:min-h-[620px] lg:h-[calc(100dvh-96px)] lg:min-h-[620px] lg:max-h-[780px] flex flex-col justify-between shadow-hero ring-1 ring-humind-cobalt/20">
            {/* Hero Copy Block: Clean solid cobalt top area, strictly 2-line headline */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: EASE_HUMIND }}
              className="relative z-20 text-center max-w-4xl mx-auto px-4 sm:px-8 pt-8 sm:pt-12 lg:pt-14 space-y-3 sm:space-y-3.5 shrink-0"
            >
              <h1 className="font-display text-[28px] sm:text-[46px] lg:text-[56px] font-semibold tracking-[-0.015em] leading-[1.12] text-white">
                Tak perlu selalu kuat,
                <br />
                pikiranmu layak{' '}
                <span className="text-humind-lime">didengar.</span>
              </h1>

              <p className="text-xs sm:text-base text-white/85 leading-relaxed max-w-[46ch] sm:max-w-[54ch] mx-auto">
                Mulai sesi telekonseling ringan bersama Konselor Sebaya atau pendampingan lebih mendalam bareng Psikolog. Rahasia terjaga dan bebas pakai nama samaran.
              </p>
            </motion.div>

            {/* Middle Seamless Editorial Illustration — Sits cleanly BELOW text and ABOVE CTAs */}
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.08, ease: EASE_HUMIND }}
              className="relative z-10 flex-1 flex items-center justify-center px-2 sm:px-8 my-1 min-h-[235px] sm:min-h-[260px]"
            >
              <div
                className="relative w-full max-w-[820px] h-[245px] sm:h-[290px] lg:h-[330px] overflow-hidden"
                style={{
                  maskImage: 'radial-gradient(ellipse 90% 90% at 50% 58%, black 64%, transparent 100%)',
                  WebkitMaskImage: 'radial-gradient(ellipse 90% 90% at 50% 58%, black 64%, transparent 100%)',
                }}
              >
                <img
                  src="/images/hero-editorial-art.jpg"
                  alt=""
                  className="w-full h-full object-cover object-[50%_92%] scale-[1.22] sm:scale-[1.06] lg:scale-100 origin-bottom select-none pointer-events-none"
                  draggable={false}
                />
              </div>
            </motion.div>

            {/* Bottom Anchored CTA Bar — Clean breathing room below illustration */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16, ease: EASE_HUMIND }}
              className="relative z-20 px-4 sm:px-8 pt-2 pb-5 sm:pb-7 lg:pb-8 flex flex-col items-center gap-3.5 shrink-0"
            >
              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                <Link
                  to="/konseling"
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-full"
                >
                  <ActionPill tone="white" size="md" className="sm:pl-6 sm:pr-2 sm:py-2 sm:text-[15px]">
                    Mulai Konseling
                  </ActionPill>
                </Link>
                <Link
                  to="/self-care/mood-tracker"
                  className="inline-flex items-center gap-2 px-4 py-2.5 sm:px-5 sm:py-3 rounded-full text-xs sm:text-sm font-semibold text-white bg-humind-ink/30 hover:bg-humind-ink/50 ring-1 ring-white/25 transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime"
                >
                  <Smiley weight="fill" className="w-4 h-4 text-humind-lime shrink-0" aria-hidden="true" />
                  <span>Mood Tracker</span>
                </Link>
              </div>

              {/* Mobile & Tablet (< lg) Non-Overlapping Corner Row */}
              <div className="lg:hidden w-full flex items-center justify-between pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsEmergencyOpen(true)}
                  className="inline-flex items-center gap-2 text-xs font-medium text-white/85 hover:text-white rounded-full pl-1.5 pr-3 py-1 bg-white/10 border border-white/20 transition-colors"
                  aria-haspopup="dialog"
                  aria-expanded={isEmergencyOpen}
                >
                  <span className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center">
                    <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-300 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-400" />
                    </span>
                  </span>
                  <span>Darurat 119</span>
                </button>

                <button
                  type="button"
                  onClick={scrollToNextSection}
                  className="inline-flex items-center gap-2 text-xs font-medium text-white/85 hover:text-white rounded-full pl-3 pr-1.5 py-1 bg-white/10 border border-white/20 transition-colors"
                  aria-label="Gulir ke bagian berikutnya"
                >
                  <span>Scroll down</span>
                  <span className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center">
                    <ArrowDown weight="bold" className="w-3 h-3 text-humind-lime" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </motion.div>

            {/* Desktop (>= lg) Bottom-Left Emergency Hotline Trigger — Mirrors Scroll Down on the right */}
            <motion.button
              type="button"
              onClick={() => setIsEmergencyOpen(true)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.25, ease: EASE_HUMIND }}
              aria-haspopup="dialog"
              aria-expanded={isEmergencyOpen}
              aria-label="Buka daftar hotline darurat 24 jam"
              className="hidden lg:inline-flex items-center gap-2.5 absolute left-8 bottom-8 z-20 text-xs font-medium text-white/80 hover:text-white transition-colors duration-200 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-full pl-1.5 pr-3 py-1.5 hover:bg-white/10"
            >
              <span className="w-7 h-7 rounded-full border border-white/25 bg-white/10 flex items-center justify-center group-hover:border-rose-300/80 transition-colors">
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-300 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-400" />
                </span>
              </span>
              <span>Darurat 119</span>
            </motion.button>

            {/* Desktop (>= lg) Bottom-Right Subtle Animated Scroll Down Indicator */}
            <motion.button
              type="button"
              onClick={scrollToNextSection}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.25, ease: EASE_HUMIND }}
              aria-label="Gulir ke bagian berikutnya"
              className="hidden lg:inline-flex items-center gap-2.5 absolute right-8 bottom-8 z-20 text-xs font-medium text-white/80 hover:text-white transition-colors duration-200 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-full pl-3 pr-1.5 py-1.5 hover:bg-white/10"
            >
              <span>Scroll down</span>
              <span className="w-7 h-7 rounded-full border border-white/25 bg-white/10 flex items-center justify-center group-hover:border-humind-lime/70 transition-colors">
                <motion.span
                  aria-hidden="true"
                  animate={{ y: [0, 3, 0] }}
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="inline-flex items-center justify-center"
                >
                  <ArrowDown weight="bold" className="w-3.5 h-3.5 text-humind-lime" />
                </motion.span>
              </span>
            </motion.button>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          SECTION 2: EDITORIAL MANIFESTO + ASYMMETRIC PROOF BAND
      ═══════════════════════════════════════════════════════ */}
      <section id="manifesto" className="py-24 lg:py-32 px-4 sm:px-6 lg:px-8 scroll-mt-16">
        <div className="max-w-[1200px] mx-auto space-y-16 lg:space-y-20">
          <motion.div {...revealProps} className="max-w-4xl mx-auto text-center">
            <h2 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.015em] leading-[1.24] text-humind-ink">
              Humind adalah ruang aman telekonseling yang membantu mahasiswa{' '}
              <span className="text-humind-cobalt">meredakan beban pikiran</span> bersama Konselor Sebaya dan Psikolog.
            </h2>
          </motion.div>

          {/* Asymmetric 3-Part Editorial Composition (Stat / Candid Photo / Commitment) */}
          <motion.div
            {...revealProps}
            className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 items-center"
          >
            {/* Left: Clean Tabular Price Transparency */}
            <div className="md:col-span-3 space-y-3 md:text-left text-center">
              <div className="font-display text-5xl lg:text-6xl font-semibold tracking-[-0.025em] text-humind-ink tabular-nums-clean">
                Rp59rb
              </div>
              <p className="text-sm font-semibold text-humind-ink">
                Mulai Ramah Mahasiswa
              </p>
              <p className="text-sm text-humind-neutral-500 leading-relaxed">
                Konselor Sebaya Rp59.000/sesi atau Psikolog mulai Rp179.000 — bebas pilih Chat, Voice, atau Video Call dengan tarif sama.
              </p>
            </div>

            {/* Center: Double-Bezel Authentic Candid Photograph (Zero overlaid pills) */}
            <div className="md:col-span-5">
              <div className="p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06] shadow-soft">
                <div className="overflow-hidden rounded-[22px] aspect-[4/3] bg-humind-neutral-100">
                  <img
                    src="/hero-photo.jpg"
                    alt="Mahasiswa Indonesia duduk santai di sofa menggunakan ponsel dengan suasana tenang"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
              </div>
            </div>

            {/* Right: Anonymity & Format Commitment */}
            <div className="md:col-span-4 space-y-5">
              <div className="flex items-center gap-2 text-humind-cobalt">
                <ChatCircleText weight="fill" className="w-5 h-5" aria-hidden="true" />
                <Phone weight="fill" className="w-5 h-5" aria-hidden="true" />
                <VideoCamera weight="fill" className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-sans text-xl font-semibold tracking-[-0.01em] text-humind-ink leading-snug">
                Cerita sesuai ritmemu, dengan nama samaran bila perlu.
              </h3>
              <p className="text-sm text-humind-neutral-600 leading-relaxed">
                Tidak ada kewajiban langsung menyalakan kamera. Mulai dari chat teks 50 menit penuh dan ubah metode kapan saja kamu merasa siap.
              </p>
              <Link
                to="/konseling"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-humind-cobalt hover:text-humind-ink transition-colors group"
              >
                <span>Pilih layanan konseling</span>
                <ArrowUpRight
                  weight="bold"
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          SECTION 3: STICKY SCROLL-DRIVEN HORIZONTAL TOPIC DECK (Eyebrow #1 of 2)
      ═══════════════════════════════════════════════════════ */}
      <HorizontalTopicsSection topics={STUDENT_TOPICS} />

      {/* ═══════════════════════════════════════════════════════
          SECTION 4: CARA MULAI KONSELING (Interactive GSAP Timeline + Custom Vectors)
      ═══════════════════════════════════════════════════════ */}
      <HowItWorksSection />

      {/* ═══════════════════════════════════════════════════════
          SECTION 5: FRAMED DEEP-OCEANIC CALM BAND (Box Breathing 60s)
      ═══════════════════════════════════════════════════════ */}
      <section className="px-3 sm:px-5 lg:px-6 py-8">
        <motion.div
          {...revealProps}
          className="max-w-[1400px] mx-auto rounded-[28px] sm:rounded-[36px] bg-humind-cobalt-deep text-white overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 p-6 sm:p-12 lg:p-16 space-y-5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-humind-lime">
                <Wind weight="fill" className="w-4 h-4" aria-hidden="true" />
                <span>Panic Grounding 60 Detik</span>
              </div>

              <h2 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-semibold tracking-[-0.015em] leading-[1.14] text-white max-w-[18ch]">
                Dada terasa sesak atau sedang cemas berat?
              </h2>

              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-[48ch]">
                Berhenti sejenak. Ikuti panduan visual Box Breathing (4 detik tarik, 4 detik tahan, 4 detik embus) untuk membantu menenangkan sistem sarafmu dalam satu menit. Gratis dan langsung bisa dicoba tanpa login.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  to="/self-care/latihan-napas"
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-full"
                >
                  <ActionPill tone="white" size="lg">
                    Mulai Latihan Napas
                  </ActionPill>
                </Link>
                <Link
                  to="/self-care/mood-tracker"
                  className="text-sm font-semibold text-white/85 hover:text-humind-lime transition-colors underline underline-offset-4"
                >
                  Atau buka Daily Mood Tracker
                </Link>
              </div>
            </div>

            {/* Right Seamless Risograph Breath Artwork */}
            <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10">
              <div
                className="overflow-hidden rounded-[24px] aspect-[4/3] bg-[#1353B4]"
                style={{
                  maskImage: 'radial-gradient(ellipse 92% 92% at 50% 50%, black 70%, transparent 100%)',
                  WebkitMaskImage: 'radial-gradient(ellipse 92% 92% at 50% 50%, black 70%, transparent 100%)',
                }}
              >
                <img
                  src="/images/grounding-calm.jpg"
                  alt="Ilustrasi ritme napas konsentris dan daun eucalyptus bernuansa biru tenang"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          SECTION 6: SPLIT QUESTION / DARK ANSWER PANEL (Eyebrow #2 of 2)
      ═══════════════════════════════════════════════════════ */}
      <section id="faq" className="py-24 lg:py-32 px-4 sm:px-6 lg:px-8 scroll-mt-20">
        <div className="max-w-[1280px] mx-auto space-y-12">
          <motion.div {...revealProps} className="space-y-3 max-w-xl">
            <span className="inline-block text-xs font-semibold uppercase tracking-[0.16em] text-humind-cobalt">
              Pusat Bantuan
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.015em] leading-[1.14] text-humind-ink">
              Pertanyaan yang sering ditanyakan sebelum memulai.
            </h2>
          </motion.div>

          <motion.div
            {...revealProps}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
          >
            {/* Left: Interactive Question Selector */}
            <div className="lg:col-span-6 space-y-2" role="tablist" aria-label="Daftar Pertanyaan Umum">
              {FAQ_ITEMS.map((item) => {
                const isSelected = item.id === activeFaq.id;
                return (
                  <div key={item.id}>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveFaqId(item.id)}
                      className={`w-full text-left px-5 py-4 rounded-2xl flex items-center justify-between gap-4 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                        isSelected
                          ? 'bg-humind-cobalt text-white shadow-soft'
                          : 'bg-humind-surface/80 text-humind-ink hover:bg-humind-primary-50'
                      }`}
                    >
                      <span className="text-sm sm:text-[15px] font-semibold leading-snug">
                        {item.question}
                      </span>
                      <ArrowRight
                        weight="bold"
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          isSelected ? 'text-humind-lime translate-x-0.5' : 'text-humind-neutral-400'
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {/* Mobile Inline Answer Fallback (< lg) */}
                    <AnimatePresence initial={false}>
                      {isSelected && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25, ease: EASE_HUMIND }}
                          className="lg:hidden overflow-hidden"
                        >
                          <div className="mt-2 mb-3 p-5 rounded-2xl bg-humind-cobalt text-white/90 text-sm leading-relaxed">
                            {item.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            {/* Right: Dedicated Cobalt Answer Panel (Desktop) */}
            <div className="hidden lg:flex lg:col-span-6">
              <div className="w-full rounded-[28px] bg-humind-cobalt text-white p-10 flex flex-col justify-between min-h-[380px] shadow-hero">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeFaq.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: EASE_HUMIND }}
                    className="space-y-6"
                  >
                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-humind-lime">
                      <ChatCircleText weight="fill" className="w-4 h-4" aria-hidden="true" />
                      <span>Jawaban Humind</span>
                    </div>

                    <h3 className="font-sans text-2xl font-semibold tracking-[-0.015em] leading-snug text-white">
                      {activeFaq.question}
                    </h3>

                    <p className="text-base text-white/80 leading-relaxed max-w-[48ch]">
                      {activeFaq.answer}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="pt-8 border-t border-white/10 flex items-center justify-between gap-4">
                  <span className="text-xs text-white/65">
                    Bingung mulai dari Konselor Sebaya atau Psikolog?
                  </span>
                  <Link
                    to="/konseling/panduan"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-lime hover:text-white transition-colors whitespace-nowrap"
                  >
                    <span>Coba panduan 4 pertanyaan</span>
                    <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <EmergencyModal
        isOpen={isEmergencyOpen}
        onClose={() => setIsEmergencyOpen(false)}
      />
    </div>
  );
}
