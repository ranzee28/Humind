-- ============================================================================
-- Humind Database Migration 001: Extensions & Enum Types
-- Reference: PRD.md v1.6.0 & Frontend aktual (React + Vite)
-- Engine   : PostgreSQL 15+ (Supabase Native)
-- Sifat    : Idempotent (aman dijalankan ulang)
-- ============================================================================

-- Ekstensi UUID kriptografis (gen_random_uuid)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper blok idempotent untuk membuat ENUM hanya jika belum ada
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('client', 'psychologist', 'admin');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.account_pathway AS ENUM ('mandiri', 'partner');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.counseling_method AS ENUM ('chat', 'call', 'video');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.identity_mode AS ENUM ('real_name', 'anonymous');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.order_status AS ENUM ('pending_payment', 'paid', 'completed', 'cancelled', 'expired');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM ('pending', 'paid', 'failed', 'expired', 'refunded');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.session_status AS ENUM ('locked', 'scheduled', 'ongoing', 'completed', 'cancelled', 'no_show');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.psychologist_verification_status AS ENUM ('pending', 'verified', 'expired', 'suspended');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.clinical_risk_level AS ENUM ('low', 'moderate', 'high');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.support_ticket_topic AS ENUM ('sipp', 'emergency_reschedule', 'technical', 'payout', 'other');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.support_ticket_status AS ENUM ('pending', 'in_progress', 'resolved');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.earning_status AS ENUM ('pending', 'holding', 'available', 'requested', 'processing', 'paid_out');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.payout_status AS ENUM ('requested', 'processing', 'paid_out', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
