import {
  GraduationCap,
  Brain,
  Compass,
  EyeSlash,
  HeartBreak,
  Wallet,
} from '@phosphor-icons/react';
import { loadAllClientReviews } from '../utils/clientReviews';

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
 * 8 pendekatan terapi/konseling baku untuk multi-select profil praktisi (maks. 3 pilihan)
 * beserta penjelasan ramah awam untuk popup info klien.
 */
export const MAX_PRACTITIONER_APPROACHES = 3;

export const PSYCHOLOGY_APPROACHES = [
  {
    slug: 'cbt',
    short_label: 'CBT',
    full_name: 'Cognitive Behavioral Therapy',
    summary:
      'Membantumu mengenali pola pikir yang sering bikin cemas atau menyalahkan diri sendiri, lalu pelan-pelan melatih cara berpikir dan kebiasaan yang lebih sehat.',
    best_for: 'Overthinking, cemas, stres kuliah, susah tidur, atau perasaan murung.',
  },
  {
    slug: 'act',
    short_label: 'ACT',
    full_name: 'Acceptance & Commitment Therapy',
    summary:
      'Mengajakmu menerima perasaan tidak nyaman tanpa terus melawannya, sambil tetap melangkah melakukan hal-hal yang paling penting dalam hidupmu.',
    best_for: 'Krisis arah hidup atau karier, burnout, dan pikiran cemas berulang.',
  },
  {
    slug: 'mindfulness',
    short_label: 'Mindfulness-Based',
    full_name: 'MBSR / MBCT',
    summary:
      'Melatih kesadaran penuh pada momen saat ini lewat napas dan refleksi tenang, supaya pikiran tidak terus terseret kekhawatiran masa lalu atau masa depan.',
    best_for: 'Stres berat, kelelahan emosional, susah tidur, dan rasa panik.',
  },
  {
    slug: 'humanistik',
    short_label: 'Humanistik',
    full_name: 'Person-Centered',
    summary:
      'Memberi ruang aman penuh empati tanpa menghakimi, agar kamu bebas bercerita dan menemukan kekuatan serta jawaban terbaik dari dalam dirimu sendiri.',
    best_for: 'Rasa kurang percaya diri, pencarian jati diri, kesepian, dan relasi.',
  },
  {
    slug: 'psikodinamika',
    short_label: 'Psikodinamika',
    full_name: 'Pendekatan Akar Masalah',
    summary:
      'Membantumu memahami bagaimana pengalaman masa lalu dan pola hubungan sejak dulu ikut memengaruhi perasaan serta reaksimu hari ini.',
    best_for: 'Luka lama, pola hubungan yang terus berulang, atau konflik keluarga dalam.',
  },
  {
    slug: 'dbt',
    short_label: 'DBT',
    full_name: 'Dialectical Behavior Therapy',
    summary:
      'Mengajarkan cara praktis untuk meredakan emosi yang sedang memuncak sekaligus tetap bisa menerima diri sendiri saat situasi terasa berat.',
    best_for: 'Emosi naik-turun drastis, stres intens, atau sulit menahan dorongan sesaat.',
  },
  {
    slug: 'relasional',
    short_label: 'Relasional',
    full_name: 'Interpersonal Therapy (IPT)',
    summary:
      'Berfokus pada cara berkomunikasi, memahami peran dalam hubungan, dan membangun batasan sehat dengan pasangan, teman, maupun keluarga.',
    best_for: 'Toxic circle, konflik pasangan atau keluarga, perpisahan, dan kesepian.',
  },
  {
    slug: 'eklektik',
    short_label: 'Eklektik / Integratif',
    full_name: 'Gabungan Berbagai Pendekatan',
    summary:
      'Menggabungkan beberapa pendekatan di atas secara fleksibel dan disesuaikan dengan cerita serta kenyamananmu — tidak kaku pada satu metode saja.',
    best_for: 'Masalah campuran atau ketika kamu baru pertama kali mencoba konseling.',
  },
];

