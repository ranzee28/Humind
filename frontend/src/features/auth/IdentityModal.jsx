import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  EyeSlash,
  UserCircle,
  Shuffle,
  CheckCircle,
  ShieldCheck,
} from '@phosphor-icons/react';
import Button from '../../components/common/Button';
import { useAuth, CALM_ALIAS_SUGGESTIONS, validateAlias } from '../../context/AuthContext';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

export default function IdentityModal({ isOpen, onClose }) {
  const { user, updateIdentity } = useAuth();
  const [isAnonymous, setIsAnonymous] = useState(user?.isAnonymous ?? true);
  const [alias, setAlias] = useState(user?.alias || 'Kawan Biru');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !user) return;
    setIsAnonymous(user.isAnonymous);
    setAlias(user.alias || 'Kawan Biru');
    setError('');
    setSaved(false);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, user, onClose]);

  if (typeof document === 'undefined' || !user) return null;

  const pickRandomAlias = () => {
    const others = CALM_ALIAS_SUGGESTIONS.filter((a) => a !== alias);
    const chosen = others[Math.floor(Math.random() * others.length)] || 'Kawan Biru';
    setAlias(chosen);
    setError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    if (isAnonymous) {
      const validationError = validateAlias(alias);
      if (validationError) {
        setError(validationError);
        return;
      }
    }

    setIsSaving(true);
    try {
      const res = await updateIdentity({ isAnonymous, alias });
      if (!res.ok) {
        setError(res.error);
        return;
      }

      setSaved(true);
      setTimeout(() => {
        onClose();
      }, 850);
    } finally {
      setIsSaving(false);
    }
  };

  const previewName = isAnonymous ? alias.trim() || 'Kawan Biru' : user.fullName;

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
          aria-labelledby="identity-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.25, ease: EASE_HUMIND }}
            className="bg-white rounded-[28px] max-w-md w-full p-6 sm:p-7 shadow-hero ring-1 ring-humind-ink/10 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 hover:text-humind-ink hover:bg-humind-neutral-100 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
              aria-label="Tutup pengaturan identitas"
            >
              <X weight="bold" className="w-4 h-4" />
            </button>

            <form onSubmit={handleSave} className="space-y-5">
              <div className="pr-10 space-y-1">
                <h2
                  id="identity-modal-title"
                  className="font-sans text-lg font-semibold text-humind-ink"
                >
                  Pengaturan Identitas Sesi
                </h2>
                <p className="text-xs text-humind-neutral-500 leading-relaxed">
                  Atur bagaimana namamu tampil di ruang konseling psikolog sebelum memesan sesi baru.
                </p>
              </div>

              {/* Choice Cards: Anonymous vs Real Name */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsAnonymous(true);
                    setError('');
                  }}
                  className={`p-3.5 rounded-2xl border text-left transition-all space-y-1.5 ${
                    isAnonymous
                      ? 'bg-humind-cobalt text-white border-humind-cobalt shadow-soft'
                      : 'bg-humind-surface text-humind-ink border-humind-neutral-200 hover:border-humind-cobalt/40'
                  }`}
                >
                  <EyeSlash
                    weight="fill"
                    className={`w-5 h-5 ${isAnonymous ? 'text-humind-lime' : 'text-humind-cobalt'}`}
                    aria-hidden="true"
                  />
                  <p className="text-xs font-semibold">Mode Anonim</p>
                  <p className={`text-[11px] leading-snug ${isAnonymous ? 'text-white/80' : 'text-humind-neutral-500'}`}>
                    Pakai nama samaran
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsAnonymous(false);
                    setError('');
                  }}
                  className={`p-3.5 rounded-2xl border text-left transition-all space-y-1.5 ${
                    !isAnonymous
                      ? 'bg-humind-cobalt text-white border-humind-cobalt shadow-soft'
                      : 'bg-humind-surface text-humind-ink border-humind-neutral-200 hover:border-humind-cobalt/40'
                  }`}
                >
                  <UserCircle
                    weight="fill"
                    className={`w-5 h-5 ${!isAnonymous ? 'text-humind-lime' : 'text-humind-cobalt'}`}
                    aria-hidden="true"
                  />
                  <p className="text-xs font-semibold">Nama Asli</p>
                  <p className={`text-[11px] leading-snug truncate ${!isAnonymous ? 'text-white/80' : 'text-humind-neutral-500'}`}>
                    {user.fullName}
                  </p>
                </button>
              </div>

              {/* Alias Input */}
              {isAnonymous && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="settings-alias" className="text-xs font-semibold text-humind-ink">
                      Nama samaran (Alias)
                    </label>
                    <button
                      type="button"
                      onClick={pickRandomAlias}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-humind-cobalt hover:text-humind-ink transition-colors"
                    >
                      <Shuffle weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Acak nama</span>
                    </button>
                  </div>
                  <input
                    id="settings-alias"
                    type="text"
                    value={alias}
                    onChange={(e) => {
                      setAlias(e.target.value);
                      if (error) setError('');
                    }}
                    maxLength={28}
                    placeholder="Contoh: Kawan Biru"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-humind-neutral-200 bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent"
                  />
                  {error && (
                    <p className="text-xs font-medium text-rose-600" role="alert">
                      {error}
                    </p>
                  )}
                </div>
              )}

              {/* Live Psychologist View Preview */}
              <div className="rounded-2xl bg-humind-surface p-3.5 flex items-center gap-2.5 text-xs text-humind-neutral-600">
                <ShieldCheck weight="fill" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
                <span>
                  Tampil di ruang psikolog sebagai:{' '}
                  <strong className="text-humind-ink">{previewName}</strong>
                </span>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <Button type="submit" variant="ink" size="md" className="flex-1" disabled={isSaving}>
                  {saved ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle weight="bold" className="w-4 h-4 text-humind-lime" />
                      <span>Tersimpan</span>
                    </span>
                  ) : isSaving ? (
                    'Menyimpan...'
                  ) : (
                    'Simpan Perubahan'
                  )}
                </Button>
                <Button type="button" variant="outline" size="md" onClick={onClose}>
                  Batal
                </Button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
