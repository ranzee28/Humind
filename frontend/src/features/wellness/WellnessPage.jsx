import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle,
  SmileySad,
  SmileyMeh,
  SmileyBlank,
  Smiley,
  SmileyWink,
  Wind,
  Notebook,
  Trash,
  Drop,
  Monitor,
  UserCircle,
} from '@phosphor-icons/react';
import Button, { ActionPill } from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import {
  loadMoodLogs,
  saveMoodLogs,
  clearMoodLogs,
  getGuestMoodLogs,
  clearGuestMoodLogs,
  mergeGuestMoodLogsIntoUser,
  formatMoodDateTime,
  normalizeMoodLog,
} from '../../utils/moodStorage';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const HABIT_OPTIONS = [
  { key: 'habit_water', label: 'Minum air cukup (2L)', icon: Drop },
  { key: 'habit_screen_break', label: 'Rehat layar 15 menit', icon: Monitor },
  { key: 'habit_breathing', label: 'Napas tenang 60 detik', icon: Wind },
];

const MOOD_SCALES = [
  {
    value: 1,
    shortLabel: 'Berat',
    label: 'Sangat Berat / Burnout',
    icon: SmileySad,
    response: 'Hari ini terasa berat dan itu sepenuhnya wajar. Beri dirimu izin melambat sejenak, kamu tidak harus menyelesaikan segalanya sekaligus.',
  },
  {
    value: 2,
    shortLabel: 'Lelah',
    label: 'Lelah / Cemas',
    icon: SmileyMeh,
    response: 'Pikiran yang lelah butuh jeda. Coba minum air hangat atau ambil 60 detik latihan napas untuk meredakan ketegangan.',
  },
  {
    value: 3,
    shortLabel: 'Netral',
    label: 'Netral / Biasa Saja',
    icon: SmileyBlank,
    response: 'Berada di titik tenang yang datar juga bagian penting dari keseimbangan. Tetap jaga ritme tidur dan istirahatmu hari ini.',
  },
  {
    value: 4,
    shortLabel: 'Baik',
    label: 'Cukup Tenang & Baik',
    icon: Smiley,
    response: 'Senang mendengar kondisimu cukup stabil hari ini. Catat hal kecil yang membantu suasana hatimu tetap terjaga.',
  },
  {
    value: 5,
    shortLabel: 'Segar',
    label: 'Penuh Energi & Ringan',
    icon: SmileyWink,
    response: 'Energi yang baik layak dirayakan dengan tenang. Simpan momen ini sebagai pengingat untuk hari-hari yang lebih menantang.',
  },
];

const TRIGGER_TAGS = [
  'Tugas & Ujian',
  'Bimbingan Skripsi',
  'Hubungan Pertemanan',
  'Masalah Keluarga',
  'Kondisi Finansial',
  'Kurang Tidur',
  'Overthinking Masa Depan',
  'Konflik Pasangan',
];

