import { supabaseAdmin } from '../config/supabase.js';
import { env } from '../config/env.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getHealth = asyncHandler(async (_req, res) => {
  let dbStatus = 'disconnected';
  try {
    const { error } = await supabaseAdmin.from('specialties').select('id').limit(1);
    dbStatus = error ? 'error' : 'connected';
  } catch {
    dbStatus = 'error';
  }

  return sendSuccess(res, {
    message: dbStatus === 'connected' ? 'Humind Backend API sehat & terhubung ke Supabase.' : 'API berjalan, namun koneksi tabel Supabase belum siap (pastikan migrasi SQL sudah dijalankan).',
    data: {
      service: 'humind-backend',
      version: '1.0.0',
      environment: env.NODE_ENV,
      database: dbStatus,
      payment_provider: env.PAYMENT_PROVIDER,
      timestamp: new Date().toISOString(),
    },
  });
});
