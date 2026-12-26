/**
 * Data mock sesi & rangkuman pasca-sesi khusus akun demo klien (`usr-demo`).
 * Struktur field diselaraskan dengan response `listMySessions` di backend
 * (`counseling_sessions` + nested `session_summaries`) agar mudah diganti API asli.
 */

function toLocalIsoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildDemoSessions() {
  const threeDaysAhead = toLocalIsoDate(3);
  const fiveDaysAgo = toLocalIsoDate(-5);
  const twentyNineDaysAgo = toLocalIsoDate(-29);

  return [
    {
      id: 'ses-demo-upcoming-01',
      order_id: 'ord-demo-01',
      order_number: 'ORD-202612-0142',
      session_number: 2,
      total_sessions: 2,
      scheduled_date: threeDaysAhead,
      start_time: '19:00',
      end_time: '19:50',
      duration_minutes: 50,
      counseling_method: 'video',
      identity_mode: 'anonymous',
      client_display_name: 'Kawan Biru',
      session_status: 'scheduled',
      practitioner: {
        id: 'psy-01',
        slug: 'nadia-larasati',
        provider_type: 'psychologist',
        full_name_with_title: 'Nadia Larasati, M.Psi., Psikolog',
        avatar_url: '/images/psychologist-session.jpg',
      },
      session_summary: null,
    },
    {
      id: 'ses-demo-done-01',
      order_id: 'ord-demo-01',
      order_number: 'ORD-202612-0142',
      session_number: 1,
      total_sessions: 2,
      scheduled_date: fiveDaysAgo,
      start_time: '19:00',
      end_time: '19:50',
      duration_minutes: 50,
      counseling_method: 'video',
      identity_mode: 'anonymous',
      client_display_name: 'Kawan Biru',
      session_status: 'completed',
      practitioner: {
        id: 'psy-01',
        slug: 'nadia-larasati',
        provider_type: 'psychologist',
        full_name_with_title: 'Nadia Larasati, M.Psi., Psikolog',
        avatar_url: '/images/psychologist-session.jpg',
      },
      session_summary: {
        id: 'sum-demo-01',
        key_takeaways:
          'Kamu mulai bisa membedakan antara standar perfeksionisme tugas akhir dengan kapasitas energi harian yang realistis. Kebiasaan menunda biasanya muncul saat melihat bagian metodologi sebagai satu beban besar sekaligus.',
        action_plan:
          'Pecah target revisi menjadi blok kecil berdurasi 25 menit sebanyak 2 blok per hari. Saat sedang menulis, matikan notifikasi grup kelas agar fokus tetap terjaga.',
        coping_homework:
          'Coba latihan napas 60 detik sebelum membuka dokumen skripsi, lalu tulis 1 hal kecil yang berhasil kamu selesaikan di Daily Mood Tracker setiap malam.',
        recommended_follow_up: true,
        updated_at: `${fiveDaysAgo}T20:14:00+07:00`,
      },
    },
    {
      id: 'ses-demo-done-02',
      order_id: 'ord-demo-02',
      order_number: 'ORD-202611-0089',
      session_number: 1,
      total_sessions: 1,
      scheduled_date: twentyNineDaysAgo,
      start_time: '14:00',
      end_time: '14:50',
      duration_minutes: 50,
      counseling_method: 'chat',
      identity_mode: 'anonymous',
      client_display_name: 'Kawan Biru',
      session_status: 'completed',
      practitioner: {
        id: 'psy-02',
        slug: 'dimas-satria',
        provider_type: 'psychologist',
        full_name_with_title: 'Dimas Satria, M.Psi., Psikolog',
        avatar_url: '/images/psychologist-dimas.jpg',
      },
      session_summary: {
        id: 'sum-demo-02',
        key_takeaways:
          'Pikiran berputar (overthinking) paling sering meningkat di malam hari antara pukul 23.00–02.00, terutama setelah melihat perkembangan teman di media sosial.',
        action_plan:
          'Terapkan batas layar 30 menit sebelum tidur dan sisihkan 5 menit di malam hari untuk menulis isi pikiran maksimal 5 baris di catatan pribadi agar otak tidak terus mengulangnya.',
        coping_homework:
          'Saat pikiran mulai terasa ramai menjelang tidur, alihkan ke latihan napas 4-4-4-4 selama satu menit sebelum kembali berbaring.',
        recommended_follow_up: false,
        updated_at: `${twentyNineDaysAgo}T15:08:00+07:00`,
      },
    },
  ];
}

const USER_SESSIONS_PREFIX = 'humind_client_sessions_v1_user_';

export function getSessionsStorageKey(user) {
  return user?.id ? `${USER_SESSIONS_PREFIX}${user.id}` : null;
}

export function loadClientSessions(user) {
  const key = getSessionsStorageKey(user);
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
    if (user.id === 'usr-demo') {
      const seeded = buildDemoSessions();
      localStorage.setItem(key, JSON.stringify(seeded));
      return seeded;
    }
    return [];
  } catch {
    return user.id === 'usr-demo' ? buildDemoSessions() : [];
  }
}

export function saveClientSession(user, sessionRecord) {
  const key = getSessionsStorageKey(user);
  if (!key || !sessionRecord) return [];
  try {
    const existing = loadClientSessions(user);
    const next = [sessionRecord, ...existing];
    localStorage.setItem(key, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function formatSessionDate(isoDate) {
  if (!isoDate) return '-';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function formatSessionTimestamp(isoDateTime) {
  if (!isoDateTime) return '-';
  const parsed = new Date(isoDateTime);
  if (Number.isNaN(parsed.getTime())) return isoDateTime;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}
