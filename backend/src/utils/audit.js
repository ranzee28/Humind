import { supabaseAdmin } from '../config/supabase.js';
import { logger } from '../config/logger.js';

/**
 * Mencatat aksi sensitif admin ke tabel admin_audit_logs (OWASP ASVS Logging).
 * Tidak pernah melempar error ke caller agar alur utama tidak terganggu,
 * namun tetap menulis warning jika pencatatan gagal.
 */
export async function logAdminAudit({ actorId, action, targetType, targetId = null, metadata = {}, ipAddress = null }) {
  try {
    const { error } = await supabaseAdmin.from('admin_audit_logs').insert({
      actor_id: actorId || null,
      action,
      target_type: targetType,
      target_id: targetId ? String(targetId) : null,
      metadata,
      ip_address: ipAddress || null,
    });
    if (error) {
      logger.warn({ action, targetType, err: error.message }, 'Gagal menulis admin_audit_logs');
    }
  } catch (err) {
    logger.warn({ action, targetType, err: err.message }, 'Exception saat menulis admin_audit_logs');
  }
}
