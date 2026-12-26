import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Compass,
  CalendarCheck,
  QrCode,
  ChatCircleText,
} from '@phosphor-icons/react';

const STEPS = [
  {
    number: '01',
    id: 'pilih-layanan',
    badge: 'Langkah 1 · Pilih Layanan',
    title: 'Pilih layanan sesuai kebutuhanmu',
    summary:
      'Mulai ringan bersama Konselor Sebaya (Rp59.000/sesi) atau pendampingan mendalam bersama Psikolog (Rp179.000–Rp249.000/sesi).',
    detail:
      'Masih ragu harus mulai dari mana? Gunakan Panduan 4 Pertanyaan (< 1 menit, tanpa skor dan tanpa diagnosis) untuk mendapat saran langkah awal yang paling pas.',
    ctaLabel: 'Coba panduan 4 pertanyaan',
    ctaTo: '/konseling/panduan',
    icon: Compass,
  },
  {
    number: '02',
    id: 'atur-jadwal',
    badge: 'Langkah 2 · Jadwal & Privasi',
    title: 'Atur jadwal, metode & mode anonim',
    summary:
      'Pilih tanggal dan jam praktik yang pas — bebas pilih Chat, Voice Call, atau Video Call dengan tarif yang sama.',
    detail:
      'Tidak wajib menyalakan kamera maupun memakai nama asli. Kamu bisa mengaktifkan Mode Curhat Anonim dengan nama samaran, serta memilih paket 1, 2 (-10%), atau 4 sesi (-15%).',
    ctaLabel: 'Lihat jadwal praktisi',
    ctaTo: '/konseling',
    icon: CalendarCheck,
  },
  {
    number: '03',
    id: 'bayar-persiapan',
    badge: 'Langkah 3 · Pembayaran & Persiapan',
    title: 'Bayar praktis lewat QRIS & persiapan singkat',
    summary:
      'Selesaikan pembayaran instan via QRIS yang diproses aman oleh Midtrans — jadwal sesimu langsung terkonfirmasi.',
    detail:
      'Khusus sesi bersama Psikolog, tersedia inventori awal DASS-21 sebelum sesi dimulai. Hasilnya tidak ditampilkan otomatis ke klien dan hanya dibaca secara privat oleh psikologmu.',
    ctaLabel: 'Pelajari layanan psikolog',
    ctaTo: '/psikolog',
    icon: QrCode,
  },
  {
    number: '04',
    id: 'sesi-rangkuman',
    badge: 'Langkah 4 · Sesi & Tindak Lanjut',
    title: 'Jalani sesi 50 menit & terima rangkuman',
    summary:
      'Bercerita dengan tenang selama 50 menit penuh tanpa dihakimi, lalu pantau langkah lanjutannya di Jadwal Saya.',
    detail:
      'Setelah sesi selesai, praktisi mengirimkan pesan rangkuman berisi poin refleksi dan langkah praktis yang bisa kamu baca kembali kapan saja — sekaligus kamu bisa memberi ulasan.',
    ctaLabel: 'Mulai pilih layanan',
    ctaTo: '/konseling',
    icon: ChatCircleText,
  },
];

