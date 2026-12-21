import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowDown,
  ArrowUpRight,
  Plus,
  Minus,
  Wind,
  Smiley,
  ChatCircleText,
  Phone,
  VideoCamera,
} from '@phosphor-icons/react';
import { ActionPill } from '../../components/common/Button';
import { EmergencyModal } from '../../components/layout/EmergencyBanner';
import HorizontalTopicsSection from './HorizontalTopicsSection';
import { SPECIALTIES } from '../../data/specialties';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const STUDENT_TOPICS = SPECIALTIES.map((item) => ({
  id: item.slug,
  tag: item.tag,
  title: item.display_name,
  desc: item.description,
  icon: item.icon,
}));

const SAFE_SPACE_PILLARS = [
  {
    number: '01',
    title: 'Psikolog Klinis Berizin SIPP Aktif',
    summary: 'Seluruh mitra konselor diverifikasi izin praktiknya langsung melalui Himpunan Psikologi Indonesia (HIMPSI).',
    detail: 'Kamu tidak perlu menebak kredibilitas konselor. Setiap profil menampilkan nomor SIPP, keahlian klinis utama, serta pendekatan terapi yang jelas sebelum kamu memilih jadwal.',
  },
  {
    number: '02',
    title: 'Mode Curhat Anonim Tanpa Stigma',
    summary: 'Aktifkan nama samaran kapan saja bila kamu belum siap membagikan identitas aslimu.',
    detail: 'Identitas kampus dan nama lengkapmu tetap terlindungi. Psikolog hanya melihat nama alias yang kamu tentukan agar kamu bebas bercerita dari hal paling personal sekalipun.',
  },
  {
    number: '03',
    title: 'Pilih Chat, Voice, atau Video Call',
    summary: 'Sesuaikan kenyamanan bercerita dengan energimu hari itu, semua dalam durasi 50 menit penuh.',
    detail: 'Sedang tidak sanggup menyalakan kamera? Mulai dari sesi teks interaktif atau panggilan suara. Kamu bisa beralih ke video call di sesi berikutnya sesuai kesiapanmu.',
  },
  {
    number: '04',
    title: 'Tarif Jelas dan Ramah Mahasiswa',
    summary: 'Biaya sesi ditampilkan utuh di awal tanpa potongan tersembunyi atau paket berlangganan yang menjebak.',
    detail: 'Kami merancang struktur tarif yang transparan agar mahasiswa dan dewasa muda dapat mengakses bantuan profesional secara berkelanjutan tanpa beban finansial berlebih.',
  },
];

const FAQ_ITEMS = [
  {
    id: 'anonim',
    question: 'Apakah identitas dan cerita saya benar-benar dirahasiakan?',
    answer:
      'Ya. Seluruh percakapan tunduk pada Kode Etik Psikologi Indonesia (HIMPSI) dan perlindungan data pribadi. Kamu juga dapat mengaktifkan Mode Curhat Anonim agar psikolog hanya melihat nama samaran yang kamu pilih.',
  },
  {
    id: 'durasi',
    question: 'Berapa lama durasi setiap sesi konseling di Humind?',
    answer:
      'Setiap sesi konseling berlangsung selama 50 menit penuh. Kamu bebas memilih metode yang paling nyaman, mulai dari Chat interaktif, Voice Call, hingga Video Call tatap muka.',
  },
  {
    id: 'siapa-psikolog',
    question: 'Siapa yang akan mendengarkan cerita saya?',
    answer:
      'Kamu akan berbicara langsung dengan Psikolog Klinis profesional bergelar Magister Profesi (S2) yang memiliki Surat Izin Praktik Psikologi (SIPP) aktif dan berpengalaman menangani isu mahasiswa serta dewasa muda.',
  },
  {
    id: 'pertama-kali',
    question: 'Saya belum pernah konseling sebelumnya, harus mulai dari mana?',
    answer:
      'Tidak masalah jika kamu bingung harus bercerita mulai dari mana. Pilih topik yang paling dekat dengan kondisimu saat ini, lalu psikolog kami akan memandu percakapan secara perlahan tanpa menghakimi.',
  },
  {
    id: 'gratis-tools',
    question: 'Apakah fitur Latihan Napas dan Mood Tracker berbayar?',
    answer:
      'Tidak. Panduan Box Breathing 60 detik dan Daily Mood Tracker sepenuhnya gratis dan dapat kamu gunakan kapan saja tanpa perlu mendaftar akun atau memesan sesi terlebih dahulu.',
  },
  {
    id: 'darurat',
    question: 'Bagaimana jika saya sedang dalam kondisi krisis darurat?',
    answer:
      'Humind adalah layanan konseling terjadwal non-IGD. Bila kamu atau orang terdekat sedang berada dalam ancaman bahaya keselamatan jiwa, segera hubungi hotline bebas pulsa 24 jam SEJIWA di 119 ext 8 atau layanan darurat 112.',
  },
];

