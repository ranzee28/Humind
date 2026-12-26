/**
 * Inventori pra-sesi DASS-21 (Depression Anxiety Stress Scales - 21 item).
 * Standar pemetaan subskala & cutoff mengikuti Lovibond & Lovibond (1995) (skor × 2).
 *
 * CATATAN ETIKA (Validasi HIMPSI):
 * - Skor & kategori keparahan DASS-21 MUTLAK hanya ditampilkan di Portal Psikolog.
 * - Sisi klien hanya melihat form pengisian dan konfirmasi bahwa jawaban telah diteruskan.
 * - Pastikan redaksi final adaptasi Bahasa Indonesia dikonfirmasi bersama narasumber/pembimbing.
 */

const DASS21_STORAGE_KEY = 'humind_dass21_submissions_v1';

export const DASS21_SCALE_OPTIONS = [
  { value: 0, short: '0', label: 'Tidak pernah' },
  { value: 1, short: '1', label: 'Kadang-kadang' },
  { value: 2, short: '2', label: 'Cukup sering' },
  { value: 3, short: '3', label: 'Hampir selalu' },
];

export const DASS21_ITEMS = [
  { id: 1, subscale: 'stress', text: 'Saya merasa sulit untuk menenangkan diri.' },
  { id: 2, subscale: 'anxiety', text: 'Saya menyadari mulut saya terasa kering.' },
  { id: 3, subscale: 'depression', text: 'Saya sama sekali tidak dapat merasakan perasaan positif.' },
  {
    id: 4,
    subscale: 'anxiety',
    text: 'Saya mengalami kesulitan bernapas (misalnya napas terlalu cepat atau terengah-engah meski tidak sedang beraktivitas fisik).',
  },
  { id: 5, subscale: 'depression', text: 'Saya merasa sulit untuk menumbuhkan inisiatif dalam melakukan sesuatu.' },
  { id: 6, subscale: 'stress', text: 'Saya cenderung bereaksi berlebihan terhadap suatu situasi.' },
  { id: 7, subscale: 'anxiety', text: 'Saya mengalami gemetar (misalnya pada tangan).' },
  { id: 8, subscale: 'stress', text: 'Saya merasa menghabiskan banyak energi karena rasa cemas.' },
  {
    id: 9,
    subscale: 'anxiety',
    text: 'Saya khawatir dengan situasi di mana saya mungkin panik dan mempermalukan diri sendiri.',
  },
  { id: 10, subscale: 'depression', text: 'Saya merasa tidak ada hal yang dapat saya nantikan di masa depan.' },
  { id: 11, subscale: 'stress', text: 'Saya mendapati diri saya menjadi mudah gelisah.' },
  { id: 12, subscale: 'stress', text: 'Saya merasa sulit untuk bersantai.' },
  { id: 13, subscale: 'depression', text: 'Saya merasa sedih dan tertekan.' },
  {
    id: 14,
    subscale: 'stress',
    text: 'Saya tidak dapat memaklumi hal apa pun yang menghalangi saya menyelesaikan apa yang sedang saya lakukan.',
  },
  { id: 15, subscale: 'anxiety', text: 'Saya merasa hampir panik.' },
  { id: 16, subscale: 'depression', text: 'Saya tidak bisa merasa antusias terhadap hal apa pun.' },
  { id: 17, subscale: 'depression', text: 'Saya merasa diri saya tidak berharga sebagai seseorang.' },
  { id: 18, subscale: 'stress', text: 'Saya merasa agak mudah tersinggung.' },
  {
    id: 19,
    subscale: 'anxiety',
    text: 'Saya menyadari detak jantung saya meski tidak sedang beraktivitas fisik (misalnya jantung berdebar atau terasa melompat).',
  },
  { id: 20, subscale: 'anxiety', text: 'Saya merasa takut tanpa alasan yang jelas.' },
  { id: 21, subscale: 'depression', text: 'Saya merasa hidup ini tidak berarti.' },
];

export const DASS21_SUBSCALE_LABELS = {
  depression: 'Depresi',
  anxiety: 'Kecemasan',
  stress: 'Stres',
};