/* ── Bespoke Crisp SVG Vector Illustrations for Each Step ── */
function StepIllustration({ stepIndex }) {
  if (stepIndex === 0) {
    return (
      <svg viewBox="0 0 420 290" fill="none" className="w-full h-auto" aria-hidden="true">
        {/* Soft background geometric grid */}
        <rect x="16" y="16" width="388" height="258" rx="22" fill="#F4F7FC" />
        <circle cx="350" cy="68" r="52" fill="#E3EEFC" />
        <circle cx="68" cy="232" r="38" fill="#E3F8F5" />

        {/* Dashed connector arc */}
        <path
          d="M 132 108 Q 210 52 288 108"
          stroke="#1353B4"
          strokeWidth="1.8"
          strokeDasharray="5 5"
          opacity="0.35"
        />

        {/* Top floating guide pill */}
        <g className="gs-float-slow">
          <rect x="128" y="38" width="164" height="32" rx="16" fill="#0B1B35" />
          <circle cx="147" cy="54" r="6" fill="#4ED7C7" />
          <text
            x="160"
            y="58"
            fill="#FFFFFF"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Panduan 4 Pertanyaan
          </text>
        </g>

        {/* Left Card: Konselor Sebaya */}
        <g className="gs-card-item">
          <rect
            x="38"
            y="96"
            width="162"
            height="148"
            rx="18"
            fill="#FFFFFF"
            stroke="#DCE6F5"
            strokeWidth="1.5"
          />
          <rect x="52" y="112" width="36" height="36" rx="11" fill="#E9FAF7" />
          <circle cx="70" cy="126" r="5" fill="#137A6E" />
          <path d="M60 139 C60 134 80 134 80 139" stroke="#137A6E" strokeWidth="2.5" strokeLinecap="round" />
          <text x="52" y="167" fill="#0B1B35" fontSize="12" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Konselor Sebaya
          </text>
          <text x="52" y="184" fill="#64748B" fontSize="9.5" fontFamily="Plus Jakarta Sans, sans-serif">
            Cerita ringan &amp; action plan
          </text>
          <rect x="52" y="200" width="90" height="26" rx="13" fill="#EFF5FF" />
          <text x="64" y="217" fill="#1353B4" fontSize="10.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Rp59.000
          </text>
        </g>

        {/* Right Card: Psikolog (Active cobalt border highlight) */}
        <g className="gs-card-item">
          <rect
            x="220"
            y="96"
            width="162"
            height="148"
            rx="18"
            fill="#FFFFFF"
            stroke="#1353B4"
            strokeWidth="2"
          />
          <rect x="234" y="112" width="36" height="36" rx="11" fill="#1353B4" />
          <path
            d="M252 121 L260 125 V131 C260 136 256 139.5 252 141 C248 139.5 244 136 244 131 V125 L252 121 Z"
            fill="#4ED7C7"
          />
          <rect x="318" y="116" width="50" height="20" rx="10" fill="#4ED7C7" />
          <text x="328" y="129.5" fill="#0B1B35" fontSize="9" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Berizin
          </text>
          <text x="234" y="167" fill="#0B1B35" fontSize="12" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Psikolog
          </text>
          <text x="234" y="184" fill="#64748B" fontSize="9.5" fontFamily="Plus Jakarta Sans, sans-serif">
            Asesmen &amp; pendampingan
          </text>
          <rect x="234" y="200" width="110" height="26" rx="13" fill="#1353B4" />
          <text x="246" y="217" fill="#FFFFFF" fontSize="10.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Mulai Rp179rb
          </text>
        </g>
      </svg>
    );
  }

  if (stepIndex === 1) {
    return (
      <svg viewBox="0 0 420 290" fill="none" className="w-full h-auto" aria-hidden="true">
        <rect x="16" y="16" width="388" height="258" rx="22" fill="#F4F7FC" />
        <circle cx="358" cy="226" r="46" fill="#E3EEFC" />

        {/* Calendar Card */}
        <g className="gs-card-item">
          <rect x="38" y="38" width="204" height="154" rx="18" fill="#FFFFFF" stroke="#DCE6F5" strokeWidth="1.5" />
          <text x="54" y="62" fill="#0B1B35" fontSize="11.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Pilih Jadwal Sesi
          </text>
          <rect x="172" y="48" width="54" height="20" rx="10" fill="#E9FAF7" />
          <text x="182" y="61" fill="#137A6E" fontSize="9" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            50 mnt
          </text>

          {/* 4 mini date boxes */}
          {[
            { x: 54, d: '27', m: 'Des', active: true },
            { x: 98, d: '28', m: 'Des', active: false },
            { x: 142, d: '29', m: 'Des', active: false },
            { x: 186, d: '30', m: 'Des', active: false },
          ].map((item) => (
            <g key={item.d}>
              <rect
                x={item.x}
                y="78"
                width="38"
                height="42"
                rx="10"
                fill={item.active ? '#1353B4' : '#F4F7FC'}
              />
              <text
                x={item.x + 19}
                y="96"
                textAnchor="middle"
                fill={item.active ? '#FFFFFF' : '#0B1B35'}
                fontSize="11.5"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {item.d}
              </text>
              <text
                x={item.x + 19}
                y="110"
                textAnchor="middle"
                fill={item.active ? '#93EADF' : '#64748B'}
                fontSize="8.5"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {item.m}
              </text>
            </g>
          ))}

          {/* Time slot pills */}
          <rect x="54" y="134" width="78" height="28" rx="10" fill="#EFF5FF" stroke="#1353B4" strokeWidth="1.5" />
          <text x="93" y="152" textAnchor="middle" fill="#1353B4" fontSize="10" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            10:00 WIB
          </text>
          <rect x="140" y="134" width="84" height="28" rx="10" fill="#F4F7FC" />
          <text x="182" y="152" textAnchor="middle" fill="#475569" fontSize="10" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
            14:00 WIB
          </text>
        </g>

        {/* Right Side: Flat Method Pills */}
        <g className="gs-card-item">
          <rect x="256" y="38" width="126" height="154" rx="18" fill="#FFFFFF" stroke="#DCE6F5" strokeWidth="1.5" />
          <text x="270" y="61" fill="#0B1B35" fontSize="10.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Tarif Sama
          </text>
          {[
            { y: 74, label: 'Chat Teks', active: true },
            { y: 110, label: 'Voice Call', active: false },
            { y: 146, label: 'Video Call', active: false },
          ].map((m) => (
            <g key={m.label}>
              <rect
                x="270"
                y={m.y}
                width="98"
                height="28"
                rx="10"
                fill={m.active ? '#1353B4' : '#F4F7FC'}
              />
              <circle cx="284" cy={m.y + 14} r="4" fill={m.active ? '#4ED7C7' : '#94A3B8'} />
              <text
                x="295"
                y={m.y + 17.5}
                fill={m.active ? '#FFFFFF' : '#334155'}
                fontSize="10"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {m.label}
              </text>
            </g>
          ))}
        </g>

        {/* Bottom Anonymous Mode Toggle Card */}
        <g className="gs-card-item">
          <rect x="38" y="206" width="344" height="50" rx="16" fill="#0B1B35" />
          <circle cx="64" cy="231" r="12" fill="#1353B4" />
          <text x="64" y="235" textAnchor="middle" fill="#4ED7C7" fontSize="10" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            KB
          </text>
          <text x="86" y="227" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Mode Curhat Anonim Aktif
          </text>
          <text x="86" y="242" fill="#94A3B8" fontSize="9.5" fontFamily="Plus Jakarta Sans, sans-serif">
            Tampil sebagai “Kawan Biru”
          </text>
          {/* Toggle pill with animated knob */}
          <rect x="318" y="219" width="46" height="24" rx="12" fill="#4ED7C7" />
          <circle className="gs-toggle-knob" cx="330" cy="231" r="8.5" fill="#0B1B35" />
        </g>
      </svg>
    );
  }

  if (stepIndex === 2) {
    return (
      <svg viewBox="0 0 420 290" fill="none" className="w-full h-auto" aria-hidden="true">
        <rect x="16" y="16" width="388" height="258" rx="22" fill="#F4F7FC" />
        <circle cx="74" cy="64" r="44" fill="#E3EEFC" />

        {/* Left: Crisp Stylized QRIS Payment Card with GSAP Scan Beam */}
        <g className="gs-card-item">
          <rect x="40" y="42" width="164" height="206" rx="18" fill="#FFFFFF" stroke="#DCE6F5" strokeWidth="1.5" />
          <rect x="56" y="56" width="52" height="18" rx="9" fill="#E9FAF7" />
          <text x="82" y="68" textAnchor="middle" fill="#137A6E" fontSize="9" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            QRIS
          </text>
          <text x="188" y="68" textAnchor="end" fill="#64748B" fontSize="8.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
            Midtrans
          </text>

          {/* Geometric QR Pattern */}
          <g transform="translate(64, 86)">
            <rect width="116" height="116" rx="12" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.2" />
            {/* 3 QR Finder Corners */}
            <rect x="12" y="12" width="28" height="28" rx="5" stroke="#0B1B35" strokeWidth="4" />
            <rect x="20" y="20" width="12" height="12" rx="2" fill="#1353B4" />
            <rect x="76" y="12" width="28" height="28" rx="5" stroke="#0B1B35" strokeWidth="4" />
            <rect x="84" y="20" width="12" height="12" rx="2" fill="#0B1B35" />
            <rect x="12" y="76" width="28" height="28" rx="5" stroke="#0B1B35" strokeWidth="4" />
            <rect x="20" y="84" width="12" height="12" rx="2" fill="#0B1B35" />
            {/* Decorative QR Modules */}
            <rect x="50" y="14" width="8" height="8" rx="2" fill="#0B1B35" />
            <rect x="62" y="24" width="8" height="8" rx="2" fill="#1353B4" />
            <rect x="50" y="38" width="12" height="8" rx="2" fill="#0B1B35" />
            <rect x="14" y="52" width="10" height="8" rx="2" fill="#0B1B35" />
            <rect x="30" y="54" width="14" height="8" rx="2" fill="#1353B4" />
            <rect x="52" y="54" width="16" height="16" rx="4" fill="#1353B4" />
            <rect x="76" y="52" width="10" height="10" rx="2" fill="#0B1B35" />
            <rect x="92" y="56" width="12" height="8" rx="2" fill="#0B1B35" />
            <rect x="50" y="78" width="10" height="10" rx="2" fill="#0B1B35" />
            <rect x="68" y="80" width="14" height="8" rx="2" fill="#1353B4" />
            <rect x="88" y="76" width="16" height="12" rx="3" fill="#0B1B35" />
            <rect x="52" y="94" width="18" height="8" rx="2" fill="#0B1B35" />
            <rect x="78" y="94" width="10" height="10" rx="2" fill="#0B1B35" />
            <rect x="94" y="94" width="10" height="10" rx="2" fill="#1353B4" />
            {/* GSAP Animated Scan Line */}
            <rect className="gs-scan-beam" x="6" y="12" width="104" height="3.5" rx="2" fill="#4ED7C7" />
          </g>

          <text x="122" y="228" textAnchor="middle" fill="#0B1B35" fontSize="10" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Konfirmasi Instan
          </text>
        </g>

        {/* Right: DASS-21 Pre-Session Privacy Card */}
        <g className="gs-card-item">
          <rect x="220" y="56" width="162" height="178" rx="18" fill="#1353B4" />
          <rect x="236" y="72" width="96" height="20" rx="10" fill="rgba(255,255,255,0.16)" />
          <text x="246" y="85.5" fill="#4ED7C7" fontSize="8.8" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Khusus Psikolog
          </text>
          <text x="236" y="114" fill="#FFFFFF" fontSize="12.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Persiapan DASS-21
          </text>
          <text x="236" y="131" fill="rgba(255,255,255,0.78)" fontSize="9.3" fontFamily="Plus Jakarta Sans, sans-serif">
            Tanpa skor di layar klien.
          </text>

          {/* 3 clean mini progress bars */}
          {[150, 174, 198].map((y, idx) => (
            <g key={y}>
              <circle cx="244" cy={y} r="7" fill="#4ED7C7" />
              <path
                d={`M ${241} ${y} L ${243.3} ${y + 2.3} L ${247.2} ${y - 2.2}`}
                stroke="#0B1B35"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect x="258" y={y - 4} width={idx === 1 ? 82 : 102} height="8" rx="4" fill="rgba(255,255,255,0.22)" />
            </g>
          ))}
        </g>
      </svg>
    );
  }

  // Step 4: Sesi 50 Menit & Rangkuman Pasca-Sesi
  return (
    <svg viewBox="0 0 420 290" fill="none" className="w-full h-auto" aria-hidden="true">
      <rect x="16" y="16" width="388" height="258" rx="22" fill="#F4F7FC" />
      <circle cx="348" cy="70" r="46" fill="#E3F8F5" />

      {/* Top Conversation Bubbles */}
      <g className="gs-card-item">
        <rect x="38" y="38" width="188" height="44" rx="16" fill="#FFFFFF" stroke="#DCE6F5" strokeWidth="1.5" />
        <circle cx="60" cy="60" r="10" fill="#1353B4" />
        <rect x="78" y="51" width="112" height="7" rx="3.5" fill="#0B1B35" opacity="0.75" />
        <rect x="78" y="64" width="76" height="6" rx="3" fill="#94A3B8" opacity="0.6" />
      </g>

      <g className="gs-card-item">
        <rect x="242" y="42" width="140" height="40" rx="16" fill="#1353B4" />
        <circle cx="262" cy="62" r="5" fill="#4ED7C7" />
        <text x="274" y="66" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
          Sesi 50 Menit
        </text>
      </g>

      {/* Main Post-Session Summary Card */}
      <g className="gs-card-item">
        <rect x="38" y="98" width="344" height="152" rx="20" fill="#FFFFFF" stroke="#DCE6F5" strokeWidth="1.5" />
        <rect x="56" y="114" width="136" height="22" rx="11" fill="#EFF5FF" />
        <text x="68" y="128.5" fill="#1353B4" fontSize="9.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
          Rangkuman Pasca-Sesi
        </text>

        {/* 5 Warm Review Stars */}
        <g transform="translate(274, 117)">
          {[0, 18, 36, 54, 72].map((dx) => (
            <path
              key={dx}
              className="gs-star-pop"
              transform={`translate(${dx}, 0)`}
              d="M7 1 L8.8 4.8 L13 5.4 L10 8.3 L10.7 12.5 L7 10.5 L3.3 12.5 L4 8.3 L1 5.4 L5.2 4.8 Z"
              fill="#F59E0B"
            />
          ))}
        </g>

        {/* Action plan items */}
        {[
          { y: 158, w: 236 },
          { y: 186, w: 204 },
          { y: 214, w: 178 },
        ].map((line) => (
          <g key={line.y} className="gs-summary-line">
            <circle cx="66" cy={line.y} r="9" fill="#E9FAF7" />
            <path
              d={`M ${62.5} ${line.y} L ${65} ${line.y + 2.5} L ${69.8} ${line.y - 2.6}`}
              stroke="#137A6E"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="86" y={line.y - 4.5} width={line.w} height="9" rx="4.5" fill="#E2E8F0" />
          </g>
        ))}
      </g>
    </svg>
  );
}