export const COUNSELOR_APPROACHES = [
  {
    slug: 'sfbc',
    short_label: 'SFBC',
    full_name: 'Solution-Focused Brief Counseling',
    summary:
      'Langsung fokus pada tujuan dan langkah kecil yang bisa kamu coba secepatnya (action plan).',
    best_for: 'Tugas/skripsi buntu, manajemen waktu, dan kebingungan ringan.',
  },
  {
    slug: 'mi',
    short_label: 'Motivational Interviewing (MI)',
    full_name: 'Penggalian Motivasi Intrinsik',
    summary:
      'Membantumu yang sedang ragu atau bimbang menemukan motivasi dari dalam diri sendiri.',
    best_for: 'Prokrastinasi, kebingungan karier, dan perubahan kebiasaan.',
  },
  {
    slug: 'cbt-ringan',
    short_label: 'CBT Ringan / Psikoedukasi',
    full_name: 'Pengaturan Diri Sederhana',
    summary:
      'Membantumu memahami stres harian serta melatih teknik pengaturan diri yang sederhana.',
    best_for: 'Adaptasi kampus dan stres akademik ringan.',
  },
  {
    slug: 'konseling-karier',
    short_label: 'Konseling Karier / Reflektif',
    full_name: 'Pemetaan Minat & Arah',
    summary:
      'Memetakan minat, kekuatan diri, dan pilihan langkah kuliah maupun pascakampus.',
    best_for: 'Bingung jurusan, magang, dan quarter-life crisis.',
  },
];

export function formatApproachesLabel(approachSlugs = [], customApproach = '', fallback = '') {
  const labels = [];
  const allApproaches = [...PSYCHOLOGY_APPROACHES, ...COUNSELOR_APPROACHES];
  if (Array.isArray(approachSlugs)) {
    approachSlugs.forEach((slug) => {
      if (slug === 'lainnya') return;
      const matched = allApproaches.find((a) => a.slug === slug);
      if (matched) labels.push(matched.short_label);
    });
  }
  const cleanCustom = String(customApproach || '').trim();
  if (cleanCustom) labels.push(cleanCustom);
  if (labels.length > 0) return labels.join(' · ');
  return fallback || '';
}

/**
 * Bidang spesialisasi/peminatan profesi psikologi (berbeda dari tag topik keluhan mahasiswa).
 * Digunakan untuk pemetaan kompetensi sesuai Kode Etik Psikologi & validasi HIMPSI.
 */
export const PRACTICE_SPECIALIZATIONS = [
  {
    slug: 'klinis-dewasa',
    label: 'Psikologi Klinis Dewasa',
    short_label: 'Klinis Dewasa',
    description: 'Asesmen, intervensi psikologis, dan formulasi klinis bagi dewasa muda/mahasiswa.',
  },
  {
    slug: 'pendidikan',
    label: 'Psikologi Pendidikan',
    short_label: 'Pendidikan',
    description: 'Hambatan belajar, motivasi akademik, adaptasi kampus, dan perencanaan studi.',
  },
  {
    slug: 'industri-organisasi',
    label: 'Industri & Organisasi',
    short_label: 'Industri & Org.',
    description: 'Kesiapan karier, pengembangan diri kerja, dan stres lingkungan organisasi.',
  },
];

/**
 * Dummy data berbentuk sama persis dengan tabel `psychologist_profiles` + pivot `specialties`
 * pada database_skema.md, dengan penyajian faktual tanpa rating/ulasan publik
 * (menunggu validasi final Kode Etik Psikologi bersama praktisi / HIMPSI / IPK Indonesia).
 *
 * Catatan: nomor izin & profil di bawah adalah data pratinjau/dummy sebelum verifikasi akhir.
 */
