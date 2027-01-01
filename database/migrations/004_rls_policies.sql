-- ============================================================================
-- Humind Database Migration 004: Row Level Security (RLS) Policies
-- Lapisan pertahanan kedua (defense-in-depth) selain middleware backend Node.js
-- ============================================================================

-- Aktifkan RLS pada seluruh tabel
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.psychologist_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.specialties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.psychologist_specialties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.psychologist_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.counseling_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.counseling_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.counseling_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_clinical_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mood_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.psychologist_support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.psychologist_payout_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.psychologist_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.psychologist_earnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- 1. PROFILES
DROP POLICY IF EXISTS profiles_select_own_or_admin ON public.profiles;
CREATE POLICY profiles_select_own_or_admin ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS profiles_update_own_or_admin ON public.profiles;
CREATE POLICY profiles_update_own_or_admin ON public.profiles
  FOR UPDATE USING ((id = auth.uid() AND is_suspended = false) OR public.is_admin())
  WITH CHECK ((id = auth.uid() AND is_suspended = false) OR public.is_admin());

-- 2. SPECIALTIES (publik baca, admin tulis)
DROP POLICY IF EXISTS specialties_select_public ON public.specialties;
CREATE POLICY specialties_select_public ON public.specialties
  FOR SELECT USING (true);

DROP POLICY IF EXISTS specialties_manage_admin ON public.specialties;
CREATE POLICY specialties_manage_admin ON public.specialties
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 3. COUNSELING_PACKAGES (publik baca yang aktif, admin tulis)
DROP POLICY IF EXISTS packages_select_public ON public.counseling_packages;
CREATE POLICY packages_select_public ON public.counseling_packages
  FOR SELECT USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS packages_manage_admin ON public.counseling_packages;
CREATE POLICY packages_manage_admin ON public.counseling_packages
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 4. PSYCHOLOGIST_PROFILES
DROP POLICY IF EXISTS psy_profiles_select_public_or_owner ON public.psychologist_profiles;
CREATE POLICY psy_profiles_select_public_or_owner ON public.psychologist_profiles
  FOR SELECT USING (
    (verification_status = 'verified' AND is_active = true AND (sipp_expires_at IS NULL OR sipp_expires_at >= CURRENT_DATE))
    OR user_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS psy_profiles_manage_admin ON public.psychologist_profiles;
CREATE POLICY psy_profiles_manage_admin ON public.psychologist_profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 5. PSYCHOLOGIST_SPECIALTIES
DROP POLICY IF EXISTS psy_specialties_select_public ON public.psychologist_specialties;
CREATE POLICY psy_specialties_select_public ON public.psychologist_specialties
  FOR SELECT USING (true);

DROP POLICY IF EXISTS psy_specialties_manage_owner_or_admin ON public.psychologist_specialties;
CREATE POLICY psy_specialties_manage_owner_or_admin ON public.psychologist_specialties
  FOR ALL USING (psychologist_id = public.current_psychologist_id() OR public.is_admin())
  WITH CHECK (psychologist_id = public.current_psychologist_id() OR public.is_admin());

-- 6. PSYCHOLOGIST_SCHEDULES
DROP POLICY IF EXISTS psy_schedules_select_public_or_owner ON public.psychologist_schedules;
CREATE POLICY psy_schedules_select_public_or_owner ON public.psychologist_schedules
  FOR SELECT USING (
    is_active = true
    OR psychologist_id = public.current_psychologist_id()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS psy_schedules_manage_owner_or_admin ON public.psychologist_schedules;
CREATE POLICY psy_schedules_manage_owner_or_admin ON public.psychologist_schedules
  FOR ALL USING (psychologist_id = public.current_psychologist_id() OR public.is_admin())
  WITH CHECK (psychologist_id = public.current_psychologist_id() OR public.is_admin());

-- 7. COUNSELING_ORDERS (tulis dikendalikan backend service role)
DROP POLICY IF EXISTS orders_select_own_or_admin ON public.counseling_orders;
CREATE POLICY orders_select_own_or_admin ON public.counseling_orders
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

-- 8. TRANSACTIONS (tulis dikendalikan backend service role / webhook)
DROP POLICY IF EXISTS transactions_select_own_or_admin ON public.transactions;
CREATE POLICY transactions_select_own_or_admin ON public.transactions
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.counseling_orders o
      WHERE o.id = transactions.order_id AND o.user_id = auth.uid()
    )
  );

-- 9. COUNSELING_SESSIONS
DROP POLICY IF EXISTS sessions_select_participants_or_admin ON public.counseling_sessions;
CREATE POLICY sessions_select_participants_or_admin ON public.counseling_sessions
  FOR SELECT USING (
    public.is_admin()
    OR psychologist_id = public.current_psychologist_id()
    OR EXISTS (
      SELECT 1 FROM public.counseling_orders o
      WHERE o.id = counseling_sessions.order_id AND o.user_id = auth.uid()
    )
  );