export default function HowItWorksSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const stageRef = useRef(null);
  const railFillRef = useRef(null);

  const activeStep = STEPS[activeIndex];
  const progressFraction = (activeIndex + 1) / STEPS.length;

  // GSAP vertical timeline rail progress
  useEffect(() => {
    if (!railFillRef.current) return;
    gsap.to(railFillRef.current, {
      scaleY: progressFraction,
      transformOrigin: 'top center',
      duration: 0.45,
      ease: 'power3.out',
    });
  }, [progressFraction]);

  // GSAP step illustration entrance + contextual micro-motion
  useEffect(() => {
    if (!stageRef.current) return undefined;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.gs-card-item',
        { y: 14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.48,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );

      // Step 1 gentle guide pill float
      if (activeIndex === 0) {
        gsap.to('.gs-float-slow', {
          y: -4,
          duration: 1.8,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }

      // Step 2 anonymous toggle switch slides ON
      if (activeIndex === 1) {
        gsap.fromTo(
          '.gs-toggle-knob',
          { attr: { cx: 330 } },
          { attr: { cx: 352 }, duration: 0.55, delay: 0.25, ease: 'back.out(1.7)' }
        );
      }

      // Step 3 QRIS smooth scanning laser beam
      if (activeIndex === 2) {
        gsap.fromTo(
          '.gs-scan-beam',
          { attr: { y: 14 } },
          {
            attr: { y: 100 },
            duration: 1.5,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          }
        );
      }

      // Step 4 review stars & summary lines stagger pop
      if (activeIndex === 3) {
        gsap.fromTo(
          '.gs-summary-line',
          { x: -8, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.4, stagger: 0.1, delay: 0.15, ease: 'power2.out' }
        );
        gsap.fromTo(
          '.gs-star-pop',
          { scale: 0.5, opacity: 0, transformOrigin: 'center center' },
          { scale: 1, opacity: 1, duration: 0.35, stagger: 0.06, delay: 0.2, ease: 'back.out(2)' }
        );
      }
    }, stageRef);

    return () => ctx.revert();
  }, [activeIndex]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? STEPS.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === STEPS.length - 1 ? 0 : prev + 1));
  };

  return (
    <section id="cara-mulai" className="py-20 lg:py-28 px-4 sm:px-6 lg:px-8 scroll-mt-20">
      <div className="max-w-[1280px] mx-auto space-y-12">
        {/* Section Heading */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-block text-xs font-semibold uppercase tracking-[0.16em] text-humind-cobalt">
              Alur Konseling
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.015em] leading-[1.14] text-humind-ink">
              Empat langkah sederhana sebelum mulai bercerita.
            </h2>
            <p className="text-sm sm:text-base text-humind-neutral-600 leading-relaxed max-w-[52ch]">
              Dari memilih layanan sampai menerima rangkuman sesi — semuanya dirancang jelas agar kamu bisa fokus pada dirimu sendiri.
            </p>
          </div>

          <Link
            to="/konseling"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-humind-cobalt hover:text-humind-ink transition-colors self-start lg:self-end shrink-0 group"
          >
            <span>Mulai langkah pertama</span>
            <ArrowUpRight
              weight="bold"
              className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Interactive 2-Column Stepper + Live GSAP Vector Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* LEFT 6 COLS: Interactive Vertical Timeline */}
          <div className="lg:col-span-6 relative pl-6 sm:pl-8">
            {/* Vertical Background Rail + GSAP Cobalt Fill */}
            <div
              aria-hidden="true"
              className="absolute left-2 sm:left-2.5 top-4 bottom-4 w-[2px] rounded-full bg-humind-neutral-200 overflow-hidden"
            >
              <div
                ref={railFillRef}
                className="w-full h-full bg-humind-cobalt rounded-full"
                style={{ transform: 'scaleY(0.25)', transformOrigin: 'top center' }}
              />
            </div>

            <div className="space-y-3" role="tablist" aria-label="Empat langkah mulai konseling">
              {STEPS.map((step, idx) => {
                const isActive = idx === activeIndex;
                const isPassed = idx < activeIndex;
                const Icon = step.icon;
                return (
                  <div key={step.id} className="relative">
                    {/* Node Dot on Vertical Rail */}
                    <span
                      aria-hidden="true"
                      className={`absolute -left-6 sm:-left-8 top-6 w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 flex items-center justify-center transition-colors duration-300 ${
                        isActive
                          ? 'bg-humind-cobalt border-humind-cobalt ring-4 ring-humind-primary-100'
                          : isPassed
                            ? 'bg-humind-cobalt border-humind-cobalt'
                            : 'bg-white border-humind-neutral-300'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isActive || isPassed ? 'bg-humind-lime' : 'bg-transparent'
                        }`}
                      />
                    </span>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveIndex(idx)}
                      className={`w-full text-left rounded-[22px] p-5 transition-all duration-250 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                        isActive
                          ? 'bg-humind-surface ring-1 ring-humind-cobalt/25 shadow-soft'
                          : 'bg-white hover:bg-humind-surface/60 ring-1 ring-humind-ink/[0.06]'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                            isActive
                              ? 'bg-humind-cobalt text-white'
                              : 'bg-humind-surface text-humind-cobalt'
                          }`}
                        >
                          <Icon weight="fill" className="w-[18px] h-[18px]" aria-hidden="true" />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[11px] font-bold uppercase tracking-[0.06em] tabular-nums-clean ${
                                isActive ? 'text-humind-cobalt' : 'text-humind-neutral-400'
                              }`}
                            >
                              Langkah {step.number}
                            </span>
                          </div>
                          <h3 className="font-sans text-base sm:text-[17px] font-semibold text-humind-ink leading-snug">
                            {step.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-humind-neutral-600 leading-relaxed">
                            {step.summary}
                          </p>

                          {isActive && (
                            <div className="pt-2.5 mt-2 border-t border-humind-neutral-200/80 space-y-2.5">
                              <p className="text-xs text-humind-neutral-600 leading-relaxed">
                                {step.detail}
                              </p>
                              <Link
                                to={step.ctaTo}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-humind-cobalt hover:underline"
                              >
                                <span>{step.ctaLabel}</span>
                                <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                              </Link>
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT 6 COLS: Live GSAP + Custom SVG Vector Stage */}
          <div className="lg:col-span-6">
            <div className="p-2 rounded-[32px] bg-humind-surface ring-1 ring-humind-ink/[0.06] shadow-soft">
              <div className="bg-white rounded-[24px] p-5 sm:p-6 space-y-5">
                {/* Stage Top Meta */}
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-humind-primary-50 text-humind-cobalt text-xs font-semibold">
                    <span>{activeStep.badge}</span>
                  </span>
                  <span className="text-xs font-semibold text-humind-neutral-400 tabular-nums-clean">
                    {activeStep.number} / 0{STEPS.length}
                  </span>
                </div>

                {/* Animated Vector Canvas */}
                <div ref={stageRef} className="min-h-[240px] sm:min-h-[290px] flex items-center justify-center">
                  <StepIllustration key={activeStep.id} stepIndex={activeIndex} />
                </div>

                {/* Stage Bottom Stepper Controls */}
                <div className="pt-4 border-t border-humind-neutral-100 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-1.5" aria-label="Indikator langkah">
                    {STEPS.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`Buka langkah ${s.number}: ${s.title}`}
                        className={`h-2 rounded-full transition-all duration-300 ${
                          idx === activeIndex
                            ? 'w-7 bg-humind-cobalt'
                            : 'w-2 bg-humind-neutral-200 hover:bg-humind-cobalt/40'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Langkah sebelumnya"
                      className="w-9 h-9 rounded-full border border-humind-neutral-200 bg-white hover:border-humind-cobalt hover:text-humind-cobalt text-humind-ink flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
                    >
                      <ArrowLeft weight="bold" className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Langkah berikutnya"
                      className="w-9 h-9 rounded-full bg-humind-cobalt hover:bg-humind-cobalt-dark text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
                    >
                      <ArrowRight weight="bold" className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
