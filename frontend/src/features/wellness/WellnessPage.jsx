import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle,
  Wind,
  Notebook,
  Trash,
  Drop,
  Monitor,
  UserCircle,
  CalendarBlank,
} from '@phosphor-icons/react';
import Button, { ActionPill } from '../../components/common/Button';
import MoodFaceSvg, { MOOD_PALETTE } from './MoodFaceSvg';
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
import { moodApi } from '../../lib/humindApi';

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
    hint: 'Rasanya kewalahan, tertekan, atau kehabisan energi.',
    response:
      'Hari ini terasa berat dan itu sepenuhnya wajar. Beri dirimu izin melambat sejenak, kamu tidak harus menyelesaikan segalanya sekaligus.',
  },
  {
    value: 2,
    shortLabel: 'Lelah',
    label: 'Lelah / Cemas',
    hint: 'Pikiran cukup penuh, gelisah, atau badan terasa letih.',
    response:
      'Pikiran yang lelah butuh jeda. Coba minum air hangat atau ambil 60 detik latihan napas untuk meredakan ketegangan.',
  },
  {
    value: 3,
    shortLabel: 'Netral',
    label: 'Netral / Biasa Saja',
    hint: 'Stabil di tengah — tidak terlalu berat, tidak terlalu bersemangat.',
    response:
      'Berada di titik tenang yang datar juga bagian penting dari keseimbangan. Tetap jaga ritme tidur dan istirahatmu hari ini.',
  },
  {
    value: 4,
    shortLabel: 'Baik',
    label: 'Cukup Tenang & Baik',
    hint: 'Suasana hati nyaman, fokus terjaga, dan terasa cukup lega.',
    response:
      'Senang mendengar kondisimu cukup stabil hari ini. Catat hal kecil yang membantu suasana hatimu tetap terjaga.',
  },
  {
    value: 5,
    shortLabel: 'Segar',
    label: 'Penuh Energi & Ringan',
    hint: 'Hati terasa ringan, bersemangat, dan siap menjalani hari.',
    response:
      'Energi yang baik layak dirayakan dengan tenang. Simpan momen ini sebagai pengingat untuk hari-hari yang lebih menantang.',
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
  const [selectedMood, setSelectedMood] = useState(3);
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

  const heroFaceRef = useRef(null);
  const prevMoodRef = useRef(selectedMood);

  // Reload isolated mood history whenever active account changes
  useEffect(() => {
    let active = true;
    setGuestCount(user?.id ? getGuestMoodLogs().length : 0);
    setHasCheckedIn(false);

    if (user?.id && isClient) {
      moodApi
        .list()
        .then((res) => {
          if (!active) return;
          const rows = Array.isArray(res?.data) ? res.data.map(normalizeMoodLog) : [];
          setLogs(rows);
        })
        .catch(() => {
          if (active) setLogs(loadMoodLogs(user));
        });
    } else {
      setLogs(loadMoodLogs(user));
    }

    return () => {
      active = false;
    };
  }, [user?.id, isClient]);

  // Tactile GSAP elastic bounce + subtle directional tilt whenever mood changes
  useEffect(() => {
    const el = heroFaceRef.current;
    if (!el || hasCheckedIn) return;
    const dir = selectedMood >= prevMoodRef.current ? 1 : -1;
    prevMoodRef.current = selectedMood;

    gsap.killTweensOf(el);
    gsap.fromTo(
      el,
      { scale: 0.84, rotation: dir * -8, y: 4 },
      {
        scale: 1,
        rotation: 0,
        y: 0,
        duration: 0.55,
        ease: 'elastic.out(1, 0.55)',
      }
    );
  }, [selectedMood, hasCheckedIn]);

  const activeMoodObj =
    MOOD_SCALES.find((m) => m.value === selectedMood) || MOOD_SCALES[2];
  const activePalette = MOOD_PALETTE[selectedMood] || MOOD_PALETTE[3];
  const sliderFillPct = ((selectedMood - 1) / (MOOD_SCALES.length - 1)) * 100;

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

  const handleCheckIn = async () => {
    if (!selectedMood || !activeMoodObj) return;
    const localId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();

    if (user?.id && isClient) {
      try {
        const res = await moodApi.create({
          client_local_id: localId,
          mood_score: selectedMood,
          trigger_tags: selectedTags.slice(0, 3),
          habit_water: Boolean(habits.habit_water),
          habit_screen_break: Boolean(habits.habit_screen_break),
          habit_breathing: Boolean(habits.habit_breathing),
          notes: note.trim(),
          logged_at: nowIso,
        });
        const saved = normalizeMoodLog({
          ...(res?.data || {}),
          label: activeMoodObj.label,
        });
        setLogs((prev) => [saved, ...prev]);
        setHasCheckedIn(true);
        return;
      } catch {
        // Fall back to local cache if offline
      }
    }

    const entry = normalizeMoodLog({
      id: localId,
      user_id: user?.id || null,
      mood_score: selectedMood,
      label: activeMoodObj.label,
      trigger_tags: selectedTags,
      habit_water: habits.habit_water,
      habit_screen_break: habits.habit_screen_break,
      habit_breathing: habits.habit_breathing,
      notes: note.trim(),
      logged_at: nowIso,
    });
    const nextLogs = saveMoodLogs(user, [entry, ...logs]);
    setLogs(nextLogs);
    setHasCheckedIn(true);
  };

  const handleResetForm = () => {
    setHasCheckedIn(false);
    setSelectedMood(3);
    setSelectedTags([]);
    setHabits({
      habit_water: false,
      habit_screen_break: false,
      habit_breathing: false,
    });
    setNote('');
  };

  const handleDeleteEntry = async (entryId) => {
    if (user?.id && isClient) {
      try {
        await moodApi.remove(entryId);
        setLogs((prev) => prev.filter((entry) => entry.id !== entryId));
        return;
      } catch {
        // Fall back to local removal
      }
    }
    const nextLogs = saveMoodLogs(
      user,
      logs.filter((entry) => entry.id !== entryId)
    );
    setLogs(nextLogs);
  };

  const handleClearLogs = async () => {
    if (user?.id && isClient) {
      const current = [...logs];
      setLogs([]);
      await Promise.allSettled(current.map((item) => moodApi.remove(item.id)));
      return;
    }
    clearMoodLogs(user);
    setLogs([]);
  };

  const handleImportGuestLogs = async () => {
    if (user?.id && isClient) {
      const guestItems = getGuestMoodLogs();
      if (guestItems.length > 0) {
        try {
          await moodApi.sync(
            guestItems.slice(0, 30).map((item) => ({
              client_local_id: String(item.id || `local-${Date.now()}-${Math.random()}`),
              mood_score: Number(item.mood_score || 3),
              trigger_tags: Array.isArray(item.trigger_tags) ? item.trigger_tags.slice(0, 3) : [],
              habit_water: Boolean(item.habit_water),
              habit_screen_break: Boolean(item.habit_screen_break),
              habit_breathing: Boolean(item.habit_breathing),
              notes: item.notes || '',
              logged_at: item.logged_at || new Date().toISOString(),
            }))
          );
          clearGuestMoodLogs();
          setGuestCount(0);
          const res = await moodApi.list();
          if (Array.isArray(res?.data)) setLogs(res.data.map(normalizeMoodLog));
          return;
        } catch {
          // Fall back to local merge
        }
      }
    }
    const merged = mergeGuestMoodLogsIntoUser(user);
    setLogs(merged);
    setGuestCount(0);
  };

  const handleDismissGuestLogs = () => {
    clearGuestMoodLogs();
    setGuestCount(0);
  };

  const visibleLogs = logs.slice(0, 5);
  const recentStripLogs = logs.slice(0, 7).reverse();

  return (
    <div className="bg-white pb-14">
      {/* Compact Framed Cobalt Header */}
      <section className="px-3 sm:px-5 lg:px-6 pt-1 pb-6">
        <div className="max-w-[1380px] mx-auto rounded-[28px] sm:rounded-[34px] bg-humind-cobalt text-white px-6 sm:px-10 lg:px-12 py-6 sm:py-8 shadow-hero flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl space-y-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>

            <div className="space-y-1.5">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.015em] leading-[1.12] text-white">
                Kenali perasaanmu{' '}
                <span className="text-humind-lime">hari ini.</span>
              </h1>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-[54ch]">
                {isAuthenticated
                  ? `Check-in kurang dari 15 detik. Riwayat mood tersimpan terpisah khusus untuk akun ${displayName}.`
                  : 'Check-in singkat kurang dari 15 detik tanpa perlu login. Catatanmu tersimpan privat di perangkatmu sendiri.'}
              </p>
            </div>
          </div>

          <Link
            to="/self-care/latihan-napas"
            className="inline-flex items-center gap-2 self-start lg:self-end px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white bg-humind-ink/30 hover:bg-humind-ink/50 ring-1 ring-white/25 transition-colors whitespace-nowrap"
          >
            <Wind weight="fill" className="w-4 h-4 text-humind-lime shrink-0" aria-hidden="true" />
            <span>Latihan Napas 60s</span>
          </Link>
        </div>
      </section>

      {/* Main Workspace: 2-Column Split */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left 8 Cols: Interactive Mood Stage + Slider + Context */}
        <div className="lg:col-span-8 p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06]">
          <div className="bg-white rounded-[22px] p-5 sm:p-7">
            <AnimatePresence mode="wait">
              {!hasCheckedIn ? (
                <motion.div
                  key="checkin-form"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EASE_HUMIND }}
                  className="space-y-6"
                >
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div className="space-y-0.5">
                      <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.015em] text-humind-ink">
                        Bagaimana kondisi batinmu saat ini?
                      </h2>
                      <p className="text-xs sm:text-sm text-humind-neutral-500">
                        Geser slider atau klik ekspresi di bawah untuk memilih perasaanmu sekarang.
                      </p>
                    </div>
                  </div>

                  {/* Hero Mood Character Stage + Smooth Slider */}
                  <div
                    className="rounded-[24px] p-5 sm:p-6 border transition-colors duration-300 space-y-6"
                    style={{
                      backgroundColor: activePalette.tintBg,
                      borderColor: activePalette.tintBorder,
                    }}
                  >
                    {/* Active Character Preview */}
                    <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
                      <div
                        ref={heroFaceRef}
                        className="shrink-0 flex items-center justify-center"
                      >
                        <MoodFaceSvg level={selectedMood} size={104} />
                      </div>

                      <div className="text-center sm:text-left space-y-1.5 min-w-0">
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums-clean bg-white/90 border"
                          style={{
                            color: activePalette.textAccent,
                            borderColor: activePalette.tintBorder,
                          }}
                        >
                          Skala {activeMoodObj.value} dari 5 · {activeMoodObj.shortLabel}
                        </span>
                        <h3 className="font-display text-xl sm:text-2xl font-semibold text-humind-ink leading-snug">
                          {activeMoodObj.label}
                        </h3>
                        <p className="text-xs sm:text-sm text-humind-neutral-600 leading-relaxed max-w-[44ch]">
                          {activeMoodObj.hint}
                        </p>
                      </div>
                    </div>

                    {/* Interactive Mood Slider Control */}
                    <div className="space-y-4 pt-1">
                      <div className="relative h-8 flex items-center">
                        {/* Base Track */}
                        <div className="w-full h-2.5 rounded-full bg-white ring-1 ring-humind-ink/[0.08] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-200"
                            style={{
                              width: `${sliderFillPct}%`,
                              backgroundColor: activePalette.color,
                            }}
                          />
                        </div>

                        {/* Step Anchor Dots on Track */}
                        <div className="pointer-events-none absolute inset-x-0 flex items-center justify-between px-1">
                          {MOOD_SCALES.map((m) => {
                            const passed = m.value <= selectedMood;
                            return (
                              <span
                                key={m.value}
                                className="w-2 h-2 rounded-full transition-colors duration-200"
                                style={{
                                  backgroundColor: passed
                                    ? 'rgba(255,255,255,0.85)'
                                    : 'rgba(11,27,53,0.16)',
                                }}
                              />
                            );
                          })}
                        </div>

                        {/* Visual Tactile Thumb */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-white shadow-md flex items-center justify-center transition-all duration-200"
                          style={{
                            left: `calc(${sliderFillPct}% + ${14 - sliderFillPct * 0.28}px)`,
                            border: `3px solid ${activePalette.color}`,
                          }}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: activePalette.color }}
                          />
                        </div>

                        {/* Accessible Native Range Input Overlay */}
                        <input
                          type="range"
                          min={1}
                          max={5}
                          step={1}
                          value={selectedMood}
                          onChange={(e) => setSelectedMood(Number(e.target.value))}
                          aria-label="Pilih skala mood dari 1 sampai 5"
                          aria-valuetext={`Skala ${activeMoodObj.value}: ${activeMoodObj.label}`}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                      </div>

                      {/* 5 Clickable Mini Vector Face Stops */}
                      <div className="grid grid-cols-5 gap-1 sm:gap-2">
                        {MOOD_SCALES.map((item) => {
                          const isSelected = selectedMood === item.value;
                          const pal = MOOD_PALETTE[item.value];
                          return (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => setSelectedMood(item.value)}
                              aria-pressed={isSelected}
                              className={`group flex flex-col items-center gap-1.5 py-2 px-1 rounded-2xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                                isSelected
                                  ? 'bg-white shadow-soft ring-1 ring-humind-ink/[0.08]'
                                  : 'hover:bg-white/65 opacity-75 hover:opacity-100'
                              }`}
                            >
                              <div
                                className={`transition-transform duration-200 ${
                                  isSelected ? 'scale-110' : 'group-hover:scale-105'
                                }`}
                              >
                                <MoodFaceSvg level={item.value} size={32} />
                              </div>
                              <span
                                className="text-[11px] font-semibold leading-none"
                                style={{
                                  color: isSelected ? pal.textAccent : '#475569',
                                }}
                              >
                                {item.shortLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Optional Trigger Tags, Habits & Note */}
                  <div className="space-y-5 pt-1">
                    <div className="space-y-2.5">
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
                              className={`text-xs px-3.5 py-1.5 rounded-full font-semibold transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${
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
                              className={`inline-flex items-center gap-1.5 text-xs px-3.5 py-1.5 rounded-full font-semibold transition-all duration-200 ${
                                checked
                                  ? 'bg-humind-cobalt text-white'
                                  : 'bg-humind-surface text-humind-neutral-700 hover:bg-humind-primary-50 hover:text-humind-cobalt'
                              }`}
                            >
                              <Icon weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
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
                        rows={2}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Tulis satu atau dua kalimat tentang hal yang sedang kamu rasakan..."
                        className="w-full px-4 py-3 rounded-2xl border border-humind-neutral-200 bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt focus:border-transparent resize-none"
                      />
                    </div>
                  </div>

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-3 border-t border-humind-neutral-100">
                    <div className="inline-flex items-center gap-2.5 pt-3">
                      <MoodFaceSvg level={selectedMood} size={26} />
                      <span className="text-xs text-humind-neutral-600">
                        Dipilih:{' '}
                        <strong className="text-humind-ink">{activeMoodObj.label}</strong>
                      </span>
                    </div>
                    <div className="pt-3 w-full sm:w-auto">
                      <Button
                        variant="primary"
                        size="lg"
                        onClick={handleCheckIn}
                        className="w-full sm:w-auto"
                      >
                        Simpan Check-In Hari Ini
                      </Button>
                    </div>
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
                  <div className="flex items-center gap-4">
                    <MoodFaceSvg level={selectedMood} size={64} />
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-humind-wellness-50 text-humind-wellness-700 text-xs font-semibold">
                      <CheckCircle weight="fill" className="w-4 h-4" aria-hidden="true" />
                      <span>Check-in tersimpan</span>
                    </div>
                  </div>

                  <div className="space-y-2 max-w-xl">
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.015em] text-humind-ink">
                      Terima kasih sudah jujur dengan perasaanmu hari ini.
                    </h2>
                    <p className="text-sm sm:text-base text-humind-neutral-600 leading-relaxed">
                      {activeMoodObj.response}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Link to="/self-care/latihan-napas">
                      <ActionPill tone="cobalt" size="md">
                        Mulai Latihan Napas
                      </ActionPill>
                    </Link>
                    {selectedMood <= 2 && (
                      <Link to="/konseling">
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

        {/* Right 4 Cols: Recent Mood Strip + Private Check-In History */}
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

          <div className="rounded-[26px] bg-humind-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Notebook weight="fill" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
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
                  <UserCircle weight="fill" className="w-3.5 h-3.5 text-humind-cobalt shrink-0" aria-hidden="true" />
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

            {/* Quick Visual Strip of Recent Moods */}
            {recentStripLogs.length > 0 && (
              <div className="rounded-2xl bg-white p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-humind-neutral-500">
                  <span className="inline-flex items-center gap-1 font-semibold text-humind-ink">
                    <CalendarBlank weight="fill" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                    <span>Jejak Mood Terakhir</span>
                  </span>
                  <span className="tabular-nums-clean">{logs.length} catatan</span>
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  {recentStripLogs.map((entry) => {
                    const score = entry.mood_score ?? entry.value ?? 3;
                    return (
                      <div
                        key={entry.id}
                        title={`Skala ${score} · ${entry.label} (${formatMoodDateTime(entry.logged_at)})`}
                        className="flex flex-col items-center gap-1"
                      >
                        <MoodFaceSvg level={score} size={26} />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {visibleLogs.length > 0 ? (
              <div className="divide-y divide-humind-neutral-200/80">
                {visibleLogs.map((entry) => {
                  const score = entry.mood_score ?? entry.value ?? 3;
                  const tags = entry.trigger_tags || entry.tags || [];
                  const noteText = entry.notes || entry.note || '';
                  const completedHabits = [
                    entry.habit_water && 'Air 2L',
                    entry.habit_screen_break && 'Rehat 15m',
                    entry.habit_breathing && 'Napas 60s',
                  ].filter(Boolean);
                  return (
                    <div key={entry.id} className="py-3.5 first:pt-1 last:pb-0 flex items-start gap-3">
                      <div className="shrink-0 mt-0.5">
                        <MoodFaceSvg level={score} size={30} />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-start justify-between gap-2 text-xs">
                          <span className="font-semibold text-humind-ink leading-snug">
                            Skala {score} · {entry.label}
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
          <div className="rounded-[26px] bg-humind-cobalt-deep text-white p-6 space-y-3.5 overflow-hidden">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-humind-lime">
              <Wind weight="fill" className="w-4 h-4" aria-hidden="true" />
              <span>Latihan Napas 60 Detik</span>
            </div>
            <h3 className="font-sans text-lg font-semibold leading-snug text-white">
              Butuh menenangkan napas sejenak?
            </h3>
            <p className="text-xs text-white/80 leading-relaxed">
              Ikuti panduan visual Box Breathing 4–4–4–4, teknik 4–7–8, atau napas lega untuk membantu meredakan ketegangan.
            </p>
            <Link
              to="/self-care/latihan-napas"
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
