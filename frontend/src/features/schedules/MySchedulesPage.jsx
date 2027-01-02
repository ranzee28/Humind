import React, { useState, useMemo, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarBlank,
  ChatCircleText,
  CheckCircle,
  ClipboardText,
  Clock,
  Copy,
  DownloadSimple,
  EyeSlash,
  Lightbulb,
  ListChecks,
  LockSimple,
  NotePencil,
  PencilSimple,
  PhoneCall,
  Printer,
  ShieldCheck,
  Star,
  VideoCamera,
  Wind,
  X,
} from '@phosphor-icons/react';
import Button, { ActionPill } from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { getPractitionerProfilePath } from '../../data/specialties';
import {
  formatSessionDate,
  formatSessionTimestamp,
} from '../../utils/clientSessions';
import {
  loadAllClientReviews,
  getClientReviewForSession,
  getClientInitial,
  saveClientReview,
} from '../../utils/clientReviews';
import {
  bookingApi,
  engagementApi,
  mapBackendClientSession,
} from '../../lib/humindApi';
import {
  copySummaryToClipboard,
  downloadSummaryTxt,
  printSummaryPdf,
} from '../../utils/exportSummary';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const RATING_LABELS = {
  1: 'Perlu banyak perbaikan',
  2: 'Kurang sesuai harapan',
  3: 'Cukup membantu',
  4: 'Sangat membantu',
  5: 'Luar biasa & menenangkan',
};

const METHOD_META = {
  chat: { label: 'Chat', icon: ChatCircleText },
  call: { label: 'Voice Call', icon: PhoneCall },
  video: { label: 'Video Call', icon: VideoCamera },
};

