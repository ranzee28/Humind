-- ============================================================================
-- Humind Database Migration 002: Core Tables
-- Selaras dengan PRD.md v1.6.0 & struktur data aktual frontend Humind
-- Sifat: Non-destruktif & idempotent (CREATE TABLE IF NOT EXISTS)
-- ============================================================================

-- 1. PROFILES (ekstensi 1:1 auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  legal_full_name TEXT NOT NULL CHECK (char_length(trim(legal_full_name)) >= 2),
  is_anonymous BOOLEAN NOT NULL DEFAULT true,
  alias_name TEXT,
  pathway public.account_pathway NOT NULL DEFAULT 'mandiri',
  phone_number TEXT,
  emergency_contact_name TEXT,
  emergency_contact_relation TEXT,
  emergency_contact_phone TEXT,
  role public.user_role NOT NULL DEFAULT 'client',
  is_suspended BOOLEAN NOT NULL DEFAULT false,
  suspended_at TIMESTAMPTZ,
  suspended_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. PSYCHOLOGIST_PROFILES (praktisi berizin SIPP)
-- Tanpa rating_avg / total_reviews publik sesuai Kode Etik Psikologi HIMPSI
CREATE TABLE IF NOT EXISTS public.psychologist_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name_with_title TEXT NOT NULL,
  sipp_number TEXT NOT NULL UNIQUE,
  sipp_expires_at DATE,
  sipp_document_url TEXT,
  verification_status public.psychologist_verification_status NOT NULL DEFAULT 'pending',
  clinical_role TEXT NOT NULL DEFAULT 'Psikolog Klinis',
  approach TEXT,
  languages TEXT NOT NULL DEFAULT 'ID',
  supported_methods JSONB NOT NULL DEFAULT '["chat","video"]'::jsonb,
  bio_summary TEXT,
  avatar_url TEXT,
  years_of_experience INT NOT NULL DEFAULT 0 CHECK (years_of_experience >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. SPECIALTIES (6 kategori masalah mahasiswa)
CREATE TABLE IF NOT EXISTS public.specialties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  tag TEXT,
  display_name TEXT NOT NULL,
  short_label TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. PSYCHOLOGIST_SPECIALTIES (pivot M:N)
CREATE TABLE IF NOT EXISTS public.psychologist_specialties (
  psychologist_id UUID NOT NULL REFERENCES public.psychologist_profiles(id) ON DELETE CASCADE,
  specialty_id UUID NOT NULL REFERENCES public.specialties(id) ON DELETE CASCADE,
  PRIMARY KEY (psychologist_id, specialty_id)
);

-- 5. PSYCHOLOGIST_SCHEDULES (template slot praktik rutin mingguan; 1=Senin..7=Minggu)
CREATE TABLE IF NOT EXISTS public.psychologist_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  psychologist_id UUID NOT NULL REFERENCES public.psychologist_profiles(id) ON DELETE CASCADE,
  day_of_week INT NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_schedule_time_order CHECK (end_time > start_time),
  CONSTRAINT uq_psychologist_schedule_slot UNIQUE (psychologist_id, day_of_week, start_time)
);

-- 6. COUNSELING_PACKAGES (tarif terstandar terpisah dari profil psikolog; durasi tetap 50 menit)
CREATE TABLE IF NOT EXISTS public.counseling_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  counseling_method public.counseling_method NOT NULL,
  session_count INT NOT NULL CHECK (session_count IN (1, 2, 4)),
  duration_minutes INT NOT NULL DEFAULT 50 CHECK (duration_minutes = 50),
  original_price_idr NUMERIC(12, 2) NOT NULL CHECK (original_price_idr >= 0),
  discount_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (discount_percentage IN (0, 10, 20)),
  final_price_idr NUMERIC(12, 2) NOT NULL CHECK (final_price_idr >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_package_method_count UNIQUE (counseling_method, session_count)
);

-- 7. COUNSELING_ORDERS (kuota paket multi-sesi)
CREATE TABLE IF NOT EXISTS public.counseling_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  package_id UUID NOT NULL REFERENCES public.counseling_packages(id) ON DELETE RESTRICT,
  total_sessions INT NOT NULL CHECK (total_sessions IN (1, 2, 4)),
  used_sessions INT NOT NULL DEFAULT 0 CHECK (used_sessions >= 0),
  remaining_sessions INT NOT NULL CHECK (remaining_sessions >= 0),
  order_status public.order_status NOT NULL DEFAULT 'pending_payment',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_order_quota_balance CHECK (used_sessions + remaining_sessions = total_sessions)
);

-- 8. TRANSACTIONS (tagihan QRIS / VA + log webhook)
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.counseling_orders(id) ON DELETE RESTRICT,
  payment_gateway_ref TEXT,
  payment_method TEXT NOT NULL,
  original_price_idr NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (original_price_idr >= 0),
  discount_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
  gross_amount_idr NUMERIC(12, 2) NOT NULL CHECK (gross_amount_idr >= 0),
  payment_status public.payment_status NOT NULL DEFAULT 'pending',
  payment_url TEXT,
  qr_payload TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  paid_at TIMESTAMPTZ,
  raw_response JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. COUNSELING_SESSIONS (sesi 50 menit, hold 15 menit, consent wajib)
