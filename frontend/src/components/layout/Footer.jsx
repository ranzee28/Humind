import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  PhoneCall,
  UserPlus,
  Question,
  FileText,
  ShieldWarning,
  X,
  Lock,
  ArrowUpRight,
} from '@phosphor-icons/react';
import HumindLogo from '../common/HumindLogo';
import Button, { ActionPill } from '../common/Button';

import { EMERGENCY_HOTLINES } from './EmergencyBanner';

function FooterModal({ title, subtitle, icon: Icon, onClose, buttonLabel, children }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-humind-ink/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[28px] max-w-lg w-full p-6 sm:p-7 shadow-hero ring-1 ring-humind-ink/10 space-y-5 relative max-h-[85vh] overflow-y-auto text-humind-ink"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 hover:text-humind-ink hover:bg-humind-neutral-100 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
          aria-label="Tutup jendela"
        >
          <X weight="bold" className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3.5 pr-10">
          <div className="w-11 h-11 rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center shrink-0">
            <Icon weight="fill" className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-sans text-xl font-semibold tracking-[-0.01em] text-humind-ink leading-snug">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-humind-neutral-500 mt-1 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-3 text-sm text-humind-neutral-600 leading-relaxed">
          {children}
        </div>

        <div className="pt-1">
          <Button variant="ink" size="md" className="w-full" onClick={onClose}>
            {buttonLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function Footer() {
  const location = useLocation();
  const [modalType, setModalType] = useState(null);
  const hideTopCta = location.pathname.startsWith('/psychologists');

  const handleScrollToTop = (e) => {
    if (location.pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleScrollToId = (e, id) => {
    if (location.pathname === '/') {
      e.preventDefault();
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer className="bg-white pt-8 pb-4 px-3 sm:px-5 lg:px-6 mt-auto">
      <div className="max-w-[1400px] mx-auto rounded-[28px] sm:rounded-[36px] bg-humind-cobalt text-white overflow-hidden shadow-hero">
        {/* Top CTA Band (hidden on counseling & guide pages to avoid repeating the same call-to-action) */}
        {!hideTopCta && (
          <div className="px-5 sm:px-10 lg:px-14 pt-10 pb-8 sm:pt-12 sm:pb-10 lg:pt-16 lg:pb-12 border-b border-white/10 flex flex-col lg:flex-row lg:items-end justify-between gap-7">
            <div className="space-y-4 max-w-xl">
              <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.015em] leading-[1.14] text-white">
                Beri ruang tenang untuk{' '}
                <span className="text-humind-lime">pikiranmu</span> hari ini.
              </h2>
              <p className="text-sm sm:text-base text-white/70 leading-relaxed max-w-[48ch]">
                Pilih Konselor atau Psikolog yang sesuai kebutuhanmu. Privasi terjaga dan tersedia opsi nama samaran.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to="/psychologists" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-full">
                <ActionPill tone="white" size="lg">
                  Mulai Konseling
                </ActionPill>
              </Link>
              <Link
                to="/wellness/grounding"
                className="px-5 py-3 rounded-full text-sm font-semibold text-white/90 hover:text-white border border-white/20 hover:border-white/40 transition-colors whitespace-nowrap"
              >
                Latihan Napas 60 Detik
              </Link>
            </div>
          </div>
        )}

        {/* Main Structured 3-Column Grid */}
        <div className="px-5 sm:px-10 lg:px-14 py-10 sm:py-12 lg:py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 sm:gap-10">
          {/* Column 1: Brand & SIPP Verification */}
          <div className="lg:col-span-4 space-y-5">
            <Link
              to="/"
              onClick={handleScrollToTop}
              className="group inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-xl"
              aria-label="Humind Beranda"
            >
              <HumindLogo variant="dark" />
            </Link>

            <p className="text-sm text-white/65 leading-relaxed max-w-[36ch]">
              Ruang telekonseling untuk mahasiswa dan dewasa muda bersama Konselor dan Psikolog. Aman, rahasia, dan bisa dimulai secara anonim.
            </p>
          </div>

          {/* Column 2: Navigation */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-6">
            <div className="space-y-3.5">
              <h3 className="text-xs font-semibold text-white/65">Layanan & Mandiri</h3>
              <ul className="space-y-2.5 text-sm text-white/75">
                <li>
                  <Link to="/psychologists" className="hover:text-white transition-colors">
                    Konselor &amp; Psikolog
                  </Link>
                </li>
                <li>
                  <Link to="/psychologists/guide" className="hover:text-white transition-colors">
                    Panduan Pilih Layanan
                  </Link>
                </li>
                <li>
                  <Link to="/wellness/grounding" className="hover:text-white transition-colors">
                    Latihan Napas 60s
                  </Link>
                </li>
                <li>
                  <Link to="/wellness" className="hover:text-white transition-colors">
                    Daily Mood Tracker
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setModalType('join')}
                    className="hover:text-white transition-colors text-left"
                  >
                    Gabung Mitra
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3.5">
              <h3 className="text-xs font-semibold text-white/65">Tentang & Bantuan</h3>
              <ul className="space-y-2.5 text-sm text-white/75">
                <li>
                  <Link to="/about" className="hover:text-white transition-colors">
                    Tentang Humind
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#ruang-aman"
                    onClick={(e) => handleScrollToId(e, 'ruang-aman')}
                    className="hover:text-white transition-colors"
                  >
                    Standar Ruang Aman
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setModalType('faq')}
                    className="hover:text-white transition-colors text-left"
                  >
                    Pusat Bantuan & FAQ
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setModalType('privacy')}
                    className="hover:text-white transition-colors text-left"
                  >
                    Kebijakan Privasi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setModalType('terms')}
                    className="hover:text-white transition-colors text-left"
                  >
                    Syarat & Ketentuan
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Column 3: 24/7 Emergency Hotlines */}
          <div className="lg:col-span-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-white/65">Bantuan Darurat 24 Jam</h3>
              <span className="text-[11px] font-semibold text-rose-200">Siaga 24 jam</span>
            </div>

            <div className="divide-y divide-white/15 rounded-2xl bg-white/[0.08] border border-white/15 px-4">
              {EMERGENCY_HOTLINES.map((item) => (
                <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">{item.name}</p>
                    <p className="text-[11px] text-white/60 leading-snug mt-0.5">{item.desc}</p>
                  </div>
                  <a
                    href={`tel:${item.tel}`}
                    className="self-start sm:self-auto shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-rose-600 text-white text-xs font-semibold transition-colors whitespace-nowrap tabular-nums-clean"
                  >
                    <PhoneCall weight="bold" className="w-3 h-3" aria-hidden="true" />
                    <span>{item.displayNumber}</span>
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Non-IGD Medical Disclaimer Bar */}
        <div className="mx-5 sm:mx-10 lg:mx-14 mb-8 p-4 rounded-2xl bg-white/[0.08] border border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldWarning weight="fill" className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-white/70 leading-relaxed max-w-3xl">
              <strong className="text-white">Penafian medis:</strong> Humind berfokus pada konseling non-kegawatdaruratan dan bukan pengganti Instalasi Gawat Darurat (IGD). Jika berada dalam kondisi krisis keselamatan jiwa, segera hubungi SEJIWA 119 ext 8 atau 112.
            </p>
          </div>
          <a
            href="tel:119,8"
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <PhoneCall weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hubungi 119 ext 8</span>
          </a>
        </div>

        {/* Bottom Legal Meta Bar */}
        <div className="px-5 sm:px-10 lg:px-14 py-5 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/70">
          <p>© {new Date().getFullYear()} Humind. Dirancang dengan empati untuk mahasiswa Indonesia.</p>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-5">
            <a
              href="https://www.vrasmedia.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors inline-flex items-center gap-1"
            >
              <span>Partner with <strong className="font-semibold text-white">VRASMEDIA IT</strong></span>
              <ArrowUpRight weight="bold" className="w-3 h-3" aria-hidden="true" />
            </a>
            <a
              href="https://himpsi.or.id"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors inline-flex items-center gap-1"
            >
              <span>Kode Etik <strong className="font-semibold text-white">Psikologi</strong></span>
              <ArrowUpRight weight="bold" className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      {/* Preserved Interactive Footer Modals */}
      {modalType === 'join' && (
        <FooterModal
          title="Gabung Sebagai Mitra"
          subtitle="Rekrutmen mitra Psikolog dan Konselor (Segera hadir)"
          icon={UserPlus}
          onClose={() => setModalType(null)}
          buttonLabel="Saya Mengerti"
        >
          <p>
            Humind membuka kolaborasi bagi Psikolog dan Konselor yang memenuhi kualifikasi profesi serta izin praktik aktif sesuai bidangnya untuk menghadirkan layanan konseling yang aman dan terjangkau bagi mahasiswa.
          </p>
          <div className="bg-humind-surface rounded-2xl p-4 space-y-2 text-xs text-humind-ink">
            <p>1. Kualifikasi pendidikan sesuai jalur profesi (Psikolog atau Konselor).</p>
            <p>2. Dokumen registrasi dan izin praktik aktif yang terverifikasi sesuai ketentuan berlaku.</p>
            <p>3. Jadwal praktik fleksibel melalui Chat, Voice Call, atau Video Call.</p>
          </div>
        </FooterModal>
      )}

      {modalType === 'faq' && (
        <FooterModal
          title="FAQ & Pusat Bantuan"
          subtitle="Pertanyaan yang sering diajukan seputar sesi konseling Humind"
          icon={Question}
          onClose={() => setModalType(null)}
          buttonLabel="Tutup FAQ"
        >
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-humind-surface space-y-1">
              <h4 className="font-semibold text-humind-ink text-xs">Apakah identitas saya aman saat konseling?</h4>
              <p className="text-xs text-humind-neutral-600">
                Aman. Kamu dapat mengaktifkan Mode Curhat Anonim dengan nama samaran agar Konselor maupun Psikolog hanya melihat alias yang kamu pilih.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-humind-surface space-y-1">
              <h4 className="font-semibold text-humind-ink text-xs">Berapa durasi setiap sesi konseling?</h4>
              <p className="text-xs text-humind-neutral-600">
                Durasi standar 50 menit per sesi (maksimal 60 menit) melalui Chat, Voice Call, atau Video Call. Paket 2 sesi juga dapat dijalankan langsung tanpa jeda.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-humind-surface space-y-1">
              <h4 className="font-semibold text-humind-ink text-xs">Apa bedanya layanan Konselor dan Psikolog?</h4>
              <p className="text-xs text-humind-neutral-600">
                Konselor melayani bimbingan ringan, perencanaan aksi, dan screening awal. Psikolog melayani asesmen dan pendampingan lebih mendalam sesuai bidang kompetensinya.
              </p>
            </div>
          </div>
        </FooterModal>
      )}

      {modalType === 'privacy' && (
        <FooterModal
          title="Kebijakan Privasi & Kerahasiaan"
          subtitle="Komitmen perlindungan data pribadi dan privasi konselingmu"
          icon={Lock}
          onClose={() => setModalType(null)}
          buttonLabel="Saya Memahami"
        >
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-humind-surface space-y-1">
              <h4 className="font-semibold text-humind-ink">1. Perlindungan Data (UU PDP No. 27/2022)</h4>
              <p>Data pribadi dan riwayat sesi terlindungi enkripsi dan tidak pernah dibagikan ke pihak ketiga tanpa persetujuanmu.</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-humind-surface space-y-1">
              <h4 className="font-semibold text-humind-ink">2. Mode Curhat Anonim</h4>
              <p>Saat mode anonim aktif, nama asli dan identitas kampusmu disamarkan agar kamu lebih nyaman bercerita.</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-humind-surface space-y-1">
              <h4 className="font-semibold text-humind-ink">3. Kerahasiaan Catatan &amp; Inventori</h4>
              <p>Catatan sesi dan hasil inventori awal (seperti DASS-21) hanya dapat diakses oleh praktisi terkait dan tunduk pada kode etik profesi yang berlaku, kecuali pada kondisi darurat keselamatan jiwa sesuai hukum.</p>
            </div>
          </div>
        </FooterModal>
      )}

      {modalType === 'terms' && (
        <FooterModal
          title="Syarat & Ketentuan Penggunaan"
          subtitle="Ketentuan umum layanan telekonseling Humind"
          icon={FileText}
          onClose={() => setModalType(null)}
          buttonLabel="Setuju dan Tutup"
        >
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-humind-surface space-y-1">
              <h4 className="font-semibold text-humind-ink">1. Bukan Layanan Gawat Darurat (Non-IGD)</h4>
              <p>Humind bukan fasilitas rawat inap psikiatri atau IGD. Untuk kondisi darurat medis akut, hubungi 112 atau SEJIWA 119 ext 8.</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-humind-surface space-y-1">
              <h4 className="font-semibold text-humind-ink">2. Durasi &amp; Cakupan Sesi</h4>
              <p>Setiap sesi berlangsung 50 menit normal (maksimal 60 menit). Layanan Konselor berfokus pada bimbingan dan screening awal, sedangkan Psikolog sesuai bidang kompetensinya tanpa peresepan obat.</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-humind-surface space-y-1">
              <h4 className="font-semibold text-humind-ink">3. Etika Interaksi Saling Menghormati</h4>
              <p>Pengguna dan praktisi menjaga ruang interaksi yang aman, empatik, dan bebas dari pelecehan atau intimidasi.</p>
            </div>
          </div>
        </FooterModal>
      )}
    </footer>
  );
}
