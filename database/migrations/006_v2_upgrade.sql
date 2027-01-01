-- ============================================================================
-- Humind Database Migration 006: Upgrade Skema ke v2.0.0
-- Reference: PRD.md v2.0.0 & database_skema.md v2.0.0
-- Sifat    : Non-destruktif & idempotent (tanpa DROP TABLE, aman dijalankan ulang)
-- ============================================================================

-- 1. ENUM baru untuk Dual-Tier Praktisi & Tarif Flat
DO $$ BEGIN
  CREATE TYPE public.provider_type AS ENUM ('psychologist', 'counselor');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.experience_tier AS ENUM ('0-4', '5+');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.counseling_tier AS ENUM ('counselor', 'psychologist', 'psychologist_experienced');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.license_type AS ENUM ('SIPPK', 'SILP', 'SIPP');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 2. Upgrade tabel psychologist_profiles (Dual-Tier: Psikolog & Konselor Sebaya)
ALTER TABLE public.psychologist_profiles
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS provider_type public.provider_type NOT NULL DEFAULT 'psychologist',
  ADD COLUMN IF NOT EXISTS experience_range public.experience_tier,
  ADD COLUMN IF NOT EXISTS license_type public.license_type,
  ADD COLUMN IF NOT EXISTS str_number TEXT,
  ADD COLUMN IF NOT EXISTS specialization_slug TEXT,
  ADD COLUMN IF NOT EXISTS education TEXT,
  ADD COLUMN IF NOT EXISTS education_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS scope_summary TEXT,
  ADD COLUMN IF NOT EXISTS approach_slugs JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS approach_custom TEXT,
  ADD COLUMN IF NOT EXISTS bio_full TEXT;

-- Izinkan sipp_number NULL khusus untuk Konselor Sebaya
ALTER TABLE public.psychologist_profiles
  ALTER COLUMN sipp_number DROP NOT NULL;

-- Hapus UNIQUE constraint lama pada sipp_number bila ada, ganti partial UNIQUE index
DO $$
DECLARE
  con_name TEXT;
BEGIN
  SELECT tc.constraint_name INTO con_name
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
   AND tc.table_schema = kcu.table_schema
  WHERE tc.table_schema = 'public'
    AND tc.table_name = 'psychologist_profiles'
    AND tc.constraint_type = 'UNIQUE'
    AND kcu.column_name = 'sipp_number';
  IF con_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.psychologist_profiles DROP CONSTRAINT %I;', con_name);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_psychologist_license_number
  ON public.psychologist_profiles (sipp_number)
  WHERE sipp_number IS NOT NULL;

-- Backfill slug & experience_range untuk data lama yang belum terisi
UPDATE public.psychologist_profiles
SET slug = trim(both '-' from regexp_replace(lower(full_name_with_title), '[^a-z0-9]+', '-', 'g')) || '-' || left(id::text, 6)
WHERE slug IS NULL OR btrim(slug) = '';

UPDATE public.psychologist_profiles
SET experience_range = CASE
  WHEN years_of_experience >= 5 THEN '5+'::public.experience_tier
  ELSE '0-4'::public.experience_tier
END
WHERE provider_type = 'psychologist' AND experience_range IS NULL;

UPDATE public.psychologist_profiles
SET experience_range = NULL, sipp_number = NULL
WHERE provider_type = 'counselor';

ALTER TABLE public.psychologist_profiles
  ALTER COLUMN slug SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_psychologist_profiles_slug
  ON public.psychologist_profiles (slug);

-- Constraint konsistensi izin & pengalaman berdasarkan provider_type
ALTER TABLE public.psychologist_profiles
  DROP CONSTRAINT IF EXISTS chk_provider_license_consistency;
ALTER TABLE public.psychologist_profiles
  ADD CONSTRAINT chk_provider_license_consistency
  CHECK (
    (provider_type = 'counselor' AND sipp_number IS NULL AND experience_range IS NULL) OR
    (provider_type = 'psychologist' AND sipp_number IS NOT NULL AND experience_range IS NOT NULL)
  );

-- Constraint maksimal 3 pendekatan baku
ALTER TABLE public.psychologist_profiles
  DROP CONSTRAINT IF EXISTS chk_max_three_approaches;
