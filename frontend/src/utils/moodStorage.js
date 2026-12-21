/**
 * Penyimpanan Daily Mood Tracker yang terpisah per akun login.
 * - Tamu (belum login): key global `humind_mood_logs_v1`
 * - Pengguna login: key terisolasi `humind_mood_logs_v1_user_<userId>`
 *
 * Struktur entri selaras dengan tabel `mood_logs` pada `database_skema.md`
 * (tetap menyimpan field `value` & `label` untuk kompatibilitas mundur).
 */

export const GUEST_MOOD_STORAGE_KEY = 'humind_mood_logs_v1';
const USER_MOOD_PREFIX = 'humind_mood_logs_v1_user_';
export const MAX_MOOD_LOGS = 30;

export const MOOD_LABELS = {
  1: 'Sangat Berat / Burnout',
  2: 'Lelah / Cemas',
  3: 'Netral / Biasa Saja',
  4: 'Cukup Tenang & Baik',
  5: 'Penuh Energi & Ringan',
};

export const MOOD_SHORT_LABELS = {
  1: 'Berat',
  2: 'Lelah',
  3: 'Netral',
  4: 'Baik',
  5: 'Segar',
};

export function getMoodStorageKey(user) {
  if (user?.id) {
    return `${USER_MOOD_PREFIX}${user.id}`;
  }
  return GUEST_MOOD_STORAGE_KEY;
}

function formatLogTime(isoDate) {
  try {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function formatMoodDateTime(isoDate) {
  if (!isoDate) return '-';
  try {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return isoDate;
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      d.getFullYear() === yesterday.getFullYear() &&
      d.getMonth() === yesterday.getMonth() &&
      d.getDate() === yesterday.getDate();

    const time = formatLogTime(isoDate);
    if (sameDay) return `Hari ini · ${time}`;
    if (isYesterday) return `Kemarin · ${time}`;

    const dateLabel = new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    }).format(d);
    return `${dateLabel} · ${time}`;
  } catch {
    return isoDate;
  }
}

export function normalizeMoodLog(raw) {
  const score = Math.min(5, Math.max(1, Number(raw?.mood_score ?? raw?.value ?? 3)));
  const loggedAt = raw?.logged_at || raw?.isoDate || new Date().toISOString();
  const tags = Array.isArray(raw?.trigger_tags)
    ? raw.trigger_tags
    : Array.isArray(raw?.tags)
      ? raw.tags
      : [];
  const noteText = typeof raw?.notes === 'string' ? raw.notes : typeof raw?.note === 'string' ? raw.note : '';

  return {
    id: raw?.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    user_id: raw?.user_id || null,
    mood_score: score,
    value: score,
    label: raw?.label || MOOD_LABELS[score] || 'Netral / Biasa Saja',
    trigger_tags: tags.slice(0, 3),
    tags: tags.slice(0, 3),
    habit_water: Boolean(raw?.habit_water),
    habit_screen_break: Boolean(raw?.habit_screen_break),
    habit_breathing: Boolean(raw?.habit_breathing),
    notes: noteText,
    note: noteText,
    logged_at: loggedAt,
    createdAt: raw?.createdAt || formatLogTime(loggedAt),
  };
}

function buildDemoUserMoodSeed(userId) {
  const daysAgo = (days, hour, minute) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };

  return [
    {
      id: 'mood-demo-1',
      user_id: userId,
      mood_score: 3,
      trigger_tags: ['Bimbingan Skripsi', 'Kurang Tidur'],
      habit_water: true,
      habit_screen_break: false,
      habit_breathing: true,
      notes: 'Revisi bab 3 masih numpuk, tapi latihan napas 60 detik tadi bikin pikiran agak lebih tenang.',
      logged_at: daysAgo(0, 9, 15),
    },
    {
      id: 'mood-demo-2',
      user_id: userId,
      mood_score: 2,
      trigger_tags: ['Overthinking Masa Depan', 'Tugas & Ujian'],
      habit_water: false,
      habit_screen_break: false,
      habit_breathing: true,
      notes: 'Susah tidur semalam karena kepikiran deadline minggu ini.',
      logged_at: daysAgo(1, 22, 40),
    },
    {
      id: 'mood-demo-3',
      user_id: userId,
      mood_score: 4,
      trigger_tags: ['Hubungan Pertemanan'],
      habit_water: true,
      habit_screen_break: true,
      habit_breathing: true,
      notes: 'Habis ngobrol santai sama teman dekat, beban terasa jauh lebih ringan.',
      logged_at: daysAgo(3, 17, 10),
    },
    {
      id: 'mood-demo-4',
      user_id: userId,
      mood_score: 3,
      trigger_tags: ['Kondisi Finansial'],
      habit_water: true,
      habit_screen_break: true,
      habit_breathing: false,
      notes: 'Mulai catat pengeluaran bulanan biar tidak terlalu cemas di akhir bulan.',
      logged_at: daysAgo(5, 13, 25),
    },
  ].map(normalizeMoodLog);
}

