import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../middlewares/errorHandler.js';

export async function listMoodLogs(userId, limit = 30) {
  const { data, error } = await supabaseAdmin
    .from('mood_logs')
    .select('*')
    .eq('user_id', userId)
    .order('logged_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new AppError(500, 'Gagal memuat riwayat Daily Mood Tracker.');
  }
  return data;
}

export async function createMoodLog(userId, payload) {
  const row = {
    user_id: userId,
    client_local_id: payload.client_local_id || null,
    mood_score: payload.mood_score,
    trigger_tags: payload.trigger_tags.slice(0, 3),
    habit_water: payload.habit_water,
    habit_screen_break: payload.habit_screen_break,
    habit_breathing: payload.habit_breathing,
    notes: payload.notes || null,
    logged_at: payload.logged_at || new Date().toISOString(),
  };

  const { data, error } = await supabaseAdmin
    .from('mood_logs')
    .insert(row)
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new AppError(409, 'Catatan mood ini sudah tersinkron sebelumnya.');
    }
    throw new AppError(500, 'Gagal menyimpan catatan mood.');
  }
  return data;
}

export async function syncMoodLogs(userId, logs) {
  const rows = logs.map((item) => ({
    user_id: userId,
    client_local_id: item.client_local_id || null,
    mood_score: item.mood_score,
    trigger_tags: item.trigger_tags.slice(0, 3),
    habit_water: item.habit_water,
    habit_screen_break: item.habit_screen_break,
    habit_breathing: item.habit_breathing,
    notes: item.notes || null,
    logged_at: item.logged_at || new Date().toISOString(),
  }));

  const { data, error } = await supabaseAdmin
    .from('mood_logs')
    .upsert(rows, { onConflict: 'user_id,client_local_id', ignoreDuplicates: true })
    .select('*');

  if (error) {
    throw new AppError(500, 'Gagal menyinkronkan catatan mood.');
  }
  return { synced_count: (data || []).length, logs: data || [] };
}

export async function deleteMoodLog(userId, logId) {
  const { error, count } = await supabaseAdmin
    .from('mood_logs')
    .delete({ count: 'exact' })
    .eq('id', logId)
    .eq('user_id', userId);

  if (error) {
    throw new AppError(500, 'Gagal menghapus catatan mood.');
  }
  if (!count) {
    throw new AppError(404, 'Catatan mood tidak ditemukan.');
  }
  return { deleted: true };
}
