-- ============================================================================
-- Humind Database Seed 005: Master Data Aman (Tanpa Password / Akun Dummy)
-- Selaras 100% dengan frontend/src/data/specialties.js & PRD.md v1.6.0
-- Sifat: Idempotent (ON CONFLICT DO UPDATE)
-- ============================================================================

-- 1. Seed 6 Spesialisasi Mahasiswa
INSERT INTO public.specialties (slug, tag, display_name, short_label, description)
VALUES
  (
    'burnout-tugas',
    'TOPIK 01',
    'Burnout Tugas & Akademik',
    'Burnout & Tugas',
    'Buntu bab 4, revisi yang terasa tak ada habisnya, atau kehilangan motivasi kuliah yang dulu kamu punya.'
  ),
  (
    'insomnia-overthinking',
    'TOPIK 02',
    'Insomnia & Overthinking',
    'Insomnia & Overthinking',
    'Pikiran terus berputar saat malam hari, susah tidur, atau lelah menghadapi kecemasan sosial.'
  ),
  (
    'krisis-arah-karir',
    'TOPIK 03',
    'Krisis Arah Karir',
    'Krisis Arah Karir',
    'Bingung menentukan arah karier setelah lulus dan tertekan membandingkan pencapaian dengan teman sebaya.'
  ),
  (
    'insecurity-krisis-pd',
    'TOPIK 04',
    'Insecurity & Krisis PD',
    'Insecurity & Krisis PD',
    'Merasa tidak cukup mampu meski sudah berusaha keras, imposter syndrome, dan takut presentasi.'
  ),
  (
    'toxic-circle',
    'TOPIK 05',
    'Toxic Circle & Relasi',
    'Toxic Circle & Relasi',
    'Sulit menetapkan batasan sehat dengan pasangan atau lingkaran pertemanan, hingga memulihkan diri pasca perpisahan.'
  ),
  (
    'kecemasan-finansial',
    'TOPIK 06',
    'Kecemasan Finansial',
    'Kecemasan Finansial',
    'Stres mengatur uang kos, beban menjadi harapan keluarga, atau cemas menghadapi kondisi finansial saat kuliah.'
  )
ON CONFLICT (slug) DO UPDATE SET
  tag = EXCLUDED.tag,
  display_name = EXCLUDED.display_name,
  short_label = EXCLUDED.short_label,
  description = EXCLUDED.description;

-- 2. Seed 9 Paket Tarif Terstandar (durasi terkunci 50 menit)
INSERT INTO public.counseling_packages (
  counseling_method,
  session_count,
  duration_minutes,
  original_price_idr,
  discount_percentage,
  final_price_idr,
  is_active
)
VALUES
  ('chat',  1, 50,  50000,  0,  50000, true),
  ('chat',  2, 50, 100000, 10,  90000, true),
  ('chat',  4, 50, 200000, 20, 160000, true),
  ('call',  1, 50,  80000,  0,  80000, true),
  ('call',  2, 50, 160000, 10, 144000, true),
  ('call',  4, 50, 320000, 20, 256000, true),
  ('video', 1, 50, 100000,  0, 100000, true),
  ('video', 2, 50, 200000, 10, 180000, true),
  ('video', 4, 50, 400000, 20, 320000, true)
ON CONFLICT (counseling_method, session_count) DO UPDATE SET
  duration_minutes = EXCLUDED.duration_minutes,
  original_price_idr = EXCLUDED.original_price_idr,
  discount_percentage = EXCLUDED.discount_percentage,
  final_price_idr = EXCLUDED.final_price_idr,
  is_active = EXCLUDED.is_active;