ALTER TABLE public.psychologist_profiles
  ADD CONSTRAINT chk_max_three_approaches
  CHECK (jsonb_typeof(approach_slugs) = 'array' AND jsonb_array_length(approach_slugs) <= 3);

CREATE INDEX IF NOT EXISTS idx_psychologist_profiles_provider_type
  ON public.psychologist_profiles (provider_type, verification_status, is_active);

-- 3. Upgrade tabel counseling_packages (Tarif Flat & Diskon 0% / 10% / 15%)
ALTER TABLE public.counseling_packages
  ADD COLUMN IF NOT EXISTS pricing_tier public.counseling_tier NOT NULL DEFAULT 'psychologist',
  ADD COLUMN IF NOT EXISTS provider_type public.provider_type NOT NULL DEFAULT 'psychologist',
  ADD COLUMN IF NOT EXISTS experience_range public.experience_tier;

-- Ganti constraint diskon dari (0, 10, 20) menjadi (0, 10, 15)
-- Pakai pg_constraint (contype = 'c') agar constraint NOT NULL bawaan PostgreSQL tidak ikut tersentuh
DO $$
DECLARE
  con_name TEXT;
BEGIN
  FOR con_name IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'counseling_packages'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%discount_percentage%'
  LOOP
    EXECUTE format('ALTER TABLE public.counseling_packages DROP CONSTRAINT IF EXISTS %I;', con_name);
  END LOOP;
END $$;

-- Nonaktifkan baris diskon 20% lama (tidak dihapus agar order historis tetap aman)
UPDATE public.counseling_packages
SET is_active = false, discount_percentage = 15.00
WHERE discount_percentage = 20.00;

ALTER TABLE public.counseling_packages
  DROP CONSTRAINT IF EXISTS chk_counseling_packages_discount;
ALTER TABLE public.counseling_packages
  ADD CONSTRAINT chk_counseling_packages_discount
  CHECK (discount_percentage IN (0, 10, 15));

-- Ganti unique constraint lama (counseling_method, session_count) -> (pricing_tier, counseling_method, session_count)
ALTER TABLE public.counseling_packages
  DROP CONSTRAINT IF EXISTS uq_package_method_count;
ALTER TABLE public.counseling_packages
  DROP CONSTRAINT IF EXISTS uq_package_tier_method_count;
ALTER TABLE public.counseling_packages
  ADD CONSTRAINT uq_package_tier_method_count
  UNIQUE (pricing_tier, counseling_method, session_count);

