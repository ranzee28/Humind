import { supabasePublic, supabaseAdmin } from '../config/supabase.js';
import { AppError } from './errorHandler.js';

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice(7).trim();
  return token || null;
}

/**
 * Verifikasi JWT memakai Supabase Auth (`auth.getUser(token)`), bukan jsonwebtoken manual.
 * Keunggulan: langsung mendeteksi token yang sudah logout/dicabut atau key yang dirotasi.
 */
export async function authenticate(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError(401, 'Akses ditolak. Token autentikasi tidak ditemukan.');
    }

    const { data: authData, error: authError } = await supabasePublic.auth.getUser(token);
    if (authError || !authData?.user) {
      throw new AppError(401, 'Sesi tidak valid atau sudah berakhir. Silakan masuk kembali.');
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select(
        'id, email, legal_full_name, is_anonymous, alias_name, pathway, phone_number, emergency_contact_name, emergency_contact_relation, emergency_contact_phone, role, is_suspended, suspended_at, suspended_reason, created_at, updated_at'
      )
      .eq('id', authData.user.id)
      .single();

    if (profileError || !profile) {
      throw new AppError(403, 'Profil pengguna tidak ditemukan.');
    }

    if (profile.is_suspended) {
      throw new AppError(
        403,
        'Akun Anda sedang dinonaktifkan sementara oleh tim Humind. Hubungi dukungan resmi untuk informasi lebih lanjut.'
      );
    }

    let psychologistProfile = null;
    if (profile.role === 'psychologist') {
      const { data: psy } = await supabaseAdmin
        .from('psychologist_profiles')
        .select('id, sipp_number, verification_status, is_active, sipp_expires_at, full_name_with_title, avatar_url')
        .eq('user_id', profile.id)
        .maybeSingle();
      psychologistProfile = psy || null;
    }

    req.accessToken = token;
    req.authUser = authData.user;
    req.user = {
      ...profile,
      psychologistId: psychologistProfile?.id || null,
      psychologistProfile,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}