export const MOCK_PSYCHOLOGISTS = [
  {
    id: 'psy-01',
    slug: 'nadia-larasati',
    short_name: 'Nadia',
    provider_type: 'psychologist',
    is_clinical: true,
    full_name_with_title: 'Nadia Larasati, M.Psi., Psikolog',
    clinical_role: 'Psikolog',
    organization: 'Psikolog',
    license_type: 'SIPPK',
    license_number: '2024081123',
    str_number: '20240811-2024-1123',
    license_display: 'SIPPK: 2024081123 / STR: 20240811-2024-1123',
    sipp_number: 'SIPPK: 2024081123',
    verification_url: null,
    verification_label: 'Verifikasi Internal & Izin Resmi Humind',
    education: 'S2 Magister Profesi Psikologi',
    education_history: [
      'S2 Magister Profesi Psikologi, Universitas Gadjah Mada',
      'S1 Psikologi, Universitas Diponegoro',
    ],
    specialization_slug: 'klinis-dewasa',
    specialization_label: 'Psikologi Klinis Dewasa',
    scope_summary:
      'Melakukan asesmen dan pendampingan psikologis sesuai kompetensi dan kewenangan izin resmi yang berlaku. Tidak meresepkan obat.',
    approach: 'CBT · Mindfulness-Based',
    approach_slugs: ['cbt', 'mindfulness'],
    approach_custom: '',
    languages: 'ID / EN',
    bio_summary:
      'Mendampingi mahasiswa tingkat akhir yang menghadapi kebuntuan skripsi, kelelahan akademik berat, sindrom imposter, dan kecemasan yang mengganggu aktivitas.',
    bio_full:
      'Nadia adalah seorang Psikolog dengan pengalaman mendampingi mahasiswa, dewasa muda, dan pekerja awal dalam menghadapi kelelahan akademik, kebuntuan skripsi, sindrom imposter, hingga kecemasan yang mulai mengganggu rutinitas harian. Dengan pendekatan Cognitive Behavioral Therapy (CBT) dan mindfulness, Nadia membantu klien mengenali pola pikir yang melelahkan lalu membangun strategi koping yang realistis sesuai ritme hidup masing-masing.',
    quote: 'Pelan-pelan tidak apa-apa. Yang terpenting kamu tetap memberi ruang bagi dirimu untuk bernapas.',
    avatar_url: '/images/psychologist-session.jpg',
    initials: 'NL',
    years_of_experience: 6,
    experience_range: '5+',
    is_active: true,
    specialty_slugs: ['burnout-tugas', 'insecurity-krisis-pd'],
    methods: ['chat', 'call', 'video'],
    next_slot_label: 'Hari ini, 19:30 WIB',
  },
  {
    id: 'psy-02',
    slug: 'dimas-satria',
    short_name: 'Dimas',
    provider_type: 'psychologist',
    is_clinical: true,
    full_name_with_title: 'Dimas Satria, M.Psi., Psikolog',
    clinical_role: 'Psikolog',
    organization: 'Psikolog',
    license_type: 'SILP',
    license_number: '2D0000XX0000',
    str_number: '20260000-2026-0000',
    license_display: 'SILP: 2D0000XX0000 / STR: 20260000-2026-0000',
    sipp_number: 'SILP: 2D0000XX0000',
    verification_url: null,
    verification_label: 'Verifikasi Internal & Izin Resmi Humind',
    education: 'S2 Magister Profesi Psikologi',
    education_history: [
      'S2 Magister Profesi Psikologi, Universitas Indonesia',
      'S1 Psikologi, Universitas Sebelas Maret',
    ],
    specialization_slug: 'pendidikan',
    specialization_label: 'Psikologi Pendidikan',
    scope_summary:
      'Melakukan asesmen dan pendampingan psikologis sesuai kompetensi dan kewenangan izin resmi yang berlaku. Tidak meresepkan obat.',
    approach: 'CBT · ACT',
    approach_slugs: ['cbt', 'act'],
    approach_custom: '',
    languages: 'ID',
    bio_summary:
      'Membantu dewasa muda mengurai kebingungan arah karier pascakampus, hambatan fokus belajar, pola tidur terganggu, dan pikiran berputar di malam hari.',
    bio_full:
      'Dimas adalah seorang Psikolog yang berfokus mendampingi mahasiswa dan lulusan baru menghadapi transisi masa kuliah menuju dunia kerja, kelelahan belajar, overthinking di malam hari, serta kualitas tidur yang terganggu. Melalui pendekatan CBT dan Acceptance & Commitment Therapy (ACT), Dimas mengajak klien menata ulang nilai hidup dan langkah konkret tanpa menghakimi diri sendiri.',
    quote: 'Kamu tidak harus langsung tahu seluruh jalan di depan; cukup temukan satu langkah yang masuk akal hari ini.',
    avatar_url: '/images/psychologist-dimas.jpg',
    initials: 'DS',
    years_of_experience: 3,
    experience_range: '0-4',
    is_active: true,
    specialty_slugs: ['krisis-arah-karir', 'insomnia-overthinking'],
    methods: ['chat', 'video'],
    next_slot_label: 'Besok, 14:00 WIB',
  },
  {
    id: 'psy-03',
    slug: 'aulia-rahma',
    short_name: 'Aulia',
    provider_type: 'psychologist',
    is_clinical: true,
    full_name_with_title: 'Aulia Rahma, M.Psi., Psikolog',
    clinical_role: 'Psikolog',
    organization: 'Psikolog',
    license_type: 'SIPPK',
    license_number: '2022040541',
    str_number: '20220405-2022-0541',
    license_display: 'SIPPK: 2022040541 / STR: 20220405-2022-0541',
    sipp_number: 'SIPPK: 2022040541',
    verification_url: null,
    verification_label: 'Verifikasi Internal & Izin Resmi Humind',
    education: 'S2 Magister Profesi Psikologi',
    education_history: [
      'S2 Magister Profesi Psikologi, Universitas Airlangga',
      'S1 Psikologi, Universitas Brawijaya',
    ],
    specialization_slug: 'klinis-dewasa',
    specialization_label: 'Psikologi Klinis Dewasa',
    scope_summary:
      'Melakukan asesmen dan pendampingan psikologis sesuai kompetensi dan kewenangan izin resmi yang berlaku. Tidak meresepkan obat.',
    approach: 'Humanistik · Relasional',
    approach_slugs: ['humanistik', 'relasional'],
    approach_custom: '',
    languages: 'ID',
    bio_summary:
      'Memfasilitasi ruang aman tanpa penghakiman untuk mengeksplorasi batasan relasi sehat, dinamika lingkungan pertemanan, dan tekanan finansial keluarga.',
    bio_full:
      'Aulia memiliki pengalaman selama 8 tahun mendampingi individu dewasa muda dalam persoalan relasi interpersonal, menetapkan batasan sehat dengan pasangan maupun keluarga, pemulihan pasca perpisahan, dan kecemasan finansial. Dengan pendekatan humanistik dan relasional, Aulia menciptakan ruang bicara yang hangat agar klien merasa didengar seutuhnya sebelum menyusun perubahan.',
    quote: 'Menetapkan batas yang sehat bukan berarti egois — itu cara kita merawat diri agar tetap utuh.',
    avatar_url: '/images/psychologist-aulia.jpg',
    initials: 'AR',
    years_of_experience: 8,
    experience_range: '5+',
    is_active: true,
    specialty_slugs: ['toxic-circle', 'kecemasan-finansial'],
    methods: ['chat', 'call', 'video'],
    next_slot_label: 'Hari ini, 21:00 WIB',
  },
];