-- Seed 27 baris harga flat v2.0.0 (3 tier x 3 metode x 3 bundling)
INSERT INTO public.counseling_packages (
  pricing_tier, provider_type, experience_range, counseling_method,
  session_count, duration_minutes, original_price_idr, discount_percentage,
  final_price_idr, is_active
)
VALUES
  -- Konselor Sebaya: Rp59.000 / sesi (flat chat/call/video)
  ('counselor', 'counselor', NULL, 'chat',  1, 50,  59000,  0,  59000, true),
  ('counselor', 'counselor', NULL, 'chat',  2, 50, 118000, 10, 106200, true),
  ('counselor', 'counselor', NULL, 'chat',  4, 50, 236000, 15, 200600, true),
  ('counselor', 'counselor', NULL, 'call',  1, 50,  59000,  0,  59000, true),
  ('counselor', 'counselor', NULL, 'call',  2, 50, 118000, 10, 106200, true),
  ('counselor', 'counselor', NULL, 'call',  4, 50, 236000, 15, 200600, true),
  ('counselor', 'counselor', NULL, 'video', 1, 50,  59000,  0,  59000, true),
  ('counselor', 'counselor', NULL, 'video', 2, 50, 118000, 10, 106200, true),
  ('counselor', 'counselor', NULL, 'video', 4, 50, 236000, 15, 200600, true),

  -- Psikolog (0-4 tahun): Rp179.000 / sesi (flat chat/call/video)
  ('psychologist', 'psychologist', '0-4', 'chat',  1, 50, 179000,  0, 179000, true),
  ('psychologist', 'psychologist', '0-4', 'chat',  2, 50, 358000, 10, 322200, true),
  ('psychologist', 'psychologist', '0-4', 'chat',  4, 50, 716000, 15, 608600, true),
  ('psychologist', 'psychologist', '0-4', 'call',  1, 50, 179000,  0, 179000, true),
  ('psychologist', 'psychologist', '0-4', 'call',  2, 50, 358000, 10, 322200, true),
  ('psychologist', 'psychologist', '0-4', 'call',  4, 50, 716000, 15, 608600, true),
  ('psychologist', 'psychologist', '0-4', 'video', 1, 50, 179000,  0, 179000, true),
  ('psychologist', 'psychologist', '0-4', 'video', 2, 50, 358000, 10, 322200, true),
  ('psychologist', 'psychologist', '0-4', 'video', 4, 50, 716000, 15, 608600, true),

  -- Psikolog Berpengalaman (5+ tahun): Rp249.000 / sesi (flat chat/call/video)
  ('psychologist_experienced', 'psychologist', '5+', 'chat',  1, 50, 249000,  0, 249000, true),
  ('psychologist_experienced', 'psychologist', '5+', 'chat',  2, 50, 498000, 10, 448200, true),
  ('psychologist_experienced', 'psychologist', '5+', 'chat',  4, 50, 996000, 15, 846600, true),
  ('psychologist_experienced', 'psychologist', '5+', 'call',  1, 50, 249000,  0, 249000, true),
  ('psychologist_experienced', 'psychologist', '5+', 'call',  2, 50, 498000, 10, 448200, true),
  ('psychologist_experienced', 'psychologist', '5+', 'call',  4, 50, 996000, 15, 846600, true),
  ('psychologist_experienced', 'psychologist', '5+', 'video', 1, 50, 249000,  0, 249000, true),
  ('psychologist_experienced', 'psychologist', '5+', 'video', 2, 50, 498000, 10, 448200, true),
  ('psychologist_experienced', 'psychologist', '5+', 'video', 4, 50, 996000, 15, 846600, true)
ON CONFLICT (pricing_tier, counseling_method, session_count) DO UPDATE SET
  provider_type = EXCLUDED.provider_type,
  experience_range = EXCLUDED.experience_range,
  duration_minutes = EXCLUDED.duration_minutes,
  original_price_idr = EXCLUDED.original_price_idr,
  discount_percentage = EXCLUDED.discount_percentage,
  final_price_idr = EXCLUDED.final_price_idr,
  is_active = EXCLUDED.is_active;

-- 4. Tabel baru: dass21_submissions (Privat Psikolog — Zero Leakage ke Klien)
CREATE TABLE IF NOT EXISTS public.dass21_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL UNIQUE REFERENCES public.counseling_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  answers JSONB NOT NULL,
  depression_raw INT NOT NULL CHECK (depression_raw BETWEEN 0 AND 21),
  anxiety_raw INT NOT NULL CHECK (anxiety_raw BETWEEN 0 AND 21),
  stress_raw INT NOT NULL CHECK (stress_raw BETWEEN 0 AND 21),
  depression_score INT NOT NULL CHECK (depression_score BETWEEN 0 AND 42),
  anxiety_score INT NOT NULL CHECK (anxiety_score BETWEEN 0 AND 42),
  stress_score INT NOT NULL CHECK (stress_score BETWEEN 0 AND 42),
  depression_severity TEXT NOT NULL,
  anxiety_severity TEXT NOT NULL,
  stress_severity TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dass21_session_id
  ON public.dass21_submissions (session_id);

ALTER TABLE public.dass21_submissions ENABLE ROW LEVEL SECURITY;

-- PENTING: JANGAN buat policy SELECT untuk role 'client' pada tabel ini!
DROP POLICY IF EXISTS dass21_select_owner_psy ON public.dass21_submissions;
CREATE POLICY dass21_select_owner_psy ON public.dass21_submissions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.counseling_sessions s
      WHERE s.id = dass21_submissions.session_id
        AND s.psychologist_id = public.current_psychologist_id()
    )
  );

DROP POLICY IF EXISTS dass21_insert_owner_client ON public.dass21_submissions;
CREATE POLICY dass21_insert_owner_client ON public.dass21_submissions
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.counseling_sessions s
      JOIN public.counseling_orders o ON o.id = s.order_id
      JOIN public.psychologist_profiles p ON p.id = s.psychologist_id
      WHERE s.id = dass21_submissions.session_id
        AND o.user_id = auth.uid()
        AND p.provider_type = 'psychologist'
    )
  );