export function loadMoodLogs(user) {
  const key = getMoodStorageKey(user);
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(normalizeMoodLog) : [];
    }
    if (user?.id === 'usr-demo') {
      const seeded = buildDemoUserMoodSeed(user.id);
      localStorage.setItem(key, JSON.stringify(seeded));
      return seeded;
    }
    return [];
  } catch {
    return [];
  }
}

export function saveMoodLogs(user, logs) {
  const key = getMoodStorageKey(user);
  try {
    const clean = (Array.isArray(logs) ? logs : [])
      .map((item) => normalizeMoodLog({ ...item, user_id: user?.id || null }))
      .slice(0, MAX_MOOD_LOGS);
    localStorage.setItem(key, JSON.stringify(clean));
    return clean;
  } catch {
    return Array.isArray(logs) ? logs : [];
  }
}

export function clearMoodLogs(user) {
  const key = getMoodStorageKey(user);
  try {
    localStorage.setItem(key, JSON.stringify([]));
  } catch {
    // Ignore storage quota errors
  }
}

export function getGuestMoodLogs() {
  try {
    const raw = localStorage.getItem(GUEST_MOOD_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizeMoodLog) : [];
  } catch {
    return [];
  }
}

export function clearGuestMoodLogs() {
  try {
    localStorage.removeItem(GUEST_MOOD_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function mergeGuestMoodLogsIntoUser(user) {
  if (!user?.id) return [];
  const guestLogs = getGuestMoodLogs();
  const userLogs = loadMoodLogs(user);
  if (guestLogs.length === 0) return userLogs;

  const existingIds = new Set(userLogs.map((l) => String(l.id)));
  const migrated = guestLogs
    .filter((l) => !existingIds.has(String(l.id)))
    .map((l) => normalizeMoodLog({ ...l, user_id: user.id }));

  const combined = [...migrated, ...userLogs]
    .sort((a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime())
    .slice(0, MAX_MOOD_LOGS);

  saveMoodLogs(user, combined);
  clearGuestMoodLogs();
  return combined;
}

export function computeMoodStats(logs) {
  if (!Array.isArray(logs) || logs.length === 0) {
    return {
      total: 0,
      averageScore: 0,
      topTriggers: [],
      habits: { water: 0, screenBreak: 0, breathing: 0 },
      distribution: [1, 2, 3, 4, 5].map((score) => ({ score, count: 0 })),
    };
  }

  let scoreSum = 0;
  const triggerCounts = {};
  const distributionCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const habits = { water: 0, screenBreak: 0, breathing: 0 };

  for (const log of logs) {
    const score = Math.min(5, Math.max(1, Number(log.mood_score ?? log.value ?? 3)));
    scoreSum += score;
    distributionCounts[score] = (distributionCounts[score] || 0) + 1;

    const tags = log.trigger_tags || log.tags || [];
    for (const tag of tags) {
      triggerCounts[tag] = (triggerCounts[tag] || 0) + 1;
    }

    if (log.habit_water) habits.water += 1;
    if (log.habit_screen_break) habits.screenBreak += 1;
    if (log.habit_breathing) habits.breathing += 1;
  }

  const topTriggers = Object.entries(triggerCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([label, count]) => ({ label, count }));

  return {
    total: logs.length,
    averageScore: Number((scoreSum / logs.length).toFixed(1)),
    topTriggers,
    habits,
    distribution: [1, 2, 3, 4, 5].map((score) => ({
      score,
      count: distributionCounts[score] || 0,
    })),
  };
}
