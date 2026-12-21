import {
  GraduationCap,
  Brain,
  Compass,
  EyeSlash,
  HeartBreak,
  Wallet,
} from '@phosphor-icons/react';

/**
 * Master seed selaras 100% dengan tabel `specialties` di database_skema.md.
 * Saat API backend/Supabase siap, ganti pemanggilan data lokal dengan fetch ke endpoint specialties.
 */
export const SPECIALTIES = [
  {
    slug: 'burnout-tugas',
    tag: 'TOPIK 01',
    display_name: 'Burnout Tugas & Akademik',
    short_label: 'Burnout & Tugas',
    description:
      'Buntu bab 4, revisi yang terasa tak ada habisnya, atau kehilangan motivasi kuliah yang dulu kamu punya.',
    icon: GraduationCap,
  },
  {
    slug: 'insomnia-overthinking',
    tag: 'TOPIK 02',
    display_name: 'Insomnia & Overthinking',
    short_label: 'Insomnia & Overthinking',
    description:
      'Pikiran terus berputar saat malam hari, susah tidur, atau lelah menghadapi kecemasan sosial.',
    icon: Brain,
  },
  {
    slug: 'krisis-arah-karir',
    tag: 'TOPIK 03',
    display_name: 'Krisis Arah Karir',
    short_label: 'Krisis Arah Karir',
    description:
      'Bingung menentukan arah karier setelah lulus dan tertekan membandingkan pencapaian dengan teman sebaya.',
    icon: Compass,
  },
  {
    slug: 'insecurity-krisis-pd',
    tag: 'TOPIK 04',
    display_name: 'Insecurity & Krisis PD',
    short_label: 'Insecurity & Krisis PD',
    description:
      'Merasa tidak cukup mampu meski sudah berusaha keras, imposter syndrome, dan takut presentasi.',
    icon: EyeSlash,
  },
  {
    slug: 'toxic-circle',
    tag: 'TOPIK 05',
    display_name: 'Toxic Circle & Relasi',
    short_label: 'Toxic Circle & Relasi',
    description:
      'Sulit menetapkan batasan sehat dengan pasangan atau lingkaran pertemanan, hingga memulihkan diri pasca perpisahan.',
    icon: HeartBreak,
  },
  {
    slug: 'kecemasan-finansial',
    tag: 'TOPIK 06',
    display_name: 'Kecemasan Finansial',
    short_label: 'Kecemasan Finansial',
    description:
      'Stres mengatur uang kos, beban menjadi harapan keluarga, atau cemas menghadapi kondisi finansial saat kuliah.',
    icon: Wallet,
  },
];

/**
 * Dummy data berbentuk sama persis dengan tabel `psychologist_profiles` + pivot `specialties`
 * pada database_skema.md, dengan penyajian faktual tanpa rating/ulasan publik
 * (menunggu validasi final Kode Etik Psikologi bersama praktisi / HIMPSI).
 */
export const MOCK_PSYCHOLOGISTS = [
  {
    id: 'psy-01',
    full_name_with_title: 'Nadia Larasati, M.Psi., Psikolog',
    clinical_role: 'Psikolog Klinis',
    sipp_number: 'SIPP 2024-08-1123',
    approach: 'Pendekatan CBT & Mindfulness',
    languages: 'ID / EN',
    bio_summary:
      'Mendampingi mahasiswa tingkat akhir yang menghadapi kebuntuan skripsi, kelelahan akademik, sindrom imposter, dan kecemasan presentasi.',
    avatar_url: '/images/psychologist-session.jpg',
    years_of_experience: 6,
    is_active: true,
    specialty_slugs: ['burnout-tugas', 'insecurity-krisis-pd'],
    methods: ['chat', 'call', 'video'],
    next_slot_label: 'Hari ini, 19:30 WIB',
  },
  {
    id: 'psy-02',
    full_name_with_title: 'Dimas Satria, M.Psi., Psikolog',
    clinical_role: 'Psikolog Klinis',
    sipp_number: 'SIPP 2023-11-0982',
    approach: 'Pendekatan CBT & ACT',
    languages: 'ID',
    bio_summary:
      'Membantu dewasa muda mengurai kebingungan arah karier pascakampus, pola tidur terganggu, dan pikiran berputar di malam hari.',
    avatar_url: '/images/psychologist-dimas.jpg',
    years_of_experience: 5,
    is_active: true,
    specialty_slugs: ['krisis-arah-karir', 'insomnia-overthinking'],
    methods: ['chat', 'video'],
    next_slot_label: 'Besok, 14:00 WIB',
  },
  {
    id: 'psy-03',
    full_name_with_title: 'Aulia Rahma, M.Psi., Psikolog',
    clinical_role: 'Psikolog Klinis',
    sipp_number: 'SIPP 2022-04-0541',
    approach: 'Pendekatan Humanistik & Relasional',
    languages: 'ID',
    bio_summary:
      'Memfasilitasi ruang aman tanpa penghakiman untuk mengeksplorasi batasan relasi sehat, dinamika lingkungan pertemanan, dan tekanan finansial keluarga.',
    avatar_url: '/images/psychologist-aulia.jpg',
    years_of_experience: 8,
    is_active: true,
    specialty_slugs: ['toxic-circle', 'kecemasan-finansial'],
    methods: ['chat', 'call', 'video'],
    next_slot_label: 'Hari ini, 21:00 WIB',
  },
];

