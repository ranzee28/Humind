import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Heart,
  ShieldCheck,
  Sparkle,
  Wind,
} from '@phosphor-icons/react';
import { ActionPill } from '../../components/common/Button';
import AboutConversationVector from './AboutConversationVector';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const revealProps = {
  initial: { opacity: 1, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 'some' },
  transition: { duration: 0.5, ease: EASE_HUMIND },
};

const MISSIONS = [
  {
    number: '01',
    title: 'Membuka akses konseling yang jelas dan terjangkau',
    desc: 'Menghubungkan mahasiswa dan dewasa muda dengan Konselor Sebaya (Rp59.000/sesi) maupun Psikolog berizin resmi (Rp179.000–Rp249.000/sesi) — bebas pilih Chat, Voice, atau Video Call dengan tarif yang sama.',
  },
  {
    number: '02',
    title: 'Menjaga privasi tanpa stigma',
    desc: 'Menyediakan Mode Curhat Anonim dengan nama samaran agar siapa pun bisa bercerita dengan aman, bebas dari rasa cemas identitasnya diketahui lingkungan kampus.',
  },
  {
    number: '03',
    title: 'Menghadirkan fitur self-care gratis setiap hari',
    desc: 'Menyediakan Latihan Napas (Box Breathing, 4–7–8, dan Napas Lega) serta Daily Mood Tracker yang bisa langsung digunakan kapan saja tanpa biaya maupun syarat memesan sesi.',
  },
];

const CORE_VALUES = [
  {
    number: '01',
    icon: Heart,
    title: 'Empati Tanpa Penghakiman',
    desc: 'Setiap cerita mahasiswa dan dewasa muda layak didengar apa adanya, sekecil atau sebesar apa pun beban yang sedang dirasakan.',
  },
  {
    number: '02',
    icon: ShieldCheck,
    title: 'Etika & Kerahasiaan',
    desc: 'Pendampingan berjalan berdasarkan etika profesi yang berlaku, persetujuan Informed Consent, dan perlindungan data pribadi — termasuk hasil DASS-21 yang hanya dibaca oleh psikologmu.',
  },
  {
    number: '03',
    icon: Sparkle,
    title: 'Sederhana & Transparan',
    desc: 'Tidak ada istilah rumit yang membingungkan, tidak ada biaya tersembunyi, dan seluruh alur dirancang ramah bagi yang baru pertama kali mencoba konseling.',
  },
];

