import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../middlewares/errorHandler.js';
import { logAdminAudit } from '../utils/audit.js';

export async function getAdminOverview() {
  const [
    clientsRes,
    suspendedRes,
    psyRes,
    pendingTicketsRes,
    pendingPayoutsRes,
    sessionsRes,
    ordersPaidRes,
  ] = await Promise.all([
    supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'client'),
    supabaseAdmin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'client')
      .eq('is_suspended', true),
    supabaseAdmin.from('psychologist_profiles').select('id, verification_status'),
    supabaseAdmin
      .from('psychologist_support_tickets')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending'),
    supabaseAdmin
      .from('psychologist_payouts')
      .select('id, amount_idr')
      .in('status', ['requested', 'processing']),
    supabaseAdmin.from('counseling_sessions').select('id, session_status'),
    supabaseAdmin
      .from('transactions')
      .select('gross_amount_idr')
      .eq('payment_status', 'paid'),
  ]);

  const psychologists = psyRes.data || [];
  const sessions = sessionsRes.data || [];
  const pendingPayouts = pendingPayoutsRes.data || [];
  const paidTransactions = ordersPaidRes.data || [];

  return {
    total_clients: clientsRes.count || 0,
    suspended_clients: suspendedRes.count || 0,
    psychologists: {
      total: psychologists.length,
      verified: psychologists.filter((p) => p.verification_status === 'verified').length,
      pending: psychologists.filter((p) => p.verification_status === 'pending').length,
      expired: psychologists.filter((p) => p.verification_status === 'expired').length,
      suspended: psychologists.filter((p) => p.verification_status === 'suspended').length,
    },
    pending_tickets: pendingTicketsRes.count || 0,
    pending_payouts_count: pendingPayouts.length,
    pending_payouts_amount_idr: pendingPayouts.reduce((acc, p) => acc + Number(p.amount_idr), 0),
    sessions: {
      total: sessions.length,
      scheduled: sessions.filter((s) => s.session_status === 'scheduled').length,
      completed: sessions.filter((s) => s.session_status === 'completed').length,
      no_show: sessions.filter((s) => s.session_status === 'no_show').length,
    },
    gross_revenue_idr: paidTransactions.reduce((acc, t) => acc + Number(t.gross_amount_idr), 0),
  };
}