-- Pencegahan double-booking memakai PARTIAL UNIQUE INDEX di migrasi 003
-- agar slot berstatus 'cancelled' tetap dapat dipesan ulang.
CREATE TABLE IF NOT EXISTS public.counseling_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.counseling_orders(id) ON DELETE RESTRICT,
  psychologist_id UUID NOT NULL REFERENCES public.psychologist_profiles(id) ON DELETE RESTRICT,
  session_number INT NOT NULL DEFAULT 1 CHECK (session_number BETWEEN 1 AND 4),
  scheduled_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  identity_mode public.identity_mode NOT NULL DEFAULT 'anonymous',
  client_display_name TEXT NOT NULL,
  informed_consent_accepted_at TIMESTAMPTZ NOT NULL,
  session_status public.session_status NOT NULL DEFAULT 'locked',
  is_crisis_alert BOOLEAN NOT NULL DEFAULT false,
  no_show_note TEXT,
  lock_expires_at TIMESTAMPTZ,
  webrtc_room_id TEXT UNIQUE,
  internal_feedback_score INT CHECK (internal_feedback_score BETWEEN 1 AND 5),
  internal_feedback_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_session_time_order CHECK (end_time > start_time)
);

-- 10. SESSION_SUMMARIES (rangkuman pasca-sesi yang dibagikan ke klien)
CREATE TABLE IF NOT EXISTS public.session_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL UNIQUE REFERENCES public.counseling_sessions(id) ON DELETE CASCADE,
  psychologist_id UUID NOT NULL REFERENCES public.psychologist_profiles(id) ON DELETE RESTRICT,
  key_takeaways TEXT NOT NULL,
  action_plan TEXT NOT NULL,
  coping_homework TEXT,
  recommended_follow_up BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. PRIVATE_CLINICAL_NOTES (terenkripsi at rest, KHUSUS psikolog terkait, TIDAK PERNAH tampil ke klien)
CREATE TABLE IF NOT EXISTS public.private_clinical_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL UNIQUE REFERENCES public.counseling_sessions(id) ON DELETE CASCADE,
  psychologist_id UUID NOT NULL REFERENCES public.psychologist_profiles(id) ON DELETE RESTRICT,
  risk_level public.clinical_risk_level NOT NULL DEFAULT 'low',
  observation_enc TEXT,
  clinical_hypothesis_enc TEXT,
  next_session_focus_enc TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. CHAT_MESSAGES (isi pesan terenkripsi AES-256-GCM oleh backend)
-- sender_id nullable khusus pesan 'system' dan 'crisis_card'
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.counseling_sessions(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('client', 'psychologist', 'system', 'crisis_card')),
  message_body_enc TEXT NOT NULL,
  is_crisis_alert BOOLEAN NOT NULL DEFAULT false,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. MOOD_LOGS (Daily Mood Tracker tersinkron ke akun login)
CREATE TABLE IF NOT EXISTS public.mood_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  client_local_id TEXT,
  mood_score INT NOT NULL CHECK (mood_score BETWEEN 1 AND 5),
  trigger_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  habit_water BOOLEAN NOT NULL DEFAULT false,
  habit_screen_break BOOLEAN NOT NULL DEFAULT false,
  habit_breathing BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. PSYCHOLOGIST_SUPPORT_TICKETS (tiket koordinasi ADM-YYYYMM-XXX)
CREATE TABLE IF NOT EXISTS public.psychologist_support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT NOT NULL UNIQUE,
  psychologist_id UUID NOT NULL REFERENCES public.psychologist_profiles(id) ON DELETE CASCADE,
  topic public.support_ticket_topic NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  reference_number TEXT,
  status public.support_ticket_status NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. PSYCHOLOGIST_PAYOUT_ACCOUNTS (rekening bank tujuan pencairan, nomor dienkripsi)
CREATE TABLE IF NOT EXISTS public.psychologist_payout_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  psychologist_id UUID NOT NULL UNIQUE REFERENCES public.psychologist_profiles(id) ON DELETE CASCADE,
  bank_name TEXT NOT NULL,
  account_number_enc TEXT NOT NULL,
  account_number_last4 TEXT NOT NULL,
  account_holder_name TEXT NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. PSYCHOLOGIST_PAYOUTS (riwayat pengajuan pencairan on-demand PAY-YYYYMM-XXX)
CREATE TABLE IF NOT EXISTS public.psychologist_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payout_number TEXT NOT NULL UNIQUE,
  psychologist_id UUID NOT NULL REFERENCES public.psychologist_profiles(id) ON DELETE RESTRICT,
  amount_idr NUMERIC(12, 2) NOT NULL CHECK (amount_idr >= 100000),
  bank_name TEXT NOT NULL,
  account_holder_name TEXT NOT NULL,
  account_number_last4 TEXT NOT NULL,
  status public.payout_status NOT NULL DEFAULT 'requested',
  transfer_ref TEXT,
  admin_note TEXT,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. PSYCHOLOGIST_EARNINGS (ledger bagi hasil per sesi; default OQ-10 80/20)
CREATE TABLE IF NOT EXISTS public.psychologist_earnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL UNIQUE REFERENCES public.counseling_sessions(id) ON DELETE RESTRICT,
  psychologist_id UUID NOT NULL REFERENCES public.psychologist_profiles(id) ON DELETE RESTRICT,
  payout_id UUID REFERENCES public.psychologist_payouts(id) ON DELETE SET NULL,
  net_price_idr NUMERIC(12, 2) NOT NULL CHECK (net_price_idr >= 0),
  share_percentage NUMERIC(5, 2) NOT NULL DEFAULT 80.00 CHECK (share_percentage >= 0 AND share_percentage <= 100),
  psychologist_share_idr NUMERIC(12, 2) NOT NULL CHECK (psychologist_share_idr >= 0),
  platform_fee_idr NUMERIC(12, 2) NOT NULL CHECK (platform_fee_idr >= 0),
  status public.earning_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. ADMIN_AUDIT_LOGS (rekam jejak keamanan OWASP ASVS untuk aksi admin sensitif)
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