/**
 * Dummy data praktisi Konselor Sebaya (pendampingan awal & ruang cerita terarah).
 * Tanpa tampilan nomor izin/lisensi; kasus klinis atau kompleks dirujuk ke Psikolog.
 */
export const MOCK_COUNSELORS = [
  {
    id: 'csl-01',
    slug: 'raka-pratama',
    short_name: 'Raka',
    provider_type: 'counselor',
    is_clinical: false,
    full_name_with_title: 'Raka Pratama, S.Pd.',
    clinical_role: 'Konselor Sebaya',
    organization: 'Bimbingan & Konseling',
    license_type: null,
    license_number: null,
    str_number: null,
    license_display: null,
    sipp_number: null,
    verification_url: null,
    verification_label: null,
    education: 'S1 Bimbingan & Konseling',
    education_history: [
      'S1 Bimbingan dan Konseling, Universitas Negeri Semarang',
    ],
    specialization_slug: 'bimbingan-akademik',
    specialization_label: 'Bimbingan Akademik & Pribadi',
    scope_summary:
      'Pendampingan ringan, penyusunan action plan, penataan pikiran, dan screening awal. Tidak melakukan asesmen psikodiagnostik maupun menegakkan diagnosis klinis.',
    approach: 'SFBC · Motivational Interviewing (MI)',
    approach_slugs: ['sfbc', 'mi'],
    approach_custom: '',
    languages: 'ID',
    bio_summary:
      'Teman diskusi terarah untuk mengatur ritme belajar, mengatasi kebuntuan awal tugas/skripsi, serta memetakan langkah pertama saat merasa kewalahan.',
    bio_full:
      'Raka adalah Konselor Sebaya dengan latar belakang Bimbingan dan Konseling yang terbiasa mendampingi mahasiswa mengatur manajemen waktu, mengurai rasa kewalahan akibat tumpukan tugas kuliah, serta membangun kembali rasa percaya diri saat presentasi. Sesi bersama Raka bersifat praktis, suportif, dan berfokus pada langkah kecil yang bisa langsung diterapkan setelah sesi.',
    quote: 'Mulai dari satu hal kecil yang bisa kamu kendalikan hari ini — sisanya kita urai bersama.',
    avatar_url: null,
    initials: 'RP',
    avatar_tone: 'bg-humind-primary-50 text-humind-cobalt',
    years_of_experience: 4,
    is_active: true,
    specialty_slugs: ['burnout-tugas', 'insecurity-krisis-pd'],
    methods: ['chat', 'call', 'video'],
    next_slot_label: 'Hari ini, 16:00 WIB',
  },
  {
    id: 'csl-02',
    slug: 'sinta-maharani',
    short_name: 'Sinta',
    provider_type: 'counselor',
    is_clinical: false,
    full_name_with_title: 'Sinta Maharani, S.Pd.',
    clinical_role: 'Konselor Sebaya',
    organization: 'Bimbingan & Konseling',
    license_type: null,
    license_number: null,
    str_number: null,
    license_display: null,
    sipp_number: null,
    verification_url: null,
    verification_label: null,
    education: 'S1 Bimbingan & Konseling',
    education_history: [
      'S1 Bimbingan dan Konseling, Universitas Negeri Yogyakarta',
    ],
    specialization_slug: 'bimbingan-karier',
    specialization_label: 'Bimbingan Karier & Adaptasi',
    scope_summary:
      'Bimbingan pengembangan diri, arah karier, dinamika pertemanan ringan, dan screening awal. Kasus klinis atau trauma berat akan dirujuk ke Psikolog.',
    approach: 'Konseling Karier / Reflektif · CBT Ringan / Psikoedukasi',
    approach_slugs: ['konseling-karier', 'cbt-ringan'],
    approach_custom: '',
    languages: 'ID / EN',
    bio_summary:
      'Mendampingi mahasiswa yang bingung menentukan arah karier pascakampus, beradaptasi dengan kehidupan kos, atau ingin membangun batasan relasi sehat sehari-hari.',
    bio_full:
      'Sinta mendampingi mahasiswa dan dewasa muda yang sedang mencari kejelasan arah karier, menghadapi kebingungan memilih magang atau pekerjaan pertama, beradaptasi dengan kehidupan perantauan, hingga menjaga kesehatan pertemanan sehari-hari. Melalui percakapan yang hangat dan terstruktur, Sinta membantu klien melihat potensi diri serta menyusun rencana aksi yang nyata.',
    quote: 'Bingung itu wajar saat sedang bertumbuh — beri dirimu kesempatan untuk menata ulang dengan tenang.',
    avatar_url: null,
    initials: 'SM',
    avatar_tone: 'bg-humind-wellness-50 text-humind-wellness-700',
    years_of_experience: 3,
    is_active: true,
    specialty_slugs: ['krisis-arah-karir', 'toxic-circle', 'kecemasan-finansial'],
    methods: ['chat', 'call', 'video'],
    next_slot_label: 'Besok, 10:00 WIB',
  },
];

