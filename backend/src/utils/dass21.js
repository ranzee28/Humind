/**
 * Perhitungan resmi DASS-21 (Lovibond & Lovibond, 1995).
 * Skor mentah masing-masing subskala dikali 2 untuk kategori keparahan.
 * PENTING: Skor dan label keparahan DILARANG dikembalikan ke role 'client'.
 */

const DEPRESSION_ITEMS = [3, 5, 10, 13, 16, 17, 21];
const ANXIETY_ITEMS = [2, 4, 7, 9, 15, 19, 20];
const STRESS_ITEMS = [1, 6, 8, 11, 12, 14, 18];

function sumItems(answers, items) {
  return items.reduce((acc, idx) => acc + Number(answers[String(idx)] ?? answers[idx] ?? 0), 0);
}

function depressionSeverity(score) {
  if (score <= 9) return 'Normal';
  if (score <= 13) return 'Ringan';
  if (score <= 20) return 'Sedang';
  if (score <= 27) return 'Berat';
  return 'Sangat Berat';
}

function anxietySeverity(score) {
  if (score <= 7) return 'Normal';
  if (score <= 9) return 'Ringan';
  if (score <= 14) return 'Sedang';
  if (score <= 19) return 'Berat';
  return 'Sangat Berat';
}

function stressSeverity(score) {
  if (score <= 14) return 'Normal';
  if (score <= 18) return 'Ringan';
  if (score <= 25) return 'Sedang';
  if (score <= 33) return 'Berat';
  return 'Sangat Berat';
}

export function computeDass21Scores(answers) {
  const depression_raw = sumItems(answers, DEPRESSION_ITEMS);
  const anxiety_raw = sumItems(answers, ANXIETY_ITEMS);
  const stress_raw = sumItems(answers, STRESS_ITEMS);

  const depression_score = depression_raw * 2;
  const anxiety_score = anxiety_raw * 2;
  const stress_score = stress_raw * 2;

  return {
    depression_raw,
    anxiety_raw,
    stress_raw,
    depression_score,
    anxiety_score,
    stress_score,
    depression_severity: depressionSeverity(depression_score),
    anxiety_severity: anxietySeverity(anxiety_score),
    stress_severity: stressSeverity(stress_score),
  };
}

export function extractClientInitial(displayName) {
  const clean = String(displayName || '').trim();
  if (!clean) return 'K.';
  const firstLetter = clean[0].toUpperCase();
  return `${firstLetter}.`;
}