export default function WellnessPage() {
  const { user, isAuthenticated, isClient, displayName } = useAuth();
  const [selectedMood, setSelectedMood] = useState(null);
  const [selectedTags, setSelectedTags] = useState([]);
  const [habits, setHabits] = useState({
    habit_water: false,
    habit_screen_break: false,
    habit_breathing: false,
  });
  const [note, setNote] = useState('');
  const [hasCheckedIn, setHasCheckedIn] = useState(false);
  const [logs, setLogs] = useState(() => loadMoodLogs(user));
  const [guestCount, setGuestCount] = useState(() =>
    user?.id ? getGuestMoodLogs().length : 0
  );

  // Reload isolated mood history whenever active account changes
  useEffect(() => {
    setLogs(loadMoodLogs(user));
    setGuestCount(user?.id ? getGuestMoodLogs().length : 0);
    setHasCheckedIn(false);
  }, [user?.id]);

  const activeMoodObj = MOOD_SCALES.find((m) => m.value === selectedMood);

  const toggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags((prev) => prev.filter((t) => t !== tag));
    } else if (selectedTags.length < 3) {
      setSelectedTags((prev) => [...prev, tag]);
    }
  };

  const toggleHabit = (key) => {
    setHabits((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCheckIn = () => {
    if (!selectedMood || !activeMoodObj) return;
    const entry = normalizeMoodLog({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      user_id: user?.id || null,
      mood_score: selectedMood,
      label: activeMoodObj.label,
      trigger_tags: selectedTags,
      habit_water: habits.habit_water,
      habit_screen_break: habits.habit_screen_break,
      habit_breathing: habits.habit_breathing,
      notes: note.trim(),
      logged_at: new Date().toISOString(),
    });
    const nextLogs = saveMoodLogs(user, [entry, ...logs]);
    setLogs(nextLogs);
    setHasCheckedIn(true);
  };

  const handleResetForm = () => {
    setHasCheckedIn(false);
    setSelectedMood(null);
    setSelectedTags([]);
    setHabits({
      habit_water: false,
      habit_screen_break: false,
      habit_breathing: false,
    });
    setNote('');
  };

  const handleDeleteEntry = (entryId) => {
    const nextLogs = saveMoodLogs(
      user,
      logs.filter((entry) => entry.id !== entryId)
    );
    setLogs(nextLogs);
  };

  const handleClearLogs = () => {
    clearMoodLogs(user);
    setLogs([]);
  };

  const handleImportGuestLogs = () => {
    const merged = mergeGuestMoodLogsIntoUser(user);
    setLogs(merged);
    setGuestCount(0);
  };

  const handleDismissGuestLogs = () => {
    clearGuestMoodLogs();
    setGuestCount(0);
  };

  const visibleLogs = logs.slice(0, 6);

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
                Kenali perasaanmu{' '}
                <span className="text-humind-lime">hari ini.</span>
              </h1>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-[50ch]">
                {isAuthenticated
                  ? `Check-in kurang dari 15 detik. Riwayat mood tersimpan terpisah khusus untuk akun ${displayName}.`
                  : 'Check-in singkat kurang dari 15 detik tanpa perlu login. Catatanmu tersimpan privat hanya di perangkatmu sendiri.'}
              </p>
            </div>
          </div>

          <Link
            to="/wellness/grounding"
            className="inline-flex items-center gap-2 self-start lg:self-end px-5 py-3 rounded-full text-sm font-semibold text-white bg-humind-ink/30 hover:bg-humind-ink/50 ring-1 ring-white/25 transition-colors whitespace-nowrap"
          >
            <Wind weight="duotone" className="w-4 h-4 text-humind-lime shrink-0" aria-hidden="true" />
            <span>Latihan Napas 60s</span>
          </Link>
        </div>
      </section>

      {/* Main Workspace: 2-Column Split */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Double-Bezel Mood Check-In Card */}
        <div className="lg:col-span-8 p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06]">
          <div className="bg-white rounded-[22px] p-6 sm:p-8">
            <AnimatePresence mode="wait">
              {!hasCheckedIn ? (
                <motion.div
                  key="checkin-form"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EASE_HUMIND }}
                  className="space-y-7"
                >
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-semibold tracking-[-0.015em] text-humind-ink">
                      Bagaimana kondisi batinmu saat ini?
                    </h2>
                    <p className="text-sm text-humind-neutral-500">
                      Pilih satu skala dari 1 sampai 5 yang paling mendekati perasaanmu sekarang.
                    </p>
                  </div>

                  {/* 5-Point Icon Mood Selector (Zero raw OS emojis) */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {MOOD_SCALES.map((item) => {
                      const Icon = item.icon;
                      const isSelected = selectedMood === item.value;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() => setSelectedMood(item.value)}
                          aria-pressed={isSelected}
                          className={`p-4 rounded-2xl text-left sm:text-center transition-all duration-200 flex sm:flex-col items-center gap-3 sm:gap-2.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                            isSelected
                              ? 'bg-humind-cobalt text-white shadow-soft'
                              : 'bg-humind-surface text-humind-ink hover:bg-humind-primary-50'
                          }`}
                        >
                          <div
                            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-white/15 text-humind-lime'
                                : 'bg-white text-humind-cobalt shadow-sm'
                            }`}
                          >
                            <Icon weight="duotone" className="w-6 h-6" aria-hidden="true" />
                          </div>
                          <div className="sm:space-y-0.5">
                            <span
                              className={`block text-[11px] font-semibold tabular-nums-clean ${
                                isSelected ? 'text-white/75' : 'text-humind-neutral-400'
                              }`}
                            >
                              Skala {item.value}
                            </span>
                            <span className="block text-xs font-semibold leading-snug">
                              {item.shortLabel}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Optional Trigger Tags & Short Note */}
                  <AnimatePresence initial={false}>
                    {selectedMood && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.28, ease: EASE_HUMIND }}
                        className="overflow-hidden space-y-6 pt-2 border-t border-humind-neutral-100"
                      >
                        <div className="space-y-3 pt-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-humind-ink">
                              Apa pemicu utamanya? (Opsional, maksimal 3)
                            </span>
                            <span className="text-xs text-humind-neutral-500 tabular-nums-clean">
                              {selectedTags.length}/3 dipilih
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {TRIGGER_TAGS.map((tag) => {
                              const active = selectedTags.includes(tag);
                              const disabled = !active && selectedTags.length >= 3;
                              return (
                                <button
                                  key={tag}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => toggleTag(tag)}
                                  className={`text-xs px-3.5 py-2 rounded-full font-semibold transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${
                                    active
                                      ? 'bg-humind-ink text-white'
                                      : 'bg-humind-surface text-humind-neutral-700 hover:bg-humind-primary-50 hover:text-humind-cobalt'
                                  }`}
                                >
                                  {tag}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-2.5">
                          <span className="block text-xs font-semibold text-humind-ink">
                            Kebiasaan kecil hari ini (opsional)
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {HABIT_OPTIONS.map((habit) => {
                              const Icon = habit.icon;
                              const checked = habits[habit.key];
                              return (
                                <button
                                  key={habit.key}
                                  type="button"
                                  aria-pressed={checked}
                                  onClick={() => toggleHabit(habit.key)}
                                  className={`inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-full font-semibold transition-all duration-200 ${
                                    checked
                                      ? 'bg-humind-cobalt text-white'
                                      : 'bg-humind-surface text-humind-neutral-700 hover:bg-humind-primary-50 hover:text-humind-cobalt'
                                  }`}
                                >
                                  <Icon weight="duotone" className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{habit.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label htmlFor="mood-note" className="block text-xs font-semibold text-humind-ink">
                            Catatan singkat untuk dirimu sendiri (opsional)
                          </label>
                          <textarea
                            id="mood-note"
                            rows={3}
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Tulis satu atau dua kalimat tentang hal yang sedang kamu rasakan..."
                            className="w-full px-4 py-3 rounded-2xl border border-humind-neutral-200 bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent resize-none"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="pt-1 flex flex-wrap items-center gap-3">
                    <Button
                      variant="ink"
                      size="lg"
                      disabled={!selectedMood}
                      onClick={handleCheckIn}
                      className="w-full sm:w-auto"
                    >
                      Simpan Check-In Hari Ini
                    </Button>
                    {selectedMood && (
                      <span className="text-xs text-humind-neutral-500">
                        Dipilih: <strong className="text-humind-ink">{activeMoodObj?.label}</strong>
                      </span>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="checkin-done"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, ease: EASE_HUMIND }}
                  className="py-6 space-y-6"
                >
                  <div className="w-12 h-12 rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
                    <CheckCircle weight="duotone" className="w-7 h-7" aria-hidden="true" />
                  </div>

                  <div className="space-y-2 max-w-xl">
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.015em] text-humind-ink">
                      Terima kasih sudah jujur dengan perasaanmu hari ini.
                    </h2>
                    <p className="text-sm sm:text-base text-humind-neutral-600 leading-relaxed">
                      {activeMoodObj?.response}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Link to="/wellness/grounding">
                      <ActionPill tone="cobalt" size="md">
                        Mulai Latihan Napas
                      </ActionPill>
                    </Link>
                    {selectedMood <= 2 && (
                      <Link to="/psychologists">
                        <Button variant="ink" size="md">
                          Mulai Konseling
                        </Button>
                      </Link>
                    )}
                    <Button variant="outline" size="md" onClick={handleResetForm}>
                      Buat Catatan Baru
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right: Private Check-In History */}
        <aside className="lg:col-span-4 space-y-5">
          {isAuthenticated && guestCount > 0 && (
            <div className="rounded-[26px] bg-humind-primary-50 border border-humind-primary-100 p-5 space-y-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-humind-ink">
                  Ditemukan {guestCount} catatan mode tamu
                </p>
                <p className="text-[11px] text-humind-neutral-600 leading-relaxed">
                  Pindahkan catatan sebelum login ke riwayat akun <strong className="text-humind-ink">{displayName}</strong> agar terpisah rapi.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary" size="sm" onClick={handleImportGuestLogs}>
                  Impor ke Akun
                </Button>
                <Button variant="ghost" size="sm" onClick={handleDismissGuestLogs}>
                  Abaikan
                </Button>
              </div>
            </div>
          )}

          <div className="rounded-[26px] bg-humind-surface p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Notebook weight="duotone" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
                <h3 className="font-sans text-sm font-semibold text-humind-ink truncate">
                  {isAuthenticated ? 'Riwayat Check-In Akunmu' : 'Riwayat Check-In Perangkat Ini'}
                </h3>
              </div>
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearLogs}
                  className="text-xs font-medium text-humind-neutral-500 hover:text-rose-600 inline-flex items-center gap-1 transition-colors shrink-0"
                >
                  <Trash weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Bersihkan</span>
                </button>
              )}
            </div>

            {isAuthenticated ? (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white text-[11px] text-humind-neutral-600">
                <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                  <UserCircle weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt shrink-0" aria-hidden="true" />
                  <span className="truncate font-medium text-humind-ink">{user?.email}</span>
                </span>
                {isClient && (
                  <Link
                    to="/account?tab=mood"
                    className="font-semibold text-humind-cobalt hover:underline shrink-0"
                  >
                    Kelola
                  </Link>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-humind-neutral-500 bg-white rounded-xl px-3 py-2 leading-relaxed">
                Mode tamu aktif.{' '}
                <Link to="/login" className="font-semibold text-humind-cobalt hover:underline">
                  Masuk akun
                </Link>{' '}
                bila ingin riwayat mood terpisah per akun.
              </p>
            )}

            {visibleLogs.length > 0 ? (
              <div className="divide-y divide-humind-neutral-200/80">
                {visibleLogs.map((entry) => {
                  const tags = entry.trigger_tags || entry.tags || [];
                  const noteText = entry.notes || entry.note || '';
                  const completedHabits = [
                    entry.habit_water && 'Air 2L',
                    entry.habit_screen_break && 'Rehat 15m',
                    entry.habit_breathing && 'Napas 60s',
                  ].filter(Boolean);
                  return (
                    <div key={entry.id} className="py-3.5 first:pt-1 last:pb-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-2 text-xs">
                        <span className="font-semibold text-humind-ink">
                          Skala {entry.mood_score ?? entry.value} · {entry.label}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[11px] text-humind-neutral-400 tabular-nums-clean">
                            {formatMoodDateTime(entry.logged_at)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteEntry(entry.id)}
                            aria-label={`Hapus catatan ${entry.label}`}
                            className="text-humind-neutral-400 hover:text-rose-600 transition-colors"
                          >
                            <Trash weight="bold" className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      {(tags.length > 0 || completedHabits.length > 0) && (
                        <div className="flex flex-wrap gap-1">
                          {tags.map((t) => (
                            <span
                              key={t}
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-humind-neutral-600"
                            >
                              {t}
                            </span>
                          ))}
                          {completedHabits.map((h) => (
                            <span
                              key={h}
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-humind-primary-50 text-humind-cobalt"
                            >
                              {h}
                            </span>
                          ))}
                        </div>
                      )}
                      {noteText && (
                        <p className="text-xs text-humind-neutral-600 leading-relaxed">
                          {noteText}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-humind-neutral-500 leading-relaxed">
                Belum ada catatan hari ini. Setelah kamu menyimpan check-in, ringkasan emosimu akan muncul di sini secara privat.
              </p>
            )}

            {isClient && logs.length > visibleLogs.length && (
              <Link
                to="/account?tab=mood"
                className="inline-flex items-center gap-1 text-xs font-semibold text-humind-cobalt hover:text-humind-ink transition-colors pt-1"
              >
                <span>Lihat semua {logs.length} catatan di Akun</span>
                <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          {/* Grounding Shortcut Card in Deep Oceanic Blue */}
          <div className="rounded-[26px] bg-humind-cobalt-deep text-white p-6 space-y-4 overflow-hidden">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-humind-lime">
              <Wind weight="duotone" className="w-4 h-4" aria-hidden="true" />
              <span>Panic Grounding 60 Detik</span>
            </div>
            <h3 className="font-sans text-lg font-semibold leading-snug text-white">
              Butuh menenangkan napas sejenak?
            </h3>
            <p className="text-xs text-white/80 leading-relaxed">
              Ikuti panduan visual Box Breathing 4-4-4-4 untuk membantu menurunkan ketegangan dalam satu menit.
            </p>
            <Link
              to="/wellness/grounding"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-lime hover:text-white transition-colors group"
            >
              <span>Buka Latihan Napas</span>
              <ArrowUpRight
                weight="bold"
                className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