-- RPC SECURITY DEFINER khusus klien untuk mengecek status pengisian (TANPA skor / severity)
CREATE OR REPLACE FUNCTION public.get_dass21_status(p_session_id UUID)
RETURNS TABLE (submitted BOOLEAN, submitted_at TIMESTAMPTZ)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    EXISTS (
      SELECT 1
      FROM public.dass21_submissions d
      JOIN public.counseling_sessions s ON s.id = d.session_id
      JOIN public.counseling_orders o ON o.id = s.order_id
      WHERE d.session_id = p_session_id
        AND (o.user_id = auth.uid() OR s.psychologist_id = public.current_psychologist_id())
    ) AS submitted,
    (
      SELECT d.submitted_at
      FROM public.dass21_submissions d
      JOIN public.counseling_sessions s ON s.id = d.session_id
      JOIN public.counseling_orders o ON o.id = s.order_id
      WHERE d.session_id = p_session_id
        AND (o.user_id = auth.uid() OR s.psychologist_id = public.current_psychologist_id())
      LIMIT 1
    ) AS submitted_at;
$$;

-- 5. Tabel baru: practitioner_reviews (Ulasan Klien Pasca-Sesi, Inisial Saja)
CREATE TABLE IF NOT EXISTS public.practitioner_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL UNIQUE REFERENCES public.counseling_sessions(id) ON DELETE CASCADE,
  practitioner_id UUID NOT NULL REFERENCES public.psychologist_profiles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  client_initial TEXT NOT NULL CHECK (char_length(trim(client_initial)) BETWEEN 1 AND 8),
  session_method public.counseling_method NOT NULL,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL CHECK (char_length(trim(comment)) >= 3),
  is_visible BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_practitioner_reviews_practitioner
  ON public.practitioner_reviews (practitioner_id, is_visible, created_at DESC);

DROP TRIGGER IF EXISTS trg_practitioner_reviews_updated_at ON public.practitioner_reviews;
CREATE TRIGGER trg_practitioner_reviews_updated_at
  BEFORE UPDATE ON public.practitioner_reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.practitioner_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS reviews_select_own_or_admin ON public.practitioner_reviews;
CREATE POLICY reviews_select_own_or_admin ON public.practitioner_reviews
  FOR SELECT USING (
    user_id = auth.uid()
    OR practitioner_id = public.current_psychologist_id()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS reviews_insert_owner_client ON public.practitioner_reviews;
CREATE POLICY reviews_insert_owner_client ON public.practitioner_reviews
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.counseling_sessions s
      JOIN public.counseling_orders o ON o.id = s.order_id
      WHERE s.id = practitioner_reviews.session_id
        AND o.user_id = auth.uid()
        AND s.session_status = 'completed'
    )
  );

DROP POLICY IF EXISTS reviews_update_owner_or_admin ON public.practitioner_reviews;
CREATE POLICY reviews_update_owner_or_admin ON public.practitioner_reviews
  FOR UPDATE USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- View publik yang aman (tanpa user_id & tanpa legal_full_name)
CREATE OR REPLACE VIEW public.public_practitioner_reviews AS
SELECT
  id,
  practitioner_id,
  client_initial,
  session_method,
  rating,
  comment,
  created_at,
  updated_at
FROM public.practitioner_reviews
WHERE is_visible = true;

-- 6. Update tabel psychologist_earnings (Split 70/30 + Estimasi PPh 21 2,5% untuk Psikolog)
ALTER TABLE public.psychologist_earnings
  ALTER COLUMN share_percentage SET DEFAULT 70.00;

ALTER TABLE public.psychologist_earnings
  ADD COLUMN IF NOT EXISTS estimated_pph21_idr NUMERIC(12, 2) NOT NULL DEFAULT 0.00
    CHECK (estimated_pph21_idr >= 0);

-- Catatan Manual Supabase Storage:
-- Buat bucket publik bernama 'practitioner-avatars' di Dashboard Supabase -> Storage
-- agar foto profil praktisi dapat diunggah/diakses melalui psychologist_profiles.avatar_url.
