import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  PhoneCall,
  ShieldWarning,
  Heartbeat,
  X,
  Copy,
  Check,
  Wind,
  ArrowUpRight,
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';

export const EMERGENCY_HOTLINES = [
  {
    id: 'sejiwa',
    name: 'Layanan SEJIWA',
    institution: 'Kemenkes RI · Bebas Pulsa 24 Jam',
    desc: 'Konseling krisis psikologis resmi dan pertolongan pertama kesehatan mental.',
    tel: '119,8',
    copyValue: '119',
    displayNumber: '119 (Tekan 8)',
    primary: true,
  },
  {
    id: 'lisa',
    name: 'LISA Helpline',
    institution: 'Pencegahan Bunuh Diri · ID & EN',
    desc: 'Pendampingan krisis emosional 24/7 bilingual.',
    tel: '08113815472',
    copyValue: '08113815472',
    displayNumber: '0811-3815-472',
  },
  {
    id: 'pulih',
    name: 'Yayasan Pulih',
    institution: 'Pemulihan Trauma',
    desc: 'Trauma healing dan kekerasan berbasis gender.',
    tel: '08118436633',
    copyValue: '08118436633',
    displayNumber: '0811-8436-633',
  },
  {
    id: '112',
    name: 'Kedaruratan Nasional',
    institution: 'Ambulans, SAR & Kepolisian',
    desc: 'Pertolongan medis darurat terpadu.',
    tel: '112',
    copyValue: '112',
    displayNumber: '112',
  },
];

function CopyButton({ value, label, tone = 'light' }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const input = document.createElement('input');
      input.value = value;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const styles =
    tone === 'rose'
      ? 'bg-white text-humind-ink hover:bg-rose-50 hover:text-rose-700 border-rose-200/80'
      : 'bg-white text-humind-neutral-600 hover:text-humind-ink hover:border-humind-neutral-300 border-humind-neutral-200';

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full border text-xs font-semibold transition-colors duration-200 whitespace-nowrap active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${styles}`}
      aria-label={`Salin nomor ${label}`}
      title={`Salin nomor ${label}`}
    >
      {copied ? (
        <>
          <Check weight="bold" className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
          <span className="text-emerald-700">Tersalin</span>
        </>
      ) : (
        <>
          <Copy weight="bold" className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Salin</span>
        </>
      )}
    </button>
  );
}

export function EmergencyModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (typeof document === 'undefined') return null;

  const primaryHotline = EMERGENCY_HOTLINES[0];
  const secondaryHotlines = EMERGENCY_HOTLINES.slice(1);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-humind-ink/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="emergency-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white rounded-[28px] max-w-xl w-full p-6 sm:p-7 shadow-hero ring-1 ring-humind-ink/10 space-y-5 relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 hover:text-humind-ink hover:bg-humind-neutral-100 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              aria-label="Tutup direktori darurat"
            >
              <X weight="bold" className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="flex items-start gap-3.5 pr-10">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Heartbeat weight="duotone" className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="emergency-modal-title"
                  className="font-sans text-lg sm:text-xl font-semibold tracking-[-0.01em] text-humind-ink leading-snug"
                >
                  Bantuan Krisis & Darurat 24 Jam
                </h2>
                <p className="text-xs sm:text-sm text-humind-neutral-500 mt-1">
                  Bebas pulsa 24 jam untuk nomor nasional, tanpa perlu login.
                </p>
              </div>
            </div>

            {/* Primary Priority Card: SEJIWA 119 */}
            <div className="rounded-2xl bg-[#FFF6F6] border border-rose-200/75 p-5 space-y-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-sans text-base sm:text-lg font-semibold tracking-[-0.01em] text-humind-ink leading-tight">
                    {primaryHotline.name}
                  </h3>
                  <span className="text-[11px] font-semibold text-rose-700">
                    Prioritas Utama
                  </span>
                </div>
                <p className="text-xs font-medium text-humind-neutral-500">
                  {primaryHotline.institution}
                </p>
                <p className="text-xs sm:text-sm text-humind-neutral-700 leading-relaxed pt-1">
                  {primaryHotline.desc}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <a
                  href={`tel:${primaryHotline.tel}`}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm shadow-sm transition-colors duration-200 active:scale-[0.98] tabular-nums-clean focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-rose-600"
                >
                  <PhoneCall weight="bold" className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Panggil {primaryHotline.displayNumber}</span>
                </a>
                <CopyButton
                  value={primaryHotline.copyValue}
                  label={primaryHotline.name}
                  tone="rose"
                />
              </div>
            </div>

            {/* Secondary Hotlines: Calm Divided Row List */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-humind-neutral-400 px-1">
                Kontak darurat lainnya
              </h3>
              <div className="rounded-2xl bg-humind-surface/80 border border-humind-neutral-200/70 divide-y divide-humind-neutral-200/70 px-4">
                {secondaryHotlines.map((hotline) => (
                  <div
                    key={hotline.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <h4 className="font-sans font-semibold text-sm text-humind-ink">
                          {hotline.name}
                        </h4>
                        <span className="text-[11px] text-humind-neutral-500">
                          {hotline.institution}
                        </span>
                      </div>
                      <p className="text-xs text-humind-neutral-600 mt-0.5 tabular-nums-clean font-medium">
                        {hotline.displayNumber}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <CopyButton value={hotline.copyValue} label={hotline.name} />
                      <a
                        href={`tel:${hotline.tel}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-humind-ink hover:bg-humind-ink hover:text-white border border-humind-neutral-200 hover:border-humind-ink text-xs font-semibold transition-colors duration-200 active:scale-[0.97] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
                      >
                        <PhoneCall weight="bold" className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Panggil</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Calming Exit & Non-IGD Notice */}
            <div className="pt-1 space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-humind-neutral-600 leading-relaxed px-1">
                <ShieldWarning weight="duotone" className="w-4 h-4 text-humind-neutral-400 shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  Humind adalah layanan konseling terjadwal dan bukan IGD medis. Bila ada ancaman keselamatan jiwa langsung, segera hubungi <strong className="text-humind-ink">112</strong> atau kunjungi IGD terdekat.
                </p>
              </div>

              <div className="pt-3 border-t border-humind-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                <span className="text-xs text-humind-neutral-500">
                  Merasa sesak atau cemas berat sekarang?
                </span>
                <Link
                  to="/wellness/grounding"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt hover:text-humind-ink transition-colors whitespace-nowrap group"
                >
                  <Wind weight="duotone" className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Latihan Napas 60s</span>
                  <ArrowUpRight
                    weight="bold"
                    className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