export const ALL_PRACTITIONERS = [...MOCK_PSYCHOLOGISTS, ...MOCK_COUNSELORS];

export function findPractitionerBySlugOrId(identifier) {
  if (!identifier) return null;
  const key = String(identifier).trim().toLowerCase();
  return (
    ALL_PRACTITIONERS.find(
      (p) => p.slug?.toLowerCase() === key || p.id.toLowerCase() === key
    ) || null
  );
}

/**
 * Memformat teks Nomor Izin Praktik secara dinamis sesuai dokumen yang diisi praktisi
 * (mis. "SILP: ... / STR: ...", "SIPPK: ... / STR: ...", atau format bebas dari dashboard).
 */
export function formatPractitionerLicenses(practitioner) {
  if (!practitioner) return '';
  if (practitioner.license_display && String(practitioner.license_display).trim()) {
    return String(practitioner.license_display).trim();
  }
  const parts = [];
  if (practitioner.license_number) {
    parts.push(
      practitioner.license_type
        ? `${practitioner.license_type}: ${practitioner.license_number}`
        : String(practitioner.license_number)
    );
  }
  if (practitioner.str_number) {
    parts.push(`STR: ${practitioner.str_number}`);
  }
  return parts.join(' / ');
}

/**
 * Struktur ulasan klien terrelasi per `practitioner_id` (siap dihubungkan ke tabel backend/Supabase).
 * Nama klien selalu disamarkan menjadi inisial demi menjaga privasi.
 */