function StarRow({ value, size = 'sm' }) {
  const cls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5';
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Rating ${value} dari 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          weight="fill"
          className={`${cls} ${star <= value ? 'text-amber-400' : 'text-humind-neutral-200'}`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function ReviewSessionModal({ session, existingReview, user, onSave, onClose }) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!session) return;
    setRating(existingReview?.rating || 5);
    setHoverRating(0);
    setComment(existingReview?.comment || '');
    setErrorMsg('');

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [session, existingReview, onClose]);

  const isEditing = Boolean(existingReview);
  const displayInitial = getClientInitial(
    session?.client_display_name || user?.alias || user?.fullName
  );
  const activeRating = hoverRating || rating;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = comment.trim();
    if (rating < 1 || rating > 5) {
      setErrorMsg('Pilih rating 1 sampai 5 bintang terlebih dahulu.');
      return;
    }
    if (trimmed.length < 5) {
      setErrorMsg('Tuliskan ulasan singkat minimal 5 karakter.');
      return;
    }
    setErrorMsg('');
    onSave({ session, rating, comment: trimmed });
  };

  return (
    <AnimatePresence>
      {session && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-humind-ink/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-session-title"
          onClick={onClose}
        >
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.24, ease: EASE_HUMIND }}
            className="bg-white rounded-[28px] max-w-lg w-full p-6 sm:p-7 shadow-hero ring-1 ring-humind-ink/10 relative max-h-[88vh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 hover:text-humind-ink hover:bg-humind-neutral-100 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
              aria-label="Tutup form ulasan"
            >
              <X weight="bold" className="w-4 h-4" />
            </button>

            <div className="space-y-1.5 pr-10">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt">
                <Star weight="fill" className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>{isEditing ? 'Perbarui Ulasan' : 'Ulasan Sesi'}</span>
              </div>
              <h2
                id="review-session-title"
                className="font-display text-xl sm:text-2xl font-bold text-humind-ink leading-snug"
              >
                {isEditing ? 'Edit Ulasan untuk' : 'Beri Ulasan untuk'}{' '}
                {session.practitioner?.full_name_with_title}
              </h2>
              <p className="text-xs text-humind-neutral-500">
                {formatSessionDate(session.scheduled_date)} ·{' '}
                {(METHOD_META[session.counseling_method] || METHOD_META.chat).label}
              </p>
            </div>

            {/* Interactive Star Rating */}
            <div className="rounded-2xl bg-humind-surface/70 border border-humind-neutral-100 p-4 space-y-2.5 text-center">
              <p className="text-xs font-semibold text-humind-ink">
                Seberapa nyaman dan membantu sesi ini?
              </p>
              <div
                className="flex items-center justify-center gap-2"
                role="radiogroup"
                aria-label="Pilih rating bintang"
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const isFilled = star <= activeRating;
                  return (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={rating === star}
                      aria-label={`${star} bintang`}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      className="p-1 rounded-xl transition-transform hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
                    >
                      <Star
                        weight="fill"
                        className={`w-8 h-8 transition-colors ${
                          isFilled ? 'text-amber-400' : 'text-humind-neutral-200'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
              <p className="text-xs font-semibold text-humind-cobalt">
                {RATING_LABELS[activeRating]}
              </p>
            </div>

            {/* Comment Textarea */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="review-comment"
                  className="text-xs font-semibold text-humind-ink"
                >
                  Ceritakan pengalamanmu
                </label>
                <span className="text-[11px] text-humind-neutral-400 tabular-nums-clean">
                  {comment.length}/500
                </span>
              </div>
              <textarea
                id="review-comment"
                rows={4}
                maxLength={500}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Misal: Penjelasannya tenang dan mudah dipahami. Setelah membaca rangkuman sesi, langkah yang disarankan jadi makin jelas..."
                className="w-full rounded-2xl border border-humind-neutral-200 bg-white px-4 py-3 text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent resize-none leading-relaxed"
              />
              {errorMsg && (
                <p className="text-xs font-medium text-rose-600">{errorMsg}</p>
              )}
            </div>

            <div className="flex items-start gap-2 text-[11px] text-humind-neutral-500 leading-relaxed">
              <LockSimple weight="fill" className="w-3.5 h-3.5 text-humind-cobalt shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Untuk menjaga privasimu, ulasan akan tampil hanya dengan inisial{' '}
                <strong className="text-humind-ink">{displayInitial}</strong> dan dapat kamu ubah kapan saja.
              </span>
            </div>

            <div className="pt-2 border-t border-humind-neutral-100 flex items-center justify-between gap-2.5">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Batal
              </Button>
              <Button type="submit" variant="primary" size="md">
                {isEditing ? 'Simpan Perubahan' : 'Kirim Ulasan'}
              </Button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SessionSummaryModal({ session, review, onOpenReview, onClose }) {
  useEffect(() => {
    if (!session) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [session, onClose]);

  const summary = session?.session_summary;
  const methodMeta = METHOD_META[session?.counseling_method] || METHOD_META.chat;
  const MethodIcon = methodMeta.icon;
  const profilePath = getPractitionerProfilePath(session?.practitioner);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const handleCopySummary = async () => {
    const ok = await copySummaryToClipboard({ session, summary });
    if (ok) {
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    }
  };

  return (
    <AnimatePresence>
      {session && summary && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-humind-ink/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="session-summary-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.24, ease: EASE_HUMIND }}
            className="bg-white rounded-[28px] max-w-xl w-full p-6 sm:p-7 shadow-hero ring-1 ring-humind-ink/10 relative max-h-[88vh] flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 hover:text-humind-ink hover:bg-humind-neutral-100 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
              aria-label="Tutup rangkuman sesi"
            >
              <X weight="bold" className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="space-y-3 pr-10">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt">
                <NotePencil weight="fill" className="w-4 h-4" aria-hidden="true" />
                <span>Pesan Pasca-Sesi</span>
              </div>
              <h2
                id="session-summary-title"
                className="font-display text-xl sm:text-2xl font-bold text-humind-ink leading-snug"
              >
                Rangkuman dari {session.practitioner?.full_name_with_title}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-humind-neutral-500">
                <span className="inline-flex items-center gap-1">
                  <CalendarBlank weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                  <span>{formatSessionDate(session.scheduled_date)}</span>
                </span>
                <span className="text-humind-neutral-300">·</span>
                <span className="inline-flex items-center gap-1">
                  <MethodIcon weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                  <span>{methodMeta.label}</span>
                </span>
                <span className="text-humind-neutral-300">·</span>
                <span className="tabular-nums-clean">{session.duration_minutes} menit</span>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="space-y-3.5 overflow-y-auto pr-1">
              <div className="rounded-2xl bg-humind-primary-50/70 border border-humind-primary-100 p-4 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt">
                  <Lightbulb weight="fill" className="w-4 h-4" aria-hidden="true" />
                  <span>Poin Utama Sesi</span>
                </div>
                <p className="text-sm text-humind-neutral-700 leading-relaxed">
                  {summary.key_takeaways}
                </p>
              </div>

              <div className="rounded-2xl bg-humind-surface border border-humind-neutral-100 p-4 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-ink">
                  <ListChecks weight="fill" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
                  <span>Rencana Aksi</span>
                </div>
                <p className="text-sm text-humind-neutral-700 leading-relaxed">
                  {summary.action_plan}
                </p>
              </div>

              {summary.coping_homework && (
                <div className="rounded-2xl bg-humind-wellness-50/70 border border-humind-wellness-100 p-4 space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-wellness-700">
                    <Wind weight="fill" className="w-4 h-4" aria-hidden="true" />
                    <span>Latihan Mandiri di Rumah</span>
                  </div>
                  <p className="text-sm text-humind-neutral-700 leading-relaxed">
                    {summary.coping_homework}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    <Link
                      to="/self-care/latihan-napas"
                      onClick={onClose}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-[11px] font-semibold text-humind-wellness-700 ring-1 ring-humind-wellness-100 hover:bg-humind-wellness-50 transition-colors"
                    >
                      <span>Buka Latihan Napas</span>
                      <ArrowUpRight weight="bold" className="w-3 h-3" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/self-care/mood-tracker"
                      onClick={onClose}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-[11px] font-semibold text-humind-cobalt ring-1 ring-humind-primary-100 hover:bg-humind-primary-50 transition-colors"
                    >
                      <span>Buka Mood Tracker</span>
                      <ArrowUpRight weight="bold" className="w-3 h-3" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}

              {summary.recommended_follow_up && (
                <div className="rounded-2xl bg-amber-50/80 border border-amber-200/80 px-4 py-3 flex items-start gap-2.5">
                  <CalendarBlank weight="fill" className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-xs text-amber-900 leading-relaxed">
                    <strong>Saran praktisi:</strong> Pertimbangkan sesi lanjutan untuk memantau progres rencana aksimu.
                  </p>
                </div>
              )}

              {/* Quick Review Prompt inside Summary Modal */}
              <div className="rounded-2xl border border-humind-neutral-200/80 bg-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5 min-w-0">
                  {review ? (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-humind-ink">
                      <span>Ulasanmu:</span>
                      <StarRow value={review.rating} size="sm" />
                    </div>
                  ) : (
                    <p className="text-xs font-semibold text-humind-ink">
                      Belum memberi ulasan untuk sesi ini?
                    </p>
                  )}
                  <p className="text-[11px] text-humind-neutral-500 leading-relaxed">
                    {review
                      ? 'Ubah ulasanmu kapan saja setelah membaca rangkuman ini.'
                      : 'Masukanmu membantu klien lain memilih praktisi yang tepat.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenReview(session)}
                  className="shrink-0 self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-humind-primary-50 text-humind-cobalt hover:bg-humind-primary-100 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {review ? (
                    <>
                      <PencilSimple weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit Ulasan</span>
                    </>
                  ) : (
                    <>
                      <Star weight="fill" className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                      <span>Beri Ulasan</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-start gap-2 pt-1 text-[11px] text-humind-neutral-500 leading-relaxed">
                <LockSimple weight="fill" className="w-3.5 h-3.5 text-humind-neutral-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Dikirim pada {formatSessionTimestamp(summary.updated_at)} WIB. Catatan pribadi praktisi dan hasil inventori awal tetap tersimpan rahasia.
                </span>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-3 border-t border-humind-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-humind-surface hover:bg-humind-primary-50 text-humind-ink hover:text-humind-cobalt border border-humind-neutral-200/80 text-xs font-semibold transition-colors"
                >
                  <Copy weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copiedSummary ? 'Tersalin!' : 'Salin'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadSummaryTxt({ session, summary })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-humind-surface hover:bg-humind-primary-50 text-humind-ink hover:text-humind-cobalt border border-humind-neutral-200/80 text-xs font-semibold transition-colors"
                >
                  <DownloadSimple weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Unduh .txt</span>
                </button>
                <button
                  type="button"
                  onClick={() => printSummaryPdf({ session, summary })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-humind-primary-50 hover:bg-humind-cobalt text-humind-cobalt hover:text-white text-xs font-semibold transition-colors"
                >
                  <Printer weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cetak / PDF</span>
                </button>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2">
                <Button variant="outline" size="sm" onClick={onClose}>
                  Tutup
                </Button>
                <Link to={profilePath} onClick={onClose}>
                  <ActionPill tone="ink" size="sm">
                    {summary.recommended_follow_up ? 'Jadwalkan Sesi Lanjutan' : 'Lihat Profil Praktisi'}
                  </ActionPill>
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SessionCard({ session, review, dassSubmitted, onOpenSummary, onOpenReview }) {
  const isCompleted = session.session_status === 'completed';
  const isOngoing = session.session_status === 'ongoing';
  const isPsychologistSession = session.practitioner?.provider_type !== 'counselor';
  const dassSubmission = !isCompleted && isPsychologistSession && dassSubmitted
    ? { submitted: true }
    : null;
  const hasSummary = Boolean(session.session_summary);
  const wasEdited = Boolean(
    review && review.updated_at && review.updated_at.slice(0, 10) !== review.created_at
      ? true
      : review && String(review.updated_at || '').includes('T')
  );
  const methodMeta = METHOD_META[session.counseling_method] || METHOD_META.chat;
  const MethodIcon = methodMeta.icon;
  const profilePath = getPractitionerProfilePath(session.practitioner);

  return (
    <div className="p-2 rounded-[28px] bg-humind-surface ring-1 ring-humind-ink/[0.06] hover:ring-humind-cobalt/20 transition-all">
      <div className="bg-white rounded-[20px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <Link to={profilePath} className="shrink-0">
              {session.practitioner?.avatar_url ? (
                <img
                  src={session.practitioner.avatar_url}
                  alt={session.practitioner?.full_name_with_title}
                  className="w-12 h-12 rounded-2xl object-cover object-top ring-1 ring-humind-ink/10 bg-humind-surface"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-humind-wellness-50 text-humind-wellness-700 ring-1 ring-humind-wellness-100 flex items-center justify-center text-sm font-bold">
                  {session.practitioner?.initials ||
                    (session.practitioner?.full_name_with_title || 'P')
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join('')
                      .toUpperCase()}
                </div>
              )}
            </Link>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={isCompleted ? 'success' : isOngoing ? 'primary' : 'sipp'}
                  size="sm"
                  icon={isCompleted ? CheckCircle : CalendarBlank}
                >
                  {isCompleted ? 'Selesai' : isOngoing ? 'Sedang Berlangsung' : 'Terjadwal'}
                </Badge>
                <span className="text-[11px] font-medium text-humind-neutral-500 tabular-nums-clean">
                  Sesi {session.session_number} dari {session.total_sessions}
                </span>
              </div>
              <Link
                to={profilePath}
                className="block font-sans text-base font-semibold text-humind-ink hover:text-humind-cobalt transition-colors leading-snug"
              >
                {session.practitioner?.full_name_with_title}
              </Link>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-humind-neutral-600 tabular-nums-clean">
                <span className="inline-flex items-center gap-1">
                  <CalendarBlank weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                  <span>{formatSessionDate(session.scheduled_date)}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                  <span>
                    {session.start_time}–{session.end_time} WIB ({session.duration_minutes} menit)
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-col sm:items-end gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-humind-primary-50 text-humind-cobalt text-[11px] font-semibold">
              <MethodIcon weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{methodMeta.label}</span>
            </span>
            {session.identity_mode === 'anonymous' && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-humind-neutral-500">
                <EyeSlash weight="fill" className="w-3.5 h-3.5 text-humind-neutral-400" aria-hidden="true" />
                <span>Anonim: {session.client_display_name}</span>
              </span>
            )}
          </div>
        </div>

        {isCompleted ? (
          <div className="pt-4 border-t border-humind-neutral-100 space-y-3.5">
            {hasSummary && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt">
                    <NotePencil weight="fill" className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Pesan pasca-sesi tersedia</span>
                  </div>
                  <p className="text-xs text-humind-neutral-600 line-clamp-2 leading-relaxed">
                    {session.session_summary.key_takeaways}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSummary(session)}
                  className="shrink-0 self-start sm:self-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-full"
                >
                  <ActionPill tone="ink" size="sm">
                    Lihat Rangkuman
                  </ActionPill>
                </button>
              </div>
            )}

            {/* Review Row */}
            <div className="rounded-2xl bg-humind-surface/70 border border-humind-neutral-100 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {review ? (
                <>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StarRow value={review.rating} size="sm" />
                      <span className="text-[11px] font-semibold text-humind-ink">
                        Ulasanmu
                      </span>
                      {wasEdited && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white text-humind-neutral-500 border border-humind-neutral-200/70">
                          Diedit
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-humind-neutral-600 line-clamp-1 leading-relaxed">
                      “{review.comment}”
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenReview(session)}
                    className="shrink-0 self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-humind-neutral-200 text-xs font-semibold text-humind-ink hover:border-humind-cobalt hover:text-humind-cobalt transition-colors whitespace-nowrap"
                  >
                    <PencilSimple weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit Ulasan</span>
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs text-humind-neutral-600 leading-relaxed">
                    Belum ada ulasan untuk sesi ini. Ceritakan pengalamanmu setelah membaca rangkuman.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenReview(session)}
                    className="shrink-0 self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-humind-primary-100 text-xs font-semibold text-humind-cobalt hover:bg-humind-primary-50 transition-colors whitespace-nowrap"
                  >
                    <Star weight="fill" className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    <span>Beri Ulasan</span>
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-humind-neutral-500 pt-0.5">
              <span className="tabular-nums-clean">Order: {session.order_number}</span>
              <Link
                to={`/ruang-sesi/${session.id}`}
                className="inline-flex items-center gap-1 font-semibold text-humind-cobalt hover:underline"
              >
                <ChatCircleText weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Lihat Riwayat Chat</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="pt-4 border-t border-humind-neutral-100 space-y-3">
            {isPsychologistSession && (
              <div
                className={`rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${
                  dassSubmission
                    ? 'bg-humind-wellness-50/60 border-humind-wellness-100'
                    : 'bg-humind-primary-50/60 border-humind-primary-100'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <ClipboardText
                    weight="fill"
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      dassSubmission ? 'text-humind-wellness-700' : 'text-humind-cobalt'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-semibold text-humind-ink">
                      {dassSubmission ? 'DASS-21 pra-sesi terkirim' : 'Belum isi DASS-21 pra-sesi'}
                    </p>
                    <p className="text-[11px] text-humind-neutral-600 leading-relaxed">
                      {dassSubmission
                        ? 'Jawabanmu sudah diteruskan secara rahasia dan hanya terbaca oleh psikologmu.'
                        : 'Isi singkat (± 3 menit) sebelum sesi dimulai agar psikologmu lebih siap mendampingi.'}
                    </p>
                  </div>
                </div>
                {dassSubmission ? (
                  <span className="shrink-0 self-start sm:self-center inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-humind-wellness-700 border border-humind-wellness-100 text-[11px] font-semibold whitespace-nowrap">
                    <CheckCircle weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Terkirim</span>
                  </span>
                ) : (
                  <Link
                    to={`/persiapan-sesi/${session.id}`}
                    className="shrink-0 self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-humind-cobalt text-white hover:bg-humind-cobalt-dark text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <span>Isi DASS-21</span>
                    <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-humind-neutral-500">
                <span className="tabular-nums-clean">Order: {session.order_number}</span>
                <Link
                  to={profilePath}
                  className="inline-flex items-center gap-1 font-semibold text-humind-cobalt hover:underline"
                >
                  <span>Lihat Profil Praktisi</span>
                  <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              <Link
                to={`/ruang-sesi/${session.id}`}
                className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-full"
              >
                <ActionPill tone={isOngoing ? 'cobalt' : 'ink'} size="sm">
                  {isOngoing ? 'Lanjutkan Sesi' : 'Masuk Ruang Sesi'}
                </ActionPill>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MySchedulesPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(
    location.state?.defaultTab === 'upcoming' ? 'upcoming' : 'history'
  );
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [dassStatusMap, setDassStatusMap] = useState({});
  const [activeSummarySession, setActiveSummarySession] = useState(null);
  const [activeReviewSession, setActiveReviewSession] = useState(null);
  const [reviews, setReviews] = useState(() => loadAllClientReviews());
  const [reviewNotice, setReviewNotice] = useState(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError('');

    bookingApi
      .listMySessions()
      .then((res) => {
        if (!active) return;
        const mapped = Array.isArray(res?.data)
          ? res.data.map(mapBackendClientSession)
          : [];
        setSessions(mapped);

        // Cek status DASS-21 (boolean saja, tanpa skor) untuk sesi psikolog mendatang
        mapped
          .filter(
            (s) =>
              (s.session_status === 'scheduled' || s.session_status === 'ongoing') &&
              s.practitioner?.provider_type !== 'counselor'
          )
          .forEach((s) => {
            engagementApi
              .getDass21Status(s.id)
              .then((stRes) => {
                if (!active) return;
                setDassStatusMap((prev) => ({
                  ...prev,
                  [s.id]: Boolean(stRes?.data?.submitted),
                }));
              })
              .catch(() => {});
          });
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err?.message || 'Gagal memuat jadwal sesi dari server.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const upcomingSessions = useMemo(
    () =>
      sessions.filter(
        (s) => s.session_status === 'scheduled' || s.session_status === 'ongoing'
      ),
    [sessions]
  );
  const completedSessions = useMemo(
    () => sessions.filter((s) => s.session_status === 'completed'),
    [sessions]
  );

  const handleOpenReview = (session) => {
    setActiveSummarySession(null);
    setActiveReviewSession(session);
  };

  const handleSaveReview = async ({ session, rating, comment }) => {
    const hadExisting = Boolean(getClientReviewForSession(reviews, session.id));
    try {
      if (hadExisting) {
        await engagementApi.updateReview(session.id, { rating, comment });
      } else {
        try {
          await engagementApi.createReview(session.id, { rating, comment });
        } catch (err) {
          if (err?.status === 409) {
            await engagementApi.updateReview(session.id, { rating, comment });
          } else {
            throw err;
          }
        }
      }

      const { reviews: updated } = saveClientReview({
        session,
        user,
        rating,
        comment,
      });
      setReviews(updated);
      setActiveReviewSession(null);
      setReviewNotice({
        message: hadExisting
          ? `Ulasanmu untuk ${session.practitioner?.full_name_with_title} berhasil diperbarui.`
          : `Terima kasih! Ulasanmu untuk ${session.practitioner?.full_name_with_title} berhasil dikirim.`,
        profilePath: getPractitionerProfilePath(session.practitioner),
      });
    } catch (err) {
      setReviewNotice({
        message: err?.message || 'Gagal menyimpan ulasan. Silakan coba lagi.',
        profilePath: getPractitionerProfilePath(session.practitioner),
      });
      setActiveReviewSession(null);
    }
  };

  // Default to upcoming if user has no completed sessions yet
  useEffect(() => {
    if (!isLoading && completedSessions.length === 0) {
      setActiveTab('upcoming');
    }
  }, [isLoading, completedSessions.length]);

  const currentList = activeTab === 'upcoming' ? upcomingSessions : completedSessions;
  const isDemoClient = false;

  return (
    <div className="bg-white pb-16">
      {/* Framed Cobalt Header */}
      <section className="px-3 sm:px-5 lg:px-6 pt-1 pb-8">
        <div className="max-w-[1400px] mx-auto rounded-[28px] sm:rounded-[36px] bg-humind-cobalt text-white p-7 sm:p-10 lg:p-14 shadow-hero flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold tracking-[-0.015em] leading-[1.12] text-white">
                Sesi konseling{' '}
                <span className="text-humind-lime">saya.</span>
              </h1>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-[50ch]">
                Pantau jadwal konsultasi yang akan datang, riwayat pertemuan, serta rangkuman pasca-sesi dari Konselor Sebaya maupun Psikologmu.
              </p>
            </div>
          </div>

          <Link
            to="/konseling"
            className="self-start lg:self-end focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-full"
          >
            <ActionPill tone="white" size="lg">
              Mulai Konseling
            </ActionPill>
          </Link>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Clean Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2" role="tablist" aria-label="Filter status jadwal">
            {[
              { id: 'upcoming', label: `Mendatang (${upcomingSessions.length})` },
              { id: 'history', label: `Riwayat Sesi (${completedSessions.length})` },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors duration-200 tabular-nums-clean focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                    active
                      ? 'bg-humind-ink text-white'
                      : 'bg-humind-surface text-humind-neutral-700 hover:bg-humind-primary-50 hover:text-humind-cobalt'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {isDemoClient && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-humind-primary-50 text-humind-cobalt text-[11px] font-semibold">
              <ShieldCheck weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Data pratinjau akun demo</span>
            </span>
          )}
        </div>

        {/* Review Saved Notice */}
        {reviewNotice && (
          <div className="rounded-2xl bg-humind-wellness-50 border border-humind-wellness-100 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-humind-wellness-700">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle weight="fill" className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-medium leading-relaxed">{reviewNotice.message}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link
                to={reviewNotice.profilePath}
                className="font-semibold text-humind-cobalt hover:underline whitespace-nowrap"
              >
                Lihat di Profil
              </Link>
              <button
                type="button"
                onClick={() => setReviewNotice(null)}
                className="text-humind-neutral-400 hover:text-humind-ink"
                aria-label="Tutup pemberitahuan"
              >
                <X weight="bold" className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {loadError && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700">
            {loadError}
          </div>
        )}

        {/* Session List or Empty State */}
        {isLoading ? (
          <div className="space-y-4 animate-pulse">
            {[1, 2].map((n) => (
              <div key={n} className="h-40 rounded-[28px] bg-humind-surface" />
            ))}
          </div>
        ) : currentList.length > 0 ? (
          <div className="space-y-4">
            {currentList.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                review={getClientReviewForSession(reviews, session.id)}
                dassSubmitted={Boolean(dassStatusMap[session.id])}
                onOpenSummary={setActiveSummarySession}
                onOpenReview={handleOpenReview}
              />
            ))}
          </div>
        ) : (
          <div className="p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06]">
            <div className="bg-white rounded-[22px] p-8 sm:p-12 text-center space-y-6">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
                <CalendarBlank weight="fill" className="w-7 h-7" aria-hidden="true" />
              </div>

              <div className="space-y-2 max-w-md mx-auto">
                <h2 className="font-display text-2xl font-semibold tracking-[-0.015em] text-humind-ink">
                  {activeTab === 'upcoming'
                    ? 'Belum ada sesi konsultasi aktif.'
                    : 'Belum ada riwayat sesi selesai.'}
                </h2>
                <p className="text-sm text-humind-neutral-600 leading-relaxed">
                  {activeTab === 'upcoming'
                    ? 'Jadwalkan sesi pertamamu bersama Konselor Sebaya atau Psikolog. Kamu bisa memilih Chat, Voice Call, atau Video Call dengan opsi anonim.'
                    : 'Seluruh riwayat jadwal dan pesan rangkuman pasca-sesi akan tercatat rapi di sini setelah sesi pertamamu selesai.'}
                </p>
              </div>

              {/* Calm Reassurance Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto pt-2 text-left">
                <div className="p-4 rounded-2xl bg-humind-surface space-y-1.5">
                  <Clock weight="fill" className="w-5 h-5 text-humind-cobalt" aria-hidden="true" />
                  <p className="text-xs font-semibold text-humind-ink">50 menit penuh</p>
                  <p className="text-[11px] text-humind-neutral-500 leading-relaxed">
                    Waktu cukup lega untuk bercerita tanpa terburu-buru.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-humind-surface space-y-1.5">
                  <EyeSlash weight="fill" className="w-5 h-5 text-humind-cobalt" aria-hidden="true" />
                  <p className="text-xs font-semibold text-humind-ink">Opsi nama samaran</p>
                  <p className="text-[11px] text-humind-neutral-500 leading-relaxed">
                    Mode anonim dapat diaktifkan sebelum sesi dimulai.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-humind-surface space-y-1.5">
                  <ShieldCheck weight="fill" className="w-5 h-5 text-humind-cobalt" aria-hidden="true" />
                  <p className="text-xs font-semibold text-humind-ink">Privasi terjaga</p>
                  <p className="text-[11px] text-humind-neutral-500 leading-relaxed">
                    Pesan pasca-sesi hanya bisa dibaca olehmu dan praktisi terkait.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/konseling"
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-full"
                >
                  <ActionPill tone="ink" size="md">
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
          </div>
        )}
      </section>

      <SessionSummaryModal
        session={activeSummarySession}
        review={getClientReviewForSession(reviews, activeSummarySession?.id)}
        onOpenReview={handleOpenReview}
        onClose={() => setActiveSummarySession(null)}
      />

      <ReviewSessionModal
        session={activeReviewSession}
        existingReview={getClientReviewForSession(reviews, activeReviewSession?.id)}
        user={user}
        onSave={handleSaveReview}
        onClose={() => setActiveReviewSession(null)}
      />
    </div>
  );
}