export default function AboutPage() {
  return (
    <div className="bg-white pb-16">
      {/* ═══════════════════════════════════════════════════════
          SECTION 1: FRAMED COBALT HEADER + EDITORIAL ART
      ═══════════════════════════════════════════════════════ */}
      <section className="px-3 sm:px-5 lg:px-6 pt-1 pb-8">
        <div className="max-w-[1400px] mx-auto rounded-[28px] sm:rounded-[36px] bg-humind-cobalt text-white overflow-hidden shadow-hero">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 p-7 sm:p-10 lg:p-16 space-y-5">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
              >
                <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kembali ke Beranda</span>
              </Link>

              <div className="space-y-4">
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[52px] font-semibold tracking-[-0.015em] leading-[1.12] text-white">
                  Lebih dekat dengan{' '}
                  <span className="text-humind-lime">Humind.</span>
                </h1>
                <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-[50ch]">
                  Lahir dari dua kata sederhana: Human dan Mind. Kami membangun ruang aman yang hangat agar pikiranmu bisa beristirahat dan didengar tanpa harus menunggu semuanya terasa terlalu berat.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 px-6 pb-8 lg:p-10 flex items-center justify-center">
              <div
                className="w-full max-w-[440px] aspect-[4/3] overflow-hidden"
                style={{
                  maskImage: 'radial-gradient(ellipse 90% 90% at 50% 52%, black 64%, transparent 100%)',
                  WebkitMaskImage: 'radial-gradient(ellipse 90% 90% at 50% 52%, black 64%, transparent 100%)',
                }}
              >
                <img
                  src="/images/auth-slide-grow.jpg"
                  alt="Ilustrasi seseorang merawat tanaman bertunas sebagai simbol pertumbuhan dan ketenangan pikiran"
                  className="w-full h-full object-cover object-[50%_54%] scale-[1.28] select-none pointer-events-none"
                  draggable={false}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          SECTION 2: MAKNA HUMAN + MIND & FOTO HUMANIS
      ═══════════════════════════════════════════════════════ */}
      <section className="py-16 lg:py-24 px-4 sm:px-6 lg:px-8">
        <motion.div
          {...revealProps}
          className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center"
        >
          <div className="lg:col-span-6 p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06] shadow-soft">
            <div className="overflow-hidden rounded-[22px] bg-white border border-humind-neutral-100">
              <AboutConversationVector />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block text-xs font-semibold uppercase tracking-[0.16em] text-humind-cobalt">
              Mengapa Humind Hadir
            </span>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-[38px] font-semibold tracking-[-0.015em] leading-[1.18] text-humind-ink">
              Meminta bantuan seharusnya terasa ringan, bukan menakutkan.
            </h2>
            <p className="text-sm sm:text-base text-humind-neutral-600 leading-relaxed max-w-[54ch]">
              Banyak mahasiswa dan dewasa muda memendam rasa lelah, overthinking, hingga bingung arah masa depan karena ragu soal privasi, biaya, atau tidak tahu harus mulai dari mana. Humind hadir lewat pilihan Konselor Sebaya dan Psikolog yang hangat, jelas biayanya, dan mudah dijangkau.
            </p>
            <div className="pt-2 flex flex-wrap gap-6 border-t border-humind-neutral-100 text-xs text-humind-neutral-600">
              <div>
                <p className="font-sans text-sm font-semibold text-humind-ink">Human</p>
                <p className="mt-0.5">Mendampingi dengan empati</p>
              </div>
              <div>
                <p className="font-sans text-sm font-semibold text-humind-ink">Mind</p>
                <p className="mt-0.5">Merawat kesehatan pikiran</p>
              </div>
              <div>
                <p className="font-sans text-sm font-semibold text-humind-ink">Safe Haven</p>
                <p className="mt-0.5">Privat & opsi nama samaran</p>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          SECTION 3: VISI & MISI (Asymmetric Split)
      ═══════════════════════════════════════════════════════ */}
      <section className="py-20 lg:py-24 bg-humind-surface/70 border-y border-humind-neutral-100 px-4 sm:px-6 lg:px-8">
        <motion.div
          {...revealProps}
          className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start"
        >
          {/* Left: Visi Card */}
          <div className="lg:col-span-5 rounded-[28px] bg-humind-cobalt text-white p-8 sm:p-10 shadow-hero space-y-5">
            <span className="inline-block text-xs font-semibold uppercase tracking-[0.16em] text-humind-lime">
              Visi Kami
            </span>
            <h2 className="font-display text-2xl sm:text-[32px] font-semibold tracking-[-0.015em] leading-[1.2] text-white">
              Menjadikan ruang aman kesehatan mental terasa dekat, manusiawi, dan bebas stigma bagi setiap mahasiswa di Indonesia.
            </h2>
            <p className="text-sm text-white/80 leading-relaxed">
              Agar tidak ada lagi yang merasa harus memikul beban pikirannya sendirian di fase kuliah maupun awal dewasa.
            </p>
          </div>

          {/* Right: Misi Rows */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <span className="inline-block text-xs font-semibold uppercase tracking-[0.16em] text-humind-cobalt">
                Misi Kami
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.015em] leading-[1.18] text-humind-ink">
                Tiga langkah nyata yang terus kami jaga.
              </h2>
            </div>

            <div className="divide-y divide-humind-neutral-200/80 border-t border-b border-humind-neutral-200/80">
              {MISSIONS.map((mission) => (
                <div key={mission.number} className="py-6 flex items-start gap-5">
                  <span className="font-sans text-sm font-semibold text-humind-cobalt pt-0.5 tabular-nums-clean shrink-0">
                    {mission.number}
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="font-sans text-lg font-semibold tracking-[-0.01em] text-humind-ink">
                      {mission.title}
                    </h3>
                    <p className="text-sm text-humind-neutral-600 leading-relaxed max-w-[54ch]">
                      {mission.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          SECTION 4: NILAI YANG KAMI PEGANG
      ═══════════════════════════════════════════════════════ */}
      <section className="py-20 lg:py-24 px-4 sm:px-6 lg:px-8">
        <motion.div {...revealProps} className="max-w-[1200px] mx-auto space-y-12">
          <div className="max-w-xl space-y-3">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.015em] leading-[1.14] text-humind-ink">
              Nilai yang menuntun setiap keputusan kami.
            </h2>
            <p className="text-sm sm:text-base text-humind-neutral-600 leading-relaxed">
              Dari cara kami merancang antarmuka hingga cara menjaga kerahasiaan sesi konseling.
            </p>
          </div>

          <div className="divide-y divide-humind-neutral-200/80 border-t border-b border-humind-neutral-200/80">
            {CORE_VALUES.map((val) => {
              const Icon = val.icon;
              return (
                <div
                  key={val.number}
                  className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start"
                >
                  <div className="md:col-span-5 flex items-center gap-4">
                    <div className="w-11 h-11 rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center shrink-0">
                      <Icon weight="fill" className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-humind-neutral-400 tabular-nums-clean">
                        Prinsip {val.number}
                      </span>
                      <h3 className="font-sans text-lg font-semibold tracking-[-0.01em] text-humind-ink">
                        {val.title}
                      </h3>
                    </div>
                  </div>
                  <p className="md:col-span-7 text-sm sm:text-base text-humind-neutral-600 leading-relaxed md:pt-1">
                    {val.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Calm Closing Actions */}
          <div className="pt-4 flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-1">
              <p className="font-sans text-base font-semibold text-humind-ink">
                Siap memulai percakapan dengan tenang?
              </p>
              <p className="text-sm text-humind-neutral-500">
                Pilih Konselor Sebaya atau Psikolog yang cocok untukmu, atau coba latihan napas gratis terlebih dahulu.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/konseling"
                className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-full"
              >
                <ActionPill tone="ink" size="md" icon={ArrowUpRight}>
                  Mulai Konseling
                </ActionPill>
              </Link>
              <Link
                to="/self-care/latihan-napas"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-humind-ink bg-humind-surface hover:bg-humind-primary-50 hover:text-humind-cobalt transition-colors"
              >
                <Wind weight="fill" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
                <span>Latihan Napas 60s</span>
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
