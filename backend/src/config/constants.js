export const ROLES = Object.freeze({
  CLIENT: 'client',
  PSYCHOLOGIST: 'psychologist',
  ADMIN: 'admin',
});

export const PAYMENT_METHODS = Object.freeze([
  'QRIS',
  'VA_BCA',
  'VA_MANDIRI',
  'VA_BRI',
  'VA_BNI',
]);

export const COUNSELING_METHODS = Object.freeze(['chat', 'call', 'video']);

export const SUPPORT_TICKET_TOPICS = Object.freeze([
  'sipp',
  'emergency_reschedule',
  'technical',
  'payout',
  'other',
]);

export const SUPPORT_TICKET_TOPIC_LABELS = Object.freeze({
  sipp: 'Pembaruan SIPP / Gelar',
  emergency_reschedule: 'Izin / Reschedule Darurat',
  technical: 'Kendala Teknis Ruang Sesi',
  payout: 'Bagi Hasil & Pencairan',
  other: 'Lainnya',
});

export const CALM_ALIAS_SUGGESTIONS = Object.freeze([
  'Kawan Biru',
  'Pelajar Rehat',
  'Awan Tenang',
  'Senja Teduh',
  'Langit Pagi',
  'Daun Muda',
  'Bintang Utara',
  'Rintik Hujan',
]);

export const EMERGENCY_HOTLINES = Object.freeze([
  { name: 'SEJIWA (Kemenkes RI)', number: '119 ext 8', note: '24 jam · Bebas pulsa' },
  { name: 'LISA Suicide Prevention Helpline', number: '0811-3815-472', note: '24/7 · Bahasa ID & EN' },
  { name: 'Yayasan Pulih', number: '0811-8436-633', note: 'Layanan dukungan psikologis' },
  { name: 'Kedaruratan Nasional', number: '112', note: 'Darurat medis & IGD terdekat' },
]);

export const CRISIS_CARD_MESSAGE =
  'Kartu Rujukan Krisis Darurat (SEJIWA 119 ext 8, LISA 0811-3815-472, Yayasan Pulih 0811-8436-633, Darurat 112) telah dikirim dan disematkan di layar klien.';

// Daftar kata terlarang untuk alias anonim (disamakan dengan AuthContext.jsx frontend)
export const BLOCKED_ALIAS_KEYWORDS = Object.freeze([
  'anjing',
  'bangsat',
  'bajingan',
  'kontol',
  'memek',
  'ngentot',
  'tolol',
  'goblok',
  'bodoh',
  'babi',
  'jancok',
  'asu',
  'tai',
  'fuck',
  'shit',
  'bitch',
  'nazi',
  'teroris',
  'bunuh',
  'sara',
]);

export const WIB_OFFSET_HOURS = 7;
export const CLIENT_CANCEL_MIN_HOURS = 6;