export async function listAuditLogs({ page = 1, limit = 20, action }) {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabaseAdmin
    .from('admin_audit_logs')
    .select('*, profiles ( id, email, legal_full_name )', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (action) query = query.eq('action', action);

  const { data, error, count } = await query;
  if (error) throw new AppError(500, 'Gagal memuat audit log.');
  return { items: data || [], pagination: { page, limit, total: count || 0 } };
}

// ======================= CLIENT MANAGEMENT (Daftar & Suspend) =======================

export async function listClients({ page = 1, limit = 20, search, suspended }) {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabaseAdmin
    .from('profiles')
    .select(
      'id, email, legal_full_name, is_anonymous, alias_name, pathway, phone_number, is_suspended, suspended_at, suspended_reason, created_at, updated_at',
      { count: 'exact' }
    )
    .eq('role', 'client')
    .order('created_at', { ascending: false })
    .range(from, to);

  if (suspended === 'true') query = query.eq('is_suspended', true);
  if (suspended === 'false') query = query.eq('is_suspended', false);
  if (search) {
    const clean = search.replace(/[%,()]/g, '').trim();
    if (clean) {
      query = query.or(`email.ilike.%${clean}%,legal_full_name.ilike.%${clean}%,alias_name.ilike.%${clean}%`);
    }
  }

  const { data, error, count } = await query;
  if (error) throw new AppError(500, 'Gagal memuat daftar akun klien.');
  return { items: data || [], pagination: { page, limit, total: count || 0 } };
}

export async function getClientById(clientId) {
  const { data: profile, error } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .eq('id', clientId)
    .eq('role', 'client')
    .maybeSingle();

  if (error || !profile) throw new AppError(404, 'Akun klien tidak ditemukan.');

  const { count: totalOrders } = await supabaseAdmin
    .from('counseling_orders')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', clientId);

  return {
    ...profile,
    total_orders: totalOrders || 0,
  };
}

export async function setClientSuspended(adminUser, clientId, { is_suspended, reason }, ipAddress) {
  const { data: target, error: findErr } = await supabaseAdmin
    .from('profiles')
    .select('id, role, email, is_suspended')
    .eq('id', clientId)
    .maybeSingle();

  if (findErr || !target) throw new AppError(404, 'Akun pengguna tidak ditemukan.');
  if (target.role !== 'client') {
    throw new AppError(400, 'Endpoint ini khusus untuk suspend/unsuspend akun client.');
  }

  const updateData = is_suspended
    ? {
        is_suspended: true,
        suspended_at: new Date().toISOString(),
        suspended_reason: reason || 'Dinonaktifkan oleh administrator Humind.',
      }
    : {
        is_suspended: false,
        suspended_at: null,
        suspended_reason: null,
      };

  const { data: updated, error: updateErr } = await supabaseAdmin
    .from('profiles')
    .update(updateData)
    .eq('id', clientId)
    .select('id, email, legal_full_name, role, is_suspended, suspended_at, suspended_reason, updated_at')
    .single();

  if (updateErr) throw new AppError(500, 'Gagal memperbarui status suspend klien.');

  // Sinkronkan ban_duration di Supabase Auth agar token/login langsung diblokir di lapis Auth
  await supabaseAdmin.auth.admin.updateUserById(clientId, {
    ban_duration: is_suspended ? '876000h' : 'none',
  });

  await logAdminAudit({
    actorId: adminUser.id,
    action: is_suspended ? 'client.suspend' : 'client.unsuspend',
    targetType: 'profile',
    targetId: clientId,
    metadata: { reason: updateData.suspended_reason },
    ipAddress,
  });

  return updated;
}

// ======================= PSYCHOLOGIST ONBOARDING & SIPP =======================

export async function listAllPsychologists() {
  const { data, error } = await supabaseAdmin
    .from('psychologist_profiles')
    .select(
      `
      *,
      profiles ( email, is_suspended ),
      psychologist_specialties ( specialties ( slug, display_name ) ),
      psychologist_payout_accounts ( bank_name, account_holder_name, account_number_last4, verified )
    `
    )
    .order('created_at', { ascending: false });

  if (error) throw new AppError(500, 'Gagal memuat daftar psikolog.');
  return data;
}

export async function createPsychologistAccount(adminUser, payload, ipAddress) {
  const { data: specs, error: specErr } = await supabaseAdmin
    .from('specialties')
    .select('id, slug')
    .in('slug', payload.specialty_slugs);

  if (specErr || !specs || specs.length === 0) {
    throw new AppError(400, 'Slug spesialisasi tidak valid.');
  }

  // 1. Buat akun di Supabase Auth (terkonfirmasi langsung oleh admin - Opsi A)
  const { data: createdAuth, error: authErr } = await supabaseAdmin.auth.admin.createUser({
    email: payload.email,
    password: payload.temporary_password,
    email_confirm: true,
    user_metadata: {
      legal_full_name: payload.full_name_with_title,
      is_anonymous: false,
    },
  });

  if (authErr || !createdAuth?.user) {
    throw new AppError(400, authErr?.message || 'Gagal membuat akun Supabase Auth psikolog.');
  }

  const userId = createdAuth.user.id;

  // 2. Promosikan profile menjadi role 'psychologist'
  await supabaseAdmin
    .from('profiles')
    .update({ role: 'psychologist', pathway: 'partner', is_anonymous: false })
    .eq('id', userId);

  // 3. Simpan entitas psychologist_profiles (selaras skema dual-tier v2.0.0)
  const providerType = payload.provider_type || 'psychologist';
  const isCounselor = providerType === 'counselor';
  const generatedSlug =
    payload.slug ||
    `${String(payload.full_name_with_title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')}-${userId.slice(0, 6)}`;
  const experienceRange = isCounselor
    ? null
    : payload.experience_range || (payload.years_of_experience >= 5 ? '5+' : '0-4');

  const { data: psy, error: psyErr } = await supabaseAdmin
    .from('psychologist_profiles')
    .insert({
      user_id: userId,
      slug: generatedSlug,
      provider_type: providerType,
      experience_range: experienceRange,
      full_name_with_title: payload.full_name_with_title,
      license_type: isCounselor ? null : payload.license_type || null,
      sipp_number: isCounselor ? null : payload.sipp_number || null,
      str_number: isCounselor ? null : payload.str_number || null,
      sipp_expires_at: isCounselor ? null : payload.sipp_expires_at || null,
      sipp_document_url: isCounselor ? null : payload.sipp_document_url || null,
      verification_status: payload.verification_status,
      clinical_role: payload.clinical_role || (isCounselor ? 'Konselor Sebaya' : 'Psikolog'),
      approach: payload.approach || null,
      approach_slugs: Array.isArray(payload.approach_slugs) ? payload.approach_slugs : [],
      approach_custom: payload.approach_custom || null,
      languages: payload.languages,
      supported_methods: payload.supported_methods,
      bio_summary: payload.bio_summary || null,
      avatar_url: payload.avatar_url || null,
      years_of_experience: isCounselor ? 0 : payload.years_of_experience,
      is_active: true,
    })
    .select('*')
    .single();

  if (psyErr) {
    await supabaseAdmin.auth.admin.deleteUser(userId);
    if (psyErr.code === '23505') {
      throw new AppError(409, 'Nomor SIPP sudah terdaftar.');
    }
    throw new AppError(500, 'Gagal menyimpan profil psikolog.');
  }

  await supabaseAdmin
    .from('psychologist_specialties')
    .insert(specs.map((s) => ({ psychologist_id: psy.id, specialty_id: s.id })));

  await logAdminAudit({
    actorId: adminUser.id,
    action: 'psychologist.create',
    targetType: 'psychologist_profile',
    targetId: psy.id,
    metadata: { email: payload.email, sipp_number: payload.sipp_number },
    ipAddress,
  });

  return psy;
}

export async function updatePsychologistVerification(adminUser, psyId, payload, ipAddress) {
  const { data, error } = await supabaseAdmin
    .from('psychologist_profiles')
    .update(payload)
    .eq('id', psyId)
    .select('*')
    .single();

  if (error || !data) {
    throw new AppError(error?.code === '23505' ? 409 : 404, error?.code === '23505' ? 'Nomor SIPP sudah dipakai.' : 'Profil psikolog tidak ditemukan.');
  }

  await logAdminAudit({
    actorId: adminUser.id,
    action: 'psychologist.verify_update',
    targetType: 'psychologist_profile',
    targetId: psyId,
    metadata: payload,
    ipAddress,
  });

  return data;
}

// ======================= MASTER DATA (SPECIALTIES & PACKAGES) =======================

export async function createSpecialty(adminUser, payload, ipAddress) {
  const { data, error } = await supabaseAdmin
    .from('specialties')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') throw new AppError(409, 'Slug spesialisasi sudah digunakan.');
    throw new AppError(500, 'Gagal membuat spesialisasi.');
  }

  await logAdminAudit({
    actorId: adminUser.id,
    action: 'specialty.create',
    targetType: 'specialty',
    targetId: data.id,
    metadata: { slug: data.slug },
    ipAddress,
  });
  return data;
}