/**
 * Konfigurasi paket terstandar selaras dengan tabel `counseling_packages` di database_skema.md.
 * Tarif dipisahkan dari profil psikolog agar harga tetap seragam & ramah mahasiswa.
 * Nilai tarif di bawah adalah estimasi awal sebelum finalisasi model finansial.
 */
export const COUNSELING_DURATION_MINUTES = 50;
export const SLOT_BUFFER_MINUTES = 15;
export const MIN_LEAD_TIME_HOURS = 2;

/**
 * Dummy jadwal rutin mingguan berbentuk sama dengan tabel `psychologist_schedules`
 * pada database_skema.md (`day_of_week`: 1 = Senin .. 7 = Minggu).
 * Setiap slot berdurasi 50 menit dengan jeda buffer minimal 15 menit antar-sesi.
 */
export const MOCK_PSYCHOLOGIST_SCHEDULES = [
  // Nadia Larasati (psy-01): Senin–Sabtu (sore & malam, ramah jadwal kuliah)
  ...[1, 2, 3, 4, 5].flatMap((day) => [
    { id: `sch-01-${day}-1`, psychologist_id: 'psy-01', day_of_week: day, start_time: '14:00', end_time: '14:50', is_active: true },
    { id: `sch-01-${day}-2`, psychologist_id: 'psy-01', day_of_week: day, start_time: '16:00', end_time: '16:50', is_active: true },
    { id: `sch-01-${day}-3`, psychologist_id: 'psy-01', day_of_week: day, start_time: '19:30', end_time: '20:20', is_active: true },
  ]),
  { id: 'sch-01-6-1', psychologist_id: 'psy-01', day_of_week: 6, start_time: '10:00', end_time: '10:50', is_active: true },
  { id: 'sch-01-6-2', psychologist_id: 'psy-01', day_of_week: 6, start_time: '13:30', end_time: '14:20', is_active: true },

  // Dimas Satria (psy-02): Selasa–Minggu (siang & malam)
  ...[2, 3, 4, 5, 6].flatMap((day) => [
    { id: `sch-02-${day}-1`, psychologist_id: 'psy-02', day_of_week: day, start_time: '13:00', end_time: '13:50', is_active: true },
    { id: `sch-02-${day}-2`, psychologist_id: 'psy-02', day_of_week: day, start_time: '15:15', end_time: '16:05', is_active: true },
    { id: `sch-02-${day}-3`, psychologist_id: 'psy-02', day_of_week: day, start_time: '20:00', end_time: '20:50', is_active: true },
  ]),
  { id: 'sch-02-7-1', psychologist_id: 'psy-02', day_of_week: 7, start_time: '16:00', end_time: '16:50', is_active: true },
  { id: 'sch-02-7-2', psychologist_id: 'psy-02', day_of_week: 7, start_time: '19:00', end_time: '19:50', is_active: true },

  // Aulia Rahma (psy-03): Senin–Jumat & Minggu (pagi & malam)
  ...[1, 2, 3, 4, 5].flatMap((day) => [
    { id: `sch-03-${day}-1`, psychologist_id: 'psy-03', day_of_week: day, start_time: '10:00', end_time: '10:50', is_active: true },
    { id: `sch-03-${day}-2`, psychologist_id: 'psy-03', day_of_week: day, start_time: '18:30', end_time: '19:20', is_active: true },
    { id: `sch-03-${day}-3`, psychologist_id: 'psy-03', day_of_week: day, start_time: '20:00', end_time: '20:50', is_active: true },
  ]),
  { id: 'sch-03-7-1', psychologist_id: 'psy-03', day_of_week: 7, start_time: '10:30', end_time: '11:20', is_active: true },
  { id: 'sch-03-7-2', psychologist_id: 'psy-03', day_of_week: 7, start_time: '14:00', end_time: '14:50', is_active: true },
];

// Contoh slot yang sudah terisi (simulasi UNIQUE psychologist_id + scheduled_date + start_time)
const MOCK_BOOKED_SLOT_RULES = [
  { psychologist_id: 'psy-01', day_offset: 1, start_time: '16:00' },
  { psychologist_id: 'psy-02', day_offset: 2, start_time: '13:00' },
  { psychologist_id: 'psy-03', day_offset: 1, start_time: '18:30' },
];

const SHORT_DAY_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const FULL_DAY_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const SHORT_MONTH_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatSlotTime(timeStr) {
  return timeStr.replace(':', '.');
}

