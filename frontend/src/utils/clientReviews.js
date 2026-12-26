/**
 * Penyimpanan ulasan klien per sesi (simulasi frontend via localStorage).
 * Struktur diselaraskan dengan `MOCK_PRACTITIONER_REVIEWS` di `src/data/specialties.js`
 * sehingga ulasan baru/edit dari halaman Jadwal Saya langsung tampil di profil praktisi.
 */

export const CLIENT_REVIEWS_KEY = 'humind_client_reviews_v1';

function buildSeededDemoReviews() {
  const updatedDate = new Date();
  updatedDate.setDate(updatedDate.getDate() - 28);
  const isoDay = updatedDate.toISOString().slice(0, 10);

  return [
    {
      id: 'rev-demo-ses-02',
      session_id: 'ses-demo-done-02',
      practitioner_id: 'psy-02',
      user_id: 'usr-demo',
      client_initial: 'K.',
      rating: 5,
      session_method: 'chat',
      comment:
        'Obrolannya enak banget dan bikin overthinking malam saya jauh lebih tenang. Saran batas layar sebelum tidur juga gampang langsung dicoba.',
      created_at: isoDay,
      updated_at: isoDay,
    },
  ];
}

export function getClientInitial(name = '') {
  const clean = String(name || '').trim();
  if (!clean) return 'K.';
  return `${clean.charAt(0).toUpperCase()}.`;
}

export function loadAllClientReviews() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CLIENT_REVIEWS_KEY);
    if (raw === null) {
      return buildSeededDemoReviews();
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getClientReviewForSession(reviews, sessionId) {
  if (!Array.isArray(reviews) || !sessionId) return null;
  return reviews.find((r) => r.session_id === sessionId) || null;
}

export function saveClientReview({ session, user, rating, comment }) {
  const all = loadAllClientReviews();
  const nowIso = new Date().toISOString();
  const today = nowIso.slice(0, 10);
  const cleanComment = String(comment || '').trim();
  const safeRating = Math.min(5, Math.max(1, Number(rating) || 5));

  const existingIndex = all.findIndex((r) => r.session_id === session.id);
  const clientInitial = getClientInitial(
    session.client_display_name || user?.alias || user?.fullName
  );

  let next;
  let savedRecord;

  if (existingIndex >= 0) {
    savedRecord = {
      ...all[existingIndex],
      rating: safeRating,
      comment: cleanComment,
      client_initial: clientInitial,
      updated_at: nowIso,
    };
    next = all.map((item, idx) => (idx === existingIndex ? savedRecord : item));
  } else {
    savedRecord = {
      id: `rev-client-${session.id}`,
      session_id: session.id,
      practitioner_id: session.practitioner?.id,
      user_id: user?.id || 'usr-demo',
      client_initial: clientInitial,
      rating: safeRating,
      session_method: session.counseling_method || 'chat',
      comment: cleanComment,
      created_at: today,
      updated_at: nowIso,
    };
    next = [savedRecord, ...all];
  }

  try {
    window.localStorage.setItem(CLIENT_REVIEWS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }

  return { saved: savedRecord, reviews: next };
}