export async function updateSpecialty(adminUser, id, payload, ipAddress) {
  const { data, error } = await supabaseAdmin
    .from('specialties')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) throw new AppError(404, 'Spesialisasi tidak ditemukan.');

  await logAdminAudit({
    actorId: adminUser.id,
    action: 'specialty.update',
    targetType: 'specialty',
    targetId: id,
    metadata: payload,
    ipAddress,
  });
  return data;
}

export async function deleteSpecialty(adminUser, id, ipAddress) {
  const { error, count } = await supabaseAdmin
    .from('specialties')
    .delete({ count: 'exact' })
    .eq('id', id);

  if (error) throw new AppError(500, 'Gagal menghapus spesialisasi.');
  if (!count) throw new AppError(404, 'Spesialisasi tidak ditemukan.');

  await logAdminAudit({
    actorId: adminUser.id,
    action: 'specialty.delete',
    targetType: 'specialty',
    targetId: id,
    ipAddress,
  });
  return { deleted: true };
}

export async function createPackage(adminUser, payload, ipAddress) {
  const final_price_idr = Math.round(
    payload.original_price_idr * (1 - payload.discount_percentage / 100)
  );
  const { data, error } = await supabaseAdmin
    .from('counseling_packages')
    .insert({
      pricing_tier: payload.pricing_tier || 'psychologist',
      provider_type: payload.provider_type || 'psychologist',
      experience_range:
        payload.provider_type === 'counselor'
          ? null
          : payload.experience_range || (payload.pricing_tier === 'psychologist_experienced' ? '5+' : '0-4'),
      counseling_method: payload.counseling_method,
      session_count: payload.session_count,
      original_price_idr: payload.original_price_idr,
      discount_percentage: payload.discount_percentage,
      is_active: payload.is_active ?? true,
      duration_minutes: 50,
      final_price_idr,
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') throw new AppError(409, 'Kombinasi tier, metode & jumlah sesi sudah ada.');
    throw new AppError(500, 'Gagal menambahkan paket.');
  }

  await logAdminAudit({
    actorId: adminUser.id,
    action: 'package.create',
    targetType: 'counseling_package',
    targetId: data.id,
    metadata: payload,
    ipAddress,
  });
  return data;
}

export async function updatePackage(adminUser, id, payload, ipAddress) {
  const { data: current } = await supabaseAdmin
    .from('counseling_packages')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (!current) throw new AppError(404, 'Paket tidak ditemukan.');

  const original = payload.original_price_idr ?? Number(current.original_price_idr);
  const discount = payload.discount_percentage ?? Number(current.discount_percentage);
  const final_price_idr = Math.round(original * (1 - discount / 100));

  const { data, error } = await supabaseAdmin
    .from('counseling_packages')
    .update({
      original_price_idr: original,
      discount_percentage: discount,
      final_price_idr,
      is_active: payload.is_active ?? current.is_active,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new AppError(500, 'Gagal memperbarui paket.');

  await logAdminAudit({
    actorId: adminUser.id,
    action: 'package.update',
    targetType: 'counseling_package',
    targetId: id,
    metadata: payload,
    ipAddress,
  });
  return data;
}

// ======================= TICKETS & FINANCE =======================

export async function listAllSupportTickets(statusFilter) {
  let query = supabaseAdmin
    .from('psychologist_support_tickets')
    .select('*, psychologist_profiles ( id, full_name_with_title, sipp_number )')
    .order('created_at', { ascending: false });

  if (statusFilter) query = query.eq('status', statusFilter);

  const { data, error } = await query;
  if (error) throw new AppError(500, 'Gagal memuat daftar tiket.');
  return data;
}

export async function updateSupportTicket(adminUser, id, { status, admin_note }, ipAddress) {
  const { data, error } = await supabaseAdmin
    .from('psychologist_support_tickets')
    .update({ status, admin_note: admin_note || null })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) throw new AppError(404, 'Tiket tidak ditemukan.');

  await logAdminAudit({
    actorId: adminUser.id,
    action: 'ticket.update',
    targetType: 'support_ticket',
    targetId: id,
    metadata: { status },
    ipAddress,
  });
  return data;
}

export async function verifyPayoutAccount(adminUser, psychologistId, { verified }, ipAddress) {
  const { data, error } = await supabaseAdmin
    .from('psychologist_payout_accounts')
    .update({ verified })
    .eq('psychologist_id', psychologistId)
    .select('id, psychologist_id, bank_name, account_holder_name, account_number_last4, verified, updated_at')
    .single();

  if (error || !data) throw new AppError(404, 'Rekening bank psikolog tidak ditemukan.');

  await logAdminAudit({
    actorId: adminUser.id,
    action: 'payout_account.verify',
    targetType: 'payout_account',
    targetId: data.id,
    metadata: { psychologist_id: psychologistId, verified },
    ipAddress,
  });
  return data;
}

export async function listAllPayouts(statusFilter) {
  let query = supabaseAdmin
    .from('psychologist_payouts')
    .select('*, psychologist_profiles ( id, full_name_with_title, sipp_number )')
    .order('requested_at', { ascending: false });

  if (statusFilter) query = query.eq('status', statusFilter);

  const { data, error } = await query;
  if (error) throw new AppError(500, 'Gagal memuat daftar pengajuan pencairan.');
  return data;
}

export async function updatePayoutStatus(adminUser, payoutId, { status, transfer_ref, admin_note }, ipAddress) {
  const { data: current } = await supabaseAdmin
    .from('psychologist_payouts')
    .select('*')
    .eq('id', payoutId)
    .maybeSingle();

  if (!current) throw new AppError(404, 'Data pencairan tidak ditemukan.');
  if (current.status === 'paid_out' || current.status === 'rejected') {
    throw new AppError(400, `Pencairan berstatus '${current.status}' sudah final dan tidak dapat diubah.`);
  }

  const updateData = {
    status,
    transfer_ref: transfer_ref || current.transfer_ref,
    admin_note: admin_note || current.admin_note,
    paid_at: status === 'paid_out' ? new Date().toISOString() : current.paid_at,
  };

  const { data: updated, error } = await supabaseAdmin
    .from('psychologist_payouts')
    .update(updateData)
    .eq('id', payoutId)
    .select('*')
    .single();

  if (error) throw new AppError(500, 'Gagal memperbarui status pencairan.');

  if (status === 'paid_out' || status === 'processing') {
    await supabaseAdmin
      .from('psychologist_earnings')
      .update({ status })
      .eq('payout_id', payoutId);
  } else if (status === 'rejected') {
    // Kembalikan saldo earning ke 'available' agar psikolog bisa mengajukan ulang
    await supabaseAdmin
      .from('psychologist_earnings')
      .update({ status: 'available', payout_id: null })
      .eq('payout_id', payoutId);
  }

  await logAdminAudit({
    actorId: adminUser.id,
    action: `payout.${status}`,
    targetType: 'psychologist_payout',
    targetId: payoutId,
    metadata: { status, amount_idr: Number(current.amount_idr) },
    ipAddress,
  });

  return updated;
}

export async function listAllTransactions(statusFilter) {
  let query = supabaseAdmin
    .from('transactions')
    .select(
      `
      id, order_id, payment_gateway_ref, payment_method, original_price_idr,
      discount_percentage, gross_amount_idr, payment_status, payment_url,
      expires_at, paid_at, created_at,
      counseling_orders ( id, order_number, order_status, user_id, total_sessions )
    `
    )
    .order('created_at', { ascending: false });

  if (statusFilter) query = query.eq('payment_status', statusFilter);

  const { data, error } = await query;
  if (error) throw new AppError(500, 'Gagal memuat daftar transaksi.');
  return data || [];
}

export async function listAllSessions(statusFilter) {
  let query = supabaseAdmin
    .from('counseling_sessions')
    .select(
      `
      id, order_id, psychologist_id, session_number, scheduled_date, start_time,
      end_time, identity_mode, client_display_name, session_status,
      is_crisis_alert, no_show_note, created_at,
      counseling_orders ( order_number, total_sessions, counseling_packages ( counseling_method, pricing_tier ) ),
      psychologist_profiles ( id, full_name_with_title, provider_type )
    `
    )
    .order('scheduled_date', { ascending: false })
    .order('start_time', { ascending: false });

  if (statusFilter) query = query.eq('session_status', statusFilter);

  const { data, error } = await query;
  if (error) throw new AppError(500, 'Gagal memuat daftar jadwal sesi.');
  return data || [];
}
