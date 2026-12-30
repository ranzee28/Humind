import { supabasePublic, supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../middlewares/errorHandler.js';

function mapProfileResponse(profile, psychologistProfile = null) {
  return {
    id: profile.id,
    email: profile.email,
    role: profile.role,
    pathway: profile.pathway,
    full_name: profile.legal_full_name,
    legal_full_name: profile.legal_full_name,
    is_anonymous: profile.is_anonymous,
    alias_name: profile.alias_name || 'Kawan Biru',
    phone_number: profile.phone_number || '',
    emergency_contact: {
      name: profile.emergency_contact_name || '',
      relation: profile.emergency_contact_relation || '',
      phone: profile.emergency_contact_phone || '',
    },
    is_suspended: Boolean(profile.is_suspended),
    psychologist_id: psychologistProfile?.id || null,
    psychologist_profile: psychologistProfile || null,
    created_at: profile.created_at,
    updated_at: profile.updated_at,
  };
}

export async function registerUser({ legal_full_name, email, password, is_anonymous, alias_name }) {
  const cleanAlias = is_anonymous ? (alias_name || '').trim() || 'Kawan Biru' : null;

  const { data, error } = await supabasePublic.auth.signUp({
    email,
    password,
    options: {
      data: {
        legal_full_name,
        is_anonymous,
        alias_name: cleanAlias,
      },
    },
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('already registered') || msg.includes('already exists')) {
      throw new AppError(409, 'Email ini sudah terdaftar. Silakan masuk dengan akun Anda.');
    }
    throw new AppError(400, error.message || 'Gagal mendaftarkan akun.');
  }

  if (!data?.user) {
    throw new AppError(500, 'Registrasi gagal diproses oleh layanan autentikasi.');
  }

  // Pastikan profil sudah terbentuk (fallback jika trigger belum sempat berjalan)
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .maybeSingle();

  const requiresEmailVerification = !data.session;

  return {
    requires_email_verification: requiresEmailVerification,
    user: profile
      ? mapProfileResponse(profile)
      : {
          id: data.user.id,
          email: data.user.email,
          role: 'client',
          pathway: 'mandiri',
          legal_full_name,
          is_anonymous,
          alias_name: cleanAlias || 'Kawan Biru',
        },
    session: data.session
      ? {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
          expires_in: data.session.expires_in,
          expires_at: data.session.expires_at,
          token_type: 'Bearer',
        }
      : null,
  };
}

export async function loginUser({ email, password }) {
  const { data, error } = await supabasePublic.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data?.session || !data?.user) {
    const rawMsg = (error?.message || '').toLowerCase();
    if (rawMsg.includes('email not confirmed')) {
      throw new AppError(403, 'Email belum dikonfirmasi. Silakan cek kotak masuk email Anda terlebih dahulu.');
    }
    throw new AppError(401, 'Email atau kata sandi tidak sesuai.');
  }

  const { data: profile, error: profileErr } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .single();

  if (profileErr || !profile) {
    throw new AppError(403, 'Profil akun tidak ditemukan.');
  }

  if (profile.is_suspended) {
    throw new AppError(
      403,
      'Akun Anda sedang dinonaktifkan sementara oleh tim Humind. Hubungi dukungan resmi untuk bantuan.'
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

  return {
    user: mapProfileResponse(profile, psychologistProfile),
    session: {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_in: data.session.expires_in,
      expires_at: data.session.expires_at,
      token_type: 'Bearer',
    },
  };
}

export async function refreshUserSession({ refresh_token }) {
  const { data, error } = await supabasePublic.auth.refreshSession({ refresh_token });
  if (error || !data?.session) {
    throw new AppError(401, 'Refresh token tidak valid atau sudah kedaluwarsa.');
  }
  return {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_in: data.session.expires_in,
    expires_at: data.session.expires_at,
    token_type: 'Bearer',
  };
}

export async function logoutUser(accessToken) {
  try {
    await supabaseAdmin.auth.admin.signOut(accessToken, 'local');
  } catch {
    // Tetap sukses di sisi client agar sesi lokal selalu dibersihkan
  }
  return { logged_out: true };
}

export async function changeUserPassword(user, { current_password, new_password }) {
  // Verifikasi kata sandi lama terlebih dahulu (standar OWASP ASVS)
  const { error: verifyErr } = await supabasePublic.auth.signInWithPassword({
    email: user.email,
    password: current_password,
  });

  if (verifyErr) {
    throw new AppError(400, 'Kata sandi saat ini tidak sesuai.');
  }

  const { error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
    password: new_password,
  });

  if (updateErr) {
    throw new AppError(400, updateErr.message || 'Gagal memperbarui kata sandi.');
  }

  return { updated: true };
}

export async function getOwnProfile(user) {
  return mapProfileResponse(user, user.psychologistProfile);
}

export async function updateOwnIdentity(user, { is_anonymous, alias_name }) {
  const payload = {
    is_anonymous: Boolean(is_anonymous),
    alias_name: is_anonymous ? alias_name.trim() : user.alias_name || 'Kawan Biru',
  };

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .update(payload)
    .eq('id', user.id)
    .select('*')
    .single();

  if (error) {
    throw new AppError(500, 'Gagal menyimpan preferensi identitas.');
  }

  return mapProfileResponse(data, user.psychologistProfile);
}

export async function updateOwnProfile(user, payload) {
  const updateFields = {};
  if (payload.legal_full_name !== undefined) {
    updateFields.legal_full_name = payload.legal_full_name;
  }
  if (payload.phone_number !== undefined) {
    updateFields.phone_number = payload.phone_number || null;
  }
  if (payload.is_anonymous !== undefined) {
    updateFields.is_anonymous = payload.is_anonymous;
  }
  if (payload.alias_name !== undefined) {
    updateFields.alias_name = payload.alias_name || user.alias_name || 'Kawan Biru';
  }
  if (payload.emergency_contact !== undefined) {
    updateFields.emergency_contact_name = payload.emergency_contact.name || null;
    updateFields.emergency_contact_relation = payload.emergency_contact.relation || null;
    updateFields.emergency_contact_phone = payload.emergency_contact.phone || null;
  }

  if (Object.keys(updateFields).length === 0) {
    return mapProfileResponse(user, user.psychologistProfile);
  }

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .update(updateFields)
    .eq('id', user.id)
    .select('*')
    .single();

  if (error) {
    throw new AppError(500, 'Gagal memperbarui profil pengguna.');
  }

  return mapProfileResponse(data, user.psychologistProfile);
}

/**
 * Mengirim tautan reset password ke email pengguna via Supabase Auth.
 * Selalu mengembalikan respons sukses generik untuk mencegah email enumeration.
 */
export async function requestPasswordReset({ email, redirect_to }) {
  const options = redirect_to ? { redirectTo: redirect_to } : undefined;
  const { error } = await supabasePublic.auth.resetPasswordForEmail(email, options);

  // Jangan membocorkan apakah email terdaftar atau tidak (kecuali error rate limit)
  if (error && error.message?.toLowerCase().includes('rate limit')) {
    throw new AppError(429, 'Terlalu banyak permintaan reset kata sandi. Silakan tunggu beberapa menit.');
  }

  return { requested: true };
}

/**
 * Menyelesaikan reset password menggunakan recovery access_token atau code dari link email.
 */
export async function confirmPasswordReset({ new_password, access_token, code }) {
  let userId = null;

  if (access_token) {
    const { data, error } = await supabaseAdmin.auth.getUser(access_token);
    if (error || !data?.user) {
      throw new AppError(400, 'Tautan reset kata sandi tidak valid atau sudah kedaluwarsa.');
    }
    userId = data.user.id;
  } else if (code) {
    const { data, error } = await supabasePublic.auth.exchangeCodeForSession(code);
    if (error || !data?.user) {
      throw new AppError(400, 'Kode reset kata sandi tidak valid atau sudah kedaluwarsa.');
    }
    userId = data.user.id;
  }

  if (!userId) {
    throw new AppError(400, 'Token pemulihan kata sandi wajib diisi.');
  }

  const { error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(userId, {
    password: new_password,
  });

  if (updateErr) {
    throw new AppError(400, updateErr.message || 'Gagal memperbarui kata sandi baru.');
  }

  return { reset: true };
}