-- 10. SESSION_SUMMARIES (dibagikan ke klien terkait)
DROP POLICY IF EXISTS summaries_select_participants_or_admin ON public.session_summaries;
CREATE POLICY summaries_select_participants_or_admin ON public.session_summaries
  FOR SELECT USING (
    public.is_admin()
    OR psychologist_id = public.current_psychologist_id()
    OR EXISTS (
      SELECT 1 FROM public.counseling_sessions s
      JOIN public.counseling_orders o ON o.id = s.order_id
      WHERE s.id = session_summaries.session_id AND o.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS summaries_write_owner_psy ON public.session_summaries;
CREATE POLICY summaries_write_owner_psy ON public.session_summaries
  FOR ALL USING (psychologist_id = public.current_psychologist_id())
  WITH CHECK (psychologist_id = public.current_psychologist_id());

-- 11. PRIVATE_CLINICAL_NOTES (MUTLAK hanya psikolog terkait; ditolak untuk klien)
DROP POLICY IF EXISTS private_notes_owner_psy_only ON public.private_clinical_notes;
CREATE POLICY private_notes_owner_psy_only ON public.private_clinical_notes
  FOR ALL USING (psychologist_id = public.current_psychologist_id())
  WITH CHECK (psychologist_id = public.current_psychologist_id());

-- 12. CHAT_MESSAGES (peserta sesi terkait)
DROP POLICY IF EXISTS chat_messages_select_participants ON public.chat_messages;
CREATE POLICY chat_messages_select_participants ON public.chat_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.counseling_sessions s
      JOIN public.counseling_orders o ON o.id = s.order_id
      WHERE s.id = chat_messages.session_id
        AND (o.user_id = auth.uid() OR s.psychologist_id = public.current_psychologist_id())
    )
  );

DROP POLICY IF EXISTS chat_messages_insert_participants ON public.chat_messages;
CREATE POLICY chat_messages_insert_participants ON public.chat_messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.counseling_sessions s
      JOIN public.counseling_orders o ON o.id = s.order_id
      WHERE s.id = chat_messages.session_id
        AND (o.user_id = auth.uid() OR s.psychologist_id = public.current_psychologist_id())
    )
  );

-- 13. MOOD_LOGS (milik klien sendiri)
DROP POLICY IF EXISTS mood_logs_owner_all ON public.mood_logs;
CREATE POLICY mood_logs_owner_all ON public.mood_logs
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- 14. PSYCHOLOGIST_SUPPORT_TICKETS
DROP POLICY IF EXISTS tickets_select_owner_or_admin ON public.psychologist_support_tickets;
CREATE POLICY tickets_select_owner_or_admin ON public.psychologist_support_tickets
  FOR SELECT USING (psychologist_id = public.current_psychologist_id() OR public.is_admin());

DROP POLICY IF EXISTS tickets_insert_owner ON public.psychologist_support_tickets;
CREATE POLICY tickets_insert_owner ON public.psychologist_support_tickets
  FOR INSERT WITH CHECK (psychologist_id = public.current_psychologist_id());

DROP POLICY IF EXISTS tickets_update_admin ON public.psychologist_support_tickets;
CREATE POLICY tickets_update_admin ON public.psychologist_support_tickets
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 15. PSYCHOLOGIST_PAYOUT_ACCOUNTS
DROP POLICY IF EXISTS payout_accounts_select_owner_or_admin ON public.psychologist_payout_accounts;
CREATE POLICY payout_accounts_select_owner_or_admin ON public.psychologist_payout_accounts
  FOR SELECT USING (psychologist_id = public.current_psychologist_id() OR public.is_admin());

DROP POLICY IF EXISTS payout_accounts_manage_owner_or_admin ON public.psychologist_payout_accounts;
CREATE POLICY payout_accounts_manage_owner_or_admin ON public.psychologist_payout_accounts
  FOR ALL USING (psychologist_id = public.current_psychologist_id() OR public.is_admin())
  WITH CHECK (psychologist_id = public.current_psychologist_id() OR public.is_admin());

-- 16. PSYCHOLOGIST_PAYOUTS
DROP POLICY IF EXISTS payouts_select_owner_or_admin ON public.psychologist_payouts;
CREATE POLICY payouts_select_owner_or_admin ON public.psychologist_payouts
  FOR SELECT USING (psychologist_id = public.current_psychologist_id() OR public.is_admin());

DROP POLICY IF EXISTS payouts_update_admin ON public.psychologist_payouts;
CREATE POLICY payouts_update_admin ON public.psychologist_payouts
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 17. PSYCHOLOGIST_EARNINGS (tulis dikendalikan backend service role)
DROP POLICY IF EXISTS earnings_select_owner_or_admin ON public.psychologist_earnings;
CREATE POLICY earnings_select_owner_or_admin ON public.psychologist_earnings
  FOR SELECT USING (psychologist_id = public.current_psychologist_id() OR public.is_admin());

-- 18. ADMIN_AUDIT_LOGS (baca hanya admin; tulis dikendalikan backend service role)
DROP POLICY IF EXISTS audit_logs_select_admin ON public.admin_audit_logs;
CREATE POLICY audit_logs_select_admin ON public.admin_audit_logs
  FOR SELECT USING (public.is_admin());