function classifySeverity(subscale, doubledScore) {
  const cutoffs = {
    depression: [
      { max: 9, label: 'Normal', tone: 'neutral' },
      { max: 13, label: 'Ringan', tone: 'mild' },
      { max: 20, label: 'Sedang', tone: 'moderate' },
      { max: 27, label: 'Berat', tone: 'severe' },
      { max: Infinity, label: 'Sangat Berat', tone: 'extreme' },
    ],
    anxiety: [
      { max: 7, label: 'Normal', tone: 'neutral' },
      { max: 9, label: 'Ringan', tone: 'mild' },
      { max: 14, label: 'Sedang', tone: 'moderate' },
      { max: 19, label: 'Berat', tone: 'severe' },
      { max: Infinity, label: 'Sangat Berat', tone: 'extreme' },
    ],
    stress: [
      { max: 14, label: 'Normal', tone: 'neutral' },
      { max: 18, label: 'Ringan', tone: 'mild' },
      { max: 25, label: 'Sedang', tone: 'moderate' },
      { max: 33, label: 'Berat', tone: 'severe' },
      { max: Infinity, label: 'Sangat Berat', tone: 'extreme' },
    ],
  };

  const table = cutoffs[subscale] || cutoffs.stress;
  return table.find((row) => doubledScore <= row.max) || table[table.length - 1];
}

/**
 * KHUSUS PORTAL PSIKOLOG — jangan dipanggil untuk tampilan sisi klien.
 */
export function computeDass21Scores(answers = {}) {
  const raw = { depression: 0, anxiety: 0, stress: 0 };
  DASS21_ITEMS.forEach((item) => {
    const val = Number(answers[item.id] ?? answers[String(item.id)] ?? 0);
    if (!Number.isNaN(val)) {
      raw[item.subscale] += Math.min(3, Math.max(0, val));
    }
  });

  const depression = raw.depression * 2;
  const anxiety = raw.anxiety * 2;
  const stress = raw.stress * 2;

  return {
    depression: {
      raw: raw.depression,
      score: depression,
      maxScore: 42,
      ...classifySeverity('depression', depression),
    },
    anxiety: {
      raw: raw.anxiety,
      score: anxiety,
      maxScore: 42,
      ...classifySeverity('anxiety', anxiety),
    },
    stress: {
      raw: raw.stress,
      score: stress,
      maxScore: 42,
      ...classifySeverity('stress', stress),
    },
  };
}

function buildSeededPortalSubmissions() {
  // Contoh data pratinjau untuk sesi besok di Portal Psikolog (bukan milik sesi demo klien saat ini)
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return [
    {
      id: 'dass-seed-psy01-03',
      session_id: 'ses-psy-01-03',
      order_number: 'ORD-202612-0155',
      psychologist_id: 'psy-01',
      client_display_name: 'Rafi Mahendra',
      submitted_at: yesterday.toISOString(),
      answers: {
        1: 2, 2: 1, 3: 1, 4: 1, 5: 2, 6: 2, 7: 0,
        8: 2, 9: 2, 10: 1, 11: 2, 12: 2, 13: 1, 14: 1,
        15: 1, 16: 1, 17: 0, 18: 2, 19: 1, 20: 1, 21: 0,
      },
    },
  ];
}

export function loadAllDass21Submissions() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DASS21_STORAGE_KEY);
    if (raw === null) {
      return buildSeededPortalSubmissions();
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getDass21ForClientSession(sessionId) {
  if (!sessionId) return null;
  const all = loadAllDass21Submissions();
  return all.find((item) => item.session_id === sessionId) || null;
}

export function findDass21ForPortalSession(session) {
  if (!session) return null;
  const all = loadAllDass21Submissions();
  const byId = all.find((item) => item.session_id === session.id);
  if (byId) return byId;
  if (session.order_number) {
    return (
      all.find(
        (item) =>
          item.order_number === session.order_number &&
          (!session.psychologist_id || item.psychologist_id === session.psychologist_id)
      ) || null
    );
  }
  return null;
}

export function saveDass21Submission({ session, answers }) {
  const all = loadAllDass21Submissions();
  const nowIso = new Date().toISOString();
  const record = {
    id: `dass-${session.id}`,
    session_id: session.id,
    order_number: session.order_number || '',
    psychologist_id: session.practitioner?.id || session.psychologist_id || '',
    client_display_name: session.client_display_name || 'Kawan Biru',
    submitted_at: nowIso,
    answers,
  };

  const exists = all.some((item) => item.session_id === session.id);
  const next = exists
    ? all.map((item) => (item.session_id === session.id ? record : item))
    : [record, ...all];

  try {
    window.localStorage.setItem(DASS21_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }

  return record;
}