export const MOCK_PRACTITIONER_REVIEWS = [
  // Nadia Larasati (psy-01)
  {
    id: 'rev-01',
    practitioner_id: 'psy-01',
    client_initial: 'R.',
    rating: 5,
    session_method: 'video',
    created_at: '2026-12-18',
    comment:
      'Terima kasih kak Nadia sudah mau mendengarkan cerita saya dengan sabar. Awalnya bingung mau mulai dari mana soal skripsi dan rasa cemas, tapi setelah ngobrol pikiran jadi jauh lebih lega dan terarah.',
  },
  {
    id: 'rev-02',
    practitioner_id: 'psy-01',
    client_initial: 'A.',
    rating: 5,
    session_method: 'chat',
    created_at: '2026-12-12',
    comment:
      'Sangat membantu untuk mengurai sindrom imposter yang sudah lama bikin kepikiran. Langkah-langkah yang disarankan realistis untuk jadwal kuliah saya.',
  },
  {
    id: 'rev-03',
    practitioner_id: 'psy-01',
    client_initial: 'N.',
    rating: 5,
    session_method: 'call',
    created_at: '2026-12-04',
    comment:
      'Suasana sesinya tenang dan tidak menghakimi sama sekali. Saya jadi lebih berani mengenali kapan waktunya istirahat.',
  },

  // Dimas Satria (psy-02)
  {
    id: 'rev-04',
    practitioner_id: 'psy-02',
    client_initial: 'D.',
    rating: 5,
    session_method: 'video',
    created_at: '2026-12-19',
    comment:
      'Ngobrol sama kak Dimas bikin overthinking tengah malam saya jauh lebih terkendali. Cara bertanyanya enak dan bikin saya sadar pola tidur saya ikut memengaruhi mood.',
  },
  {
    id: 'rev-05',
    practitioner_id: 'psy-02',
    client_initial: 'F.',
    rating: 5,
    session_method: 'chat',
    created_at: '2026-12-10',
    comment:
      'Membantu banget buat menata pikiran soal arah karier setelah lulus tanpa merasa tertinggal dari teman-teman.',
  },
  {
    id: 'rev-06',
    practitioner_id: 'psy-02',
    client_initial: 'T.',
    rating: 4,
    session_method: 'video',
    created_at: '2026-12-02',
    comment:
      'Penjelasannya runtut dan gampang dipahami. Waktu 50 menit terasa cukup padat untuk mulai menyusun rutinitas baru.',
  },

  // Aulia Rahma (psy-03)
  {
    id: 'rev-07',
    practitioner_id: 'psy-03',
    client_initial: 'M.',
    rating: 5,
    session_method: 'call',
    created_at: '2026-12-17',
    comment:
      'Sesi yang sangat hangat. Kak Aulia membantu saya memahami batasan sehat dengan keluarga dan lingkaran pertemanan tanpa rasa bersalah.',
  },
  {
    id: 'rev-08',
    practitioner_id: 'psy-03',
    client_initial: 'K.',
    rating: 5,
    session_method: 'video',
    created_at: '2026-12-08',
    comment:
      'Merasa benar-benar didengar. Sebelumnya saya selalu memendam tekanan finansial sendiri, sekarang jadi lebih tenang mencari jalan keluar.',
  },

  // Raka Pratama (csl-01)
  {
    id: 'rev-09',
    practitioner_id: 'csl-01',
    client_initial: 'H.',
    rating: 5,
    session_method: 'chat',
    created_at: '2026-12-16',
    comment:
      'Asyik banget diajak diskusi! Rencana belajar mingguan yang kita susun bikin tumpukan tugas terasa lebih masuk akal.',
  },
  {
    id: 'rev-10',
    practitioner_id: 'csl-01',
    client_initial: 'S.',
    rating: 5,
    session_method: 'call',
    created_at: '2026-12-06',
    comment:
      'Awalnya ragu mau mulai cerita, ternyata ngobrol dengan kak Raka santai dan langsung ketemu langkah kecil yang bisa dicoba besok.',
  },

  // Sinta Maharani (csl-02)
  {
    id: 'rev-11',
    practitioner_id: 'csl-02',
    client_initial: 'L.',
    rating: 5,
    session_method: 'video',
    created_at: '2026-12-15',
    comment:
      'Membantu banget memetakan pilihan magang dan karier pertama. Habis sesi jadi jauh lebih pede mengambil keputusan.',
  },
  {
    id: 'rev-12',
    practitioner_id: 'csl-02',
    client_initial: 'B.',
    rating: 5,
    session_method: 'chat',
    created_at: '2026-12-05',
    comment:
      'Pendengar yang suportif untuk cerita adaptasi anak rantau dan dinamika pertemanan sehari-hari.',
  },
];