export function getUpcomingDates(count = 7, now = new Date()) {
  const dates = [];
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 0; i < count; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const jsDay = d.getDay(); // 0=Sun..6=Sat
    const dayOfWeek = jsDay === 0 ? 7 : jsDay; // 1=Mon..7=Sun (matches DB schema)
    const relativeLabel = i === 0 ? 'Hari ini' : i === 1 ? 'Besok' : SHORT_DAY_ID[jsDay];
    dates.push({
      isoDate: toIsoDate(d),
      dayOffset: i,
      dayOfWeek,
      shortDay: SHORT_DAY_ID[jsDay],
      fullDay: FULL_DAY_ID[jsDay],
      dateNumber: d.getDate(),
      monthShort: SHORT_MONTH_ID[d.getMonth()],
      relativeLabel,
      fullLabel: `${FULL_DAY_ID[jsDay]}, ${d.getDate()} ${SHORT_MONTH_ID[d.getMonth()]} ${d.getFullYear()}`,
    });
  }
  return dates;
}

export function getSlotsForPsychologistOnDate(psychologistId, dateItem, now = new Date()) {
  const leadLimitMs = now.getTime() + MIN_LEAD_TIME_HOURS * 60 * 60 * 1000;
  return MOCK_PSYCHOLOGIST_SCHEDULES.filter(
    (s) =>
      s.psychologist_id === psychologistId &&
      s.day_of_week === dateItem.dayOfWeek &&
      s.is_active
  )
    .sort((a, b) => a.start_time.localeCompare(b.start_time))
    .map((slot) => {
      const [hours, minutes] = slot.start_time.split(':').map(Number);
      const [year, month, day] = dateItem.isoDate.split('-').map(Number);
      const slotStartDate = new Date(year, month - 1, day, hours, minutes, 0, 0);

      const isBooked = MOCK_BOOKED_SLOT_RULES.some(
        (rule) =>
          rule.psychologist_id === psychologistId &&
          rule.day_offset === dateItem.dayOffset &&
          rule.start_time === slot.start_time
      );
      const isTooSoon = slotStartDate.getTime() < leadLimitMs;

      let status = 'available';
      if (isBooked) status = 'booked';
      else if (isTooSoon) status = 'lead_time';

      return {
        ...slot,
        status,
        range_label: `${formatSlotTime(slot.start_time)} - ${formatSlotTime(slot.end_time)}`,
      };
    });
}

export function getNextAvailableSlotLabel(psychologistId, now = new Date()) {
  const dates = getUpcomingDates(7, now);
  for (const dateItem of dates) {
    const firstOpen = getSlotsForPsychologistOnDate(psychologistId, dateItem, now).find(
      (s) => s.status === 'available'
    );
    if (firstOpen) {
      return `${dateItem.relativeLabel}, ${firstOpen.start_time} WIB`;
    }
  }
  return 'Lihat jadwal tersedia';
}

export const COUNSELING_METHOD_PRICING = {
  chat: {
    base_price_idr: 50000,
    label: 'Chat',
    full_label: 'Chat Teks Real-Time',
    desc: 'Cocok untuk mulai cerita dengan tenang tanpa kamera.',
  },
  call: {
    base_price_idr: 80000,
    label: 'Voice',
    full_label: 'Voice Call',
    desc: 'Intonasi lebih hangat, tetap nyaman tanpa menyalakan kamera.',
  },
  video: {
    base_price_idr: 100000,
    label: 'Video',
    full_label: 'Video Call',
    desc: 'Tatap muka virtual untuk koneksi empati lebih dekat.',
  },
};

export const COUNSELING_BUNDLE_OPTIONS = [
  { session_count: 1, discount_percentage: 0, label: '1 Sesi', helper: 'Coba sekali' },
  { session_count: 2, discount_percentage: 10, label: '2 Sesi', helper: 'Hemat 10%' },
  { session_count: 4, discount_percentage: 20, label: '4 Sesi', helper: 'Hemat 20%' },
];

export const COUNSELING_PACKAGES = Object.entries(COUNSELING_METHOD_PRICING).flatMap(
  ([method, meta]) =>
    COUNSELING_BUNDLE_OPTIONS.map((bundle) => {
      const original_price_idr = meta.base_price_idr * bundle.session_count;
      const discount_amount_idr = Math.round(
        (original_price_idr * bundle.discount_percentage) / 100
      );
      const final_price_idr = original_price_idr - discount_amount_idr;
      return {
        id: `pkg-${method}-${bundle.session_count}`,
        counseling_method: method,
        session_count: bundle.session_count,
        duration_minutes: COUNSELING_DURATION_MINUTES,
        original_price_idr,
        discount_percentage: bundle.discount_percentage,
        discount_amount_idr,
        final_price_idr,
        price_per_session_idr: Math.round(final_price_idr / bundle.session_count),
        is_active: true,
      };
    })
);

export function calculatePackagePrice(method, sessionCount = 1) {
  const pkg =
    COUNSELING_PACKAGES.find(
      (item) =>
        item.counseling_method === method && item.session_count === sessionCount
    ) ||
    COUNSELING_PACKAGES.find(
      (item) => item.counseling_method === 'chat' && item.session_count === 1
    );
  return pkg;
}

export function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