const revealProps = {
  initial: { opacity: 1, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 'some' },
  transition: { duration: 0.55, ease: EASE_HUMIND },
};

export default function LandingPage() {
  const [openPillar, setOpenPillar] = useState('01');
  const [activeFaqId, setActiveFaqId] = useState(FAQ_ITEMS[0].id);
  const [isEmergencyOpen, setIsEmergencyOpen] = useState(false);

  const activeFaq = FAQ_ITEMS.find((item) => item.id === activeFaqId) || FAQ_ITEMS[0];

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

              <p className="text-xs sm:text-base text-white/85 leading-relaxed max-w-[44ch] sm:max-w-[48ch] mx-auto">
                Telekonseling rahasia bersama psikolog klinis berizin SIPP untuk mahasiswa dan dewasa muda. Bisa mulai secara anonim.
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
                  to="/psychologists"
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-full"
                >
                  <ActionPill tone="white" size="md" className="sm:pl-6 sm:pr-2 sm:py-2 sm:text-[15px]">
                    Mulai Konseling
                  </ActionPill>
                </Link>
                <Link
                  to="/wellness"
                  className="inline-flex items-center gap-2 px-4 py-2.5 sm:px-5 sm:py-3 rounded-full text-xs sm:text-sm font-semibold text-white bg-humind-ink/30 hover:bg-humind-ink/50 ring-1 ring-white/25 transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime"
                >
                  <Smiley weight="duotone" className="w-4 h-4 text-humind-lime shrink-0" aria-hidden="true" />
                  <span>Mood Checker</span>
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
              <span className="text-humind-cobalt">meredakan beban pikiran</span> dan menemukan langkah pulih bersama psikolog berlisensi.
            </h2>
          </motion.div>

          {/* Asymmetric 3-Part Editorial Composition (Stat / Candid Photo / Commitment) */}
          <motion.div
            {...revealProps}
            className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 items-center"
          >
            {/* Left: Clean Tabular Guarantee */}
            <div className="md:col-span-3 space-y-3 md:text-left text-center">
              <div className="font-display text-5xl lg:text-6xl font-semibold tracking-[-0.025em] text-humind-ink tabular-nums-clean">
                100%
              </div>
              <p className="text-sm font-semibold text-humind-ink">
                Psikolog Berizin SIPP Aktif
              </p>
              <p className="text-sm text-humind-neutral-500 leading-relaxed">
                Setiap konselor melewati verifikasi surat izin praktik resmi HIMPSI sebelum membuka jadwal di Humind.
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
                <ChatCircleText weight="duotone" className="w-5 h-5" aria-hidden="true" />
                <Phone weight="duotone" className="w-5 h-5" aria-hidden="true" />
                <VideoCamera weight="duotone" className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-sans text-xl font-semibold tracking-[-0.01em] text-humind-ink leading-snug">
                Cerita sesuai ritmemu, dengan nama samaran bila perlu.
              </h3>
              <p className="text-sm text-humind-neutral-600 leading-relaxed">
                Tidak ada kewajiban langsung menyalakan kamera. Mulai dari sesi chat 50 menit penuh dan ubah metode kapan saja kamu merasa siap.
              </p>
              <Link
                to="/psychologists"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-humind-cobalt hover:text-humind-ink transition-colors group"
              >
                <span>Lihat daftar psikolog</span>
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
          SECTION 4: RUANG AMAN (Asymmetric Photo + Numbered Disclosure)
      ═══════════════════════════════════════════════════════ */}
      <section id="ruang-aman" className="py-24 lg:py-32 px-4 sm:px-6 lg:px-8 scroll-mt-20">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Heading + Candid 35mm Psychologist Session Photo */}
          <motion.div {...revealProps} className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.015em] leading-[1.14] text-humind-ink">
                Standar ruang aman yang kami jaga di setiap sesi.
              </h2>
              <p className="text-sm sm:text-base text-humind-neutral-600 leading-relaxed max-w-[44ch]">
                Dirancang agar kamu dapat meminta bantuan profesional dengan tenang, jelas biayanya, dan tanpa rasa cemas soal privasi.
              </p>
            </div>

            <div className="p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06] shadow-soft">
              <div className="overflow-hidden rounded-[22px] aspect-[4/3] bg-humind-neutral-100">
                <img
                  src="/images/psychologist-session.jpg"
                  alt="Psikolog klinis Indonesia mendengarkan sesi telekonseling dengan ramah di ruang terang"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </motion.div>

          {/* Right Column: Clean Interactive Numbered Disclosure Rows */}
          <motion.div {...revealProps} className="lg:col-span-7 divide-y divide-humind-neutral-200/80 border-t border-b border-humind-neutral-200/80">
            {SAFE_SPACE_PILLARS.map((pillar) => {
              const isOpen = openPillar === pillar.number;

              return (
                <div key={pillar.number} className="py-6">
                  <button
                    type="button"
                    onClick={() => setOpenPillar(isOpen ? '' : pillar.number)}
                    aria-expanded={isOpen}
                    className="w-full flex items-start justify-between gap-4 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-xl"
                  >
                    <div className="flex items-start gap-4 sm:gap-6">
                      <span
                        className={`font-sans text-sm font-semibold pt-1 tabular-nums-clean transition-colors ${
                          isOpen ? 'text-humind-cobalt' : 'text-humind-neutral-400'
                        }`}
                      >
                        {pillar.number}
                      </span>
                      <div className="space-y-1.5">
                        <h3 className="font-sans text-lg font-semibold tracking-[-0.01em] text-humind-ink group-hover:text-humind-cobalt transition-colors">
                          {pillar.title}
                        </h3>
                        <p className="text-sm text-humind-neutral-600 leading-relaxed max-w-[54ch]">
                          {pillar.summary}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors duration-200 ${
                        isOpen
                          ? 'bg-humind-cobalt text-white'
                          : 'bg-humind-surface text-humind-ink group-hover:bg-humind-primary-50 group-hover:text-humind-cobalt'
                      }`}
                      aria-hidden="true"
                    >
                      {isOpen ? <Minus weight="bold" className="w-4 h-4" /> : <Plus weight="bold" className="w-4 h-4" />}
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: EASE_HUMIND }}
                        className="overflow-hidden"
                      >
                        <div className="pl-9 sm:pl-12 pr-4 pt-4">
                          <div className="p-4 sm:p-5 rounded-2xl bg-humind-surface text-sm text-humind-neutral-700 leading-relaxed">
                            {pillar.detail}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </motion.div>
        </div>
      </section>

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
                <Wind weight="duotone" className="w-4 h-4" aria-hidden="true" />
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
                  to="/wellness/grounding"
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-full"
                >
                  <ActionPill tone="white" size="lg">
                    Mulai Latihan Napas
                  </ActionPill>
                </Link>
                <Link
                  to="/wellness"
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
                      <ChatCircleText weight="duotone" className="w-4 h-4" aria-hidden="true" />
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
                  <span className="text-xs text-white/55">
                    Masih ragu memilih metode yang cocok?
                  </span>
                  <Link
                    to="/psychologists"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-lime hover:text-white transition-colors whitespace-nowrap"
                  >
                    <span>Lihat profil psikolog</span>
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