export function getReviewsByPractitionerId(practitionerId) {
  if (!practitionerId) return [];
  const clientReviews = loadAllClientReviews().filter(
    (review) => review.practitioner_id === practitionerId
  );
  const baseReviews = MOCK_PRACTITIONER_REVIEWS.filter(
    (review) => review.practitioner_id === practitionerId
  );
  const seenIds = new Set(clientReviews.map((r) => r.id));
  const merged = [...clientReviews, ...baseReviews.filter((r) => !seenIds.has(r.id))];
  return merged.sort((a, b) =>
    String(b.updated_at || b.created_at).localeCompare(
      String(a.updated_at || a.created_at)
    )
  );
}

/**
 * Konfigurasi durasi & paket terstandar.
 * Standar 50 menit (fleksibel maksimal 60 menit sesuai kebutuhan sesi),
 * serta opsi 2 sesi langsung (100 menit tanpa jeda) untuk klien yang sama.
 */
export const COUNSELING_DURATION_MINUTES = 50;
export const COUNSELING_MAX_DURATION_MINUTES = 60;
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

/**
 * Dummy jadwal rutin mingguan untuk Konselor Sebaya (terpisah agar portal psikolog tidak terdampak).
 */
export const MOCK_COUNSELOR_SCHEDULES = [
  // Raka Pratama (csl-01): Senin–Sabtu
  ...[1, 2, 3, 4, 5, 6].flatMap((day) => [
    { id: `sch-c01-${day}-1`, psychologist_id: 'csl-01', day_of_week: day, start_time: '10:00', end_time: '10:50', is_active: true },
    { id: `sch-c01-${day}-2`, psychologist_id: 'csl-01', day_of_week: day, start_time: '16:00', end_time: '16:50', is_active: true },
    { id: `sch-c01-${day}-3`, psychologist_id: 'csl-01', day_of_week: day, start_time: '19:00', end_time: '19:50', is_active: true },
  ]),
  // Sinta Maharani (csl-02): Senin–Jumat & Minggu
  ...[1, 2, 3, 4, 5, 7].flatMap((day) => [
    { id: `sch-c02-${day}-1`, psychologist_id: 'csl-02', day_of_week: day, start_time: '10:00', end_time: '10:50', is_active: true },
    { id: `sch-c02-${day}-2`, psychologist_id: 'csl-02', day_of_week: day, start_time: '14:00', end_time: '14:50', is_active: true },
    { id: `sch-c02-${day}-3`, psychologist_id: 'csl-02', day_of_week: day, start_time: '20:00', end_time: '20:50', is_active: true },
  ]),
];

