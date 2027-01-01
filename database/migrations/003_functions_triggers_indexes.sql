-- ============================================================================
-- Humind Database Migration 003: Functions, Triggers & Indexes
-- Termasuk pencegahan privilege escalation, anti double-booking (partial index),
-- dan idempotency webhook pembayaran.
-- ============================================================================

-- 1. Trigger otomatis pembaruan kolom updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles',
    'psychologist_profiles',
    'psychologist_schedules',
    'counseling_packages',
    'counseling_orders',
    'transactions',
    'counseling_sessions',
    'session_summaries',
    'private_clinical_notes',
    'psychologist_support_tickets',
    'psychologist_payout_accounts',
    'psychologist_payouts',
    'psychologist_earnings'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- 2. Trigger pembuatan profil otomatis saat user baru terdaftar di Supabase Auth
-- KEAMANAN KRITIS: role SELALU dipaksa 'client' (mencegah privilege escalation dari signup publik).
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
  v_is_anon BOOLEAN;
  v_alias TEXT;
BEGIN
  v_full_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'legal_full_name'), ''),
    NULLIF(trim(split_part(COALESCE(NEW.email, 'Pengguna'), '@', 1)), ''),
    'Pengguna Humind'
  );
  IF char_length(v_full_name) < 2 THEN
    v_full_name := 'Pengguna Humind';
  END IF;

  v_is_anon := COALESCE((NEW.raw_user_meta_data ->> 'is_anonymous')::boolean, true);
  v_alias := NULLIF(trim(NEW.raw_user_meta_data ->> 'alias_name'), '');
  IF v_is_anon AND v_alias IS NULL THEN
    v_alias := 'Kawan Biru';
  END IF;

  INSERT INTO public.profiles (
    id,
    email,
    legal_full_name,
    is_anonymous,
    alias_name,
    pathway,
    role
  )
  VALUES (
    NEW.id,
    lower(NEW.email),
    v_full_name,
    v_is_anon,
    v_alias,
    'mandiri',
    'client'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- 3. Trigger proteksi kolom sensitif di tabel profiles
-- Mencegah non-admin mengubah role, is_suspended, suspended_at, suspended_reason, email
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Izinkan jika dijalankan oleh service_role (backend admin / migrasi SQL Editor)
  IF current_setting('request.jwt.claim.role', true) = 'service_role'
     OR current_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- Jika user biasa mencoba mengubah kolom privileged
  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.is_suspended IS DISTINCT FROM OLD.is_suspended
     OR NEW.suspended_at IS DISTINCT FROM OLD.suspended_at
     OR NEW.suspended_reason IS DISTINCT FROM OLD.suspended_reason
     OR NEW.email IS DISTINCT FROM OLD.email THEN
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Tidak diizinkan mengubah role, status suspend, atau email secara langsung.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_prevent_escalation ON public.profiles;
CREATE TRIGGER trg_profiles_prevent_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- 4. Fungsi helper SECURITY DEFINER untuk kebijakan RLS (menghindari rekursi policy)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND is_suspended = false LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_suspended = false
  );
$$;

CREATE OR REPLACE FUNCTION public.current_psychologist_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pp.id
  FROM public.psychologist_profiles pp
  JOIN public.profiles p ON p.id = pp.user_id
  WHERE pp.user_id = auth.uid() AND p.is_suspended = false
  LIMIT 1;
$$;

-- 5. Index Kritis & Kinerja
-- Anti double-booking: hanya mengunci slot yang TIDAK dibatalkan
CREATE UNIQUE INDEX IF NOT EXISTS uq_psychologist_slot_active
  ON public.counseling_sessions (psychologist_id, scheduled_date, start_time)
  WHERE session_status <> 'cancelled';

-- Idempotency webhook payment gateway
CREATE UNIQUE INDEX IF NOT EXISTS uq_transactions_gateway_ref
  ON public.transactions (payment_gateway_ref)
  WHERE payment_gateway_ref IS NOT NULL;

-- Idempotency sinkronisasi mood logs dari localStorage
CREATE UNIQUE INDEX IF NOT EXISTS uq_mood_logs_user_local_id
  ON public.mood_logs (user_id, client_local_id)
  WHERE client_local_id IS NOT NULL;

-- Index pencarian umum
CREATE INDEX IF NOT EXISTS idx_profiles_role_suspended
  ON public.profiles (role, is_suspended);

CREATE INDEX IF NOT EXISTS idx_psychologist_profiles_public
  ON public.psychologist_profiles (verification_status, is_active);

CREATE INDEX IF NOT EXISTS idx_psychologist_schedules_lookup
  ON public.psychologist_schedules (psychologist_id, day_of_week, is_active);

CREATE INDEX IF NOT EXISTS idx_orders_user_created
  ON public.counseling_orders (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_order_status
  ON public.transactions (order_id, payment_status);

CREATE INDEX IF NOT EXISTS idx_sessions_psychologist_date
  ON public.counseling_sessions (psychologist_id, scheduled_date, start_time);

CREATE INDEX IF NOT EXISTS idx_sessions_order_status
  ON public.counseling_sessions (order_id, session_status);

CREATE INDEX IF NOT EXISTS idx_sessions_locked_expiry
  ON public.counseling_sessions (lock_expires_at)
  WHERE session_status = 'locked';

CREATE INDEX IF NOT EXISTS idx_chat_messages_session_time
  ON public.chat_messages (session_id, sent_at ASC);

CREATE INDEX IF NOT EXISTS idx_mood_logs_user_logged_at
  ON public.mood_logs (user_id, logged_at DESC);

CREATE INDEX IF NOT EXISTS idx_support_tickets_psychologist_status
  ON public.psychologist_support_tickets (psychologist_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_earnings_psychologist_status
  ON public.psychologist_earnings (psychologist_id, status);

CREATE INDEX IF NOT EXISTS idx_payouts_psychologist_status
  ON public.psychologist_payouts (psychologist_id, status, requested_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
  ON public.admin_audit_logs (created_at DESC);
