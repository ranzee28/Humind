import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Question } from '@phosphor-icons/react';
import {
  PSYCHOLOGY_APPROACHES,
  COUNSELOR_APPROACHES,
} from '../../data/specialties';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

export default function ApproachInfoModal({
  isOpen,
  onClose,
  providerType = 'psychologist',
}) {
  const isCounselor = providerType === 'counselor';
  const approaches = isCounselor ? COUNSELOR_APPROACHES : PSYCHOLOGY_APPROACHES;
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-humind-ink/60 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="approach-info-title"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ duration: 0.24, ease: EASE_HUMIND }}
          className="bg-white rounded-[28px] max-w-2xl w-full p-6 sm:p-7 shadow-hero ring-1 ring-humind-ink/10 relative max-h-[86vh] flex flex-col gap-5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 hover:text-humind-ink hover:bg-humind-neutral-100 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
            aria-label="Tutup penjelasan pendekatan"
          >
            <X weight="bold" className="w-4 h-4" />
          </button>

          <div className="space-y-1.5 pr-10">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt">
              <Question weight="fill" className="w-4 h-4" aria-hidden="true" />
              <span>Panduan Singkat</span>
            </div>
            <h2
              id="approach-info-title"
              className="font-display text-xl sm:text-2xl font-bold text-humind-ink leading-snug"
            >
              {isCounselor
                ? 'Mengenal 4 Pendekatan Konselor Sebaya'
                : 'Mengenal 8 Pendekatan Psikolog'}
            </h2>
            <p className="text-xs sm:text-sm text-humind-neutral-600 leading-relaxed">
              {isCounselor
                ? 'Pendekatan konselor sebaya bersifat ringan dan praktis untuk membantumu menyusun langkah awal. Tidak ada yang paling benar — tinggal sesuaikan dengan kenyamananmu.'
                : 'Pendekatan adalah cara atau gaya praktisi mendampingimu saat ngobrol. Tidak ada yang paling benar — semuanya baik, tinggal disesuaikan dengan kenyamananmu.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto pr-1">
            {approaches.map((item) => (
              <div
                key={item.slug}
                className="rounded-2xl border border-humind-neutral-100 bg-humind-surface/50 p-4 space-y-2"
              >
                <div>
                  <h3 className="font-sans text-sm font-bold text-humind-ink leading-snug">
                    {item.short_label}
                  </h3>
                  <p className="text-[11px] font-medium text-humind-cobalt">
                    {item.full_name}
                  </p>
                </div>
                <p className="text-xs text-humind-neutral-700 leading-relaxed">
                  {item.summary}
                </p>
                <p className="text-[11px] text-humind-neutral-500 leading-relaxed pt-1.5 border-t border-humind-neutral-200/60">
                  <strong className="text-humind-ink">Cocok untuk:</strong> {item.best_for}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