// Contoh slot yang sudah terisi (simulasi UNIQUE psychologist_id + scheduled_date + start_time)
const MOCK_BOOKED_SLOT_RULES = [
  { psychologist_id: 'psy-01', day_offset: 1, start_time: '16:00' },
  { psychologist_id: 'psy-02', day_offset: 2, start_time: '13:00' },
  { psychologist_id: 'psy-03', day_offset: 1, start_time: '18:30' },
  { psychologist_id: 'csl-01', day_offset: 1, start_time: '10:00' },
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
  const sourceSchedules =
    String(psychologistId).startsWith('csl-')
      ? MOCK_COUNSELOR_SCHEDULES
      : MOCK_PSYCHOLOGIST_SCHEDULES;

  return sourceSchedules.filter(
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

/**
 * Estimasi tarif terpisah per tier (Konselor Sebaya vs Psikolog) sebelum finalisasi
 * perhitungan pajak (PPh 21 / PPN) & biaya back office bersama tim.
 */
export const PROVIDER_TIER_PRICING = {
  counselor: {
    chat: {
      base_price_idr: 59000,
      label: 'Chat',
      full_label: 'Chat Teks Real-Time',
      desc: 'Tarif sama untuk semua metode — mulai cerita dengan tenang tanpa kamera.',
    },
    call: {
      base_price_idr: 59000,
      label: 'Voice',
      full_label: 'Voice Call',
      desc: 'Tarif sama untuk semua metode — diskusi lebih hangat tanpa menyalakan kamera.',
    },
    video: {
      base_price_idr: 59000,
      label: 'Video',
      full_label: 'Video Call',
      desc: 'Tarif sama untuk semua metode — tatap muka virtual untuk bimbingan & screening awal.',
    },
  },
  psychologist: {
    chat: {
      base_price_idr: 179000,
      label: 'Chat',
      full_label: 'Chat Teks Real-Time',
      desc: 'Tarif sama untuk semua metode — sesi bersama psikolog via chat terenkripsi.',
    },
    call: {
      base_price_idr: 179000,
      label: 'Voice',
      full_label: 'Voice Call',
      desc: 'Tarif sama untuk semua metode — intonasi lebih hangat tanpa menyalakan kamera.',
    },
    video: {
      base_price_idr: 179000,
      label: 'Video',
      full_label: 'Video Call',
      desc: 'Tarif sama untuk semua metode — tatap muka virtual untuk asesmen & pendampingan mendalam.',
    },
  },
  psychologist_experienced: {
    chat: {
      base_price_idr: 249000,
      label: 'Chat',
      full_label: 'Chat Teks Real-Time',
      desc: 'Tarif sama untuk semua metode — sesi bersama psikolog berpengalaman (5+ tahun).',
    },
    call: {
      base_price_idr: 249000,
      label: 'Voice',
      full_label: 'Voice Call',
      desc: 'Tarif sama untuk semua metode — diskusi hangat bersama psikolog berpengalaman (5+ tahun).',
    },
    video: {
      base_price_idr: 249000,
      label: 'Video',
      full_label: 'Video Call',
      desc: 'Tarif sama untuk semua metode — tatap muka virtual bersama psikolog berpengalaman (5+ tahun).',
    },
  },
};

export function getExperienceTier(practitioner) {
  if (!practitioner || practitioner.provider_type === 'counselor') return null;
  if (practitioner.experience_range === '5+') return '5+';
  if (practitioner.experience_range === '0-4') return '0-4';
  return Number(practitioner.years_of_experience) >= 5 ? '5+' : '0-4';
}

export function getExperienceLabel(practitioner) {
  const tier = getExperienceTier(practitioner);
  if (!tier) return '';
  return tier === '5+' ? '5+ tahun praktik' : '0–4 tahun praktik';
}

export function getTierPricing(providerType = 'psychologist', experienceTier = null) {
  if (providerType === 'counselor') return PROVIDER_TIER_PRICING.counselor;
  if (experienceTier === '5+') return PROVIDER_TIER_PRICING.psychologist_experienced;
  return PROVIDER_TIER_PRICING.psychologist;
}

export function calculateTierPackagePrice(
  providerType,
  method,
  sessionCount = 1,
  experienceTier = null
) {
  const tierPricing = getTierPricing(providerType, experienceTier);
  const methodMeta = tierPricing[method] || tierPricing.chat;
  const bundle =
    COUNSELING_BUNDLE_OPTIONS.find((item) => item.session_count === sessionCount) ||
    COUNSELING_BUNDLE_OPTIONS[0];
  const original_price_idr = methodMeta.base_price_idr * bundle.session_count;
  const discount_amount_idr = Math.round(
    (original_price_idr * bundle.discount_percentage) / 100
  );
  const final_price_idr = original_price_idr - discount_amount_idr;
  return {
    counseling_method: method,
    provider_type: providerType,
    session_count: bundle.session_count,
    duration_minutes: COUNSELING_DURATION_MINUTES,
    original_price_idr,
    discount_percentage: bundle.discount_percentage,
    discount_amount_idr,
    final_price_idr,
    price_per_session_idr: Math.round(final_price_idr / bundle.session_count),
  };
}

export const COUNSELING_BUNDLE_OPTIONS = [
  { session_count: 1, discount_percentage: 0, label: '1 Sesi', helper: 'Coba sekali' },
  { session_count: 2, discount_percentage: 10, label: '2 Sesi', helper: 'Hemat 10%' },
  { session_count: 4, discount_percentage: 15, label: '4 Sesi', helper: 'Hemat 15%' },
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

export function getTierPath(providerType) {
  if (providerType === 'counselor') return '/konselor';
  if (providerType === 'psychologist') return '/psikolog';
  return '/konseling';
}

export function getPractitionerProfilePath(practitioner) {
  if (!practitioner) return '/konseling';
  return `${getTierPath(practitioner.provider_type)}/${practitioner.slug || practitioner.id}`;
}

export function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
