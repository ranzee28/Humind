import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
  AUTH_EXPIRED_EVENT,
  clearAuthTokens,
  hasAuthToken,
  setAuthTokens,
} from '../lib/apiClient';
import { authApi, mapBackendUser } from '../lib/humindApi';
import { getSavedPractitionerAvatar } from '../utils/practitionerAvatars';

const SESSION_KEY = 'humind_auth_session_v1';

export const EMERGENCY_RELATIONS = [
  'Orang Tua / Wali',
  'Saudara Kandung',
  'Pasangan',
  'Teman Dekat',
  'Dosen Wali / Kerabat',
  'Lainnya',
];

export const CALM_ALIAS_SUGGESTIONS = [
  'Kawan Biru',
  'Pelajar Rehat',
  'Awan Tenang',
  'Senja Teduh',
  'Langit Pagi',
  'Daun Muda',
  'Bintang Utara',
  'Rintik Hujan',
];

const BLOCKED_ALIAS_KEYWORDS = [
  'anjing',
  'bangsat',
  'bajingan',
  'kontol',
  'memek',
  'ngentot',
  'tolol',
  'goblok',
  'bodoh',
  'babi',
  'jancok',
  'asu',
  'tai',
  'fuck',
  'shit',
  'bitch',
  'nazi',
  'teroris',
  'bunuh',
  'sara',
];

export function validatePhone(rawPhone, { required = false } = {}) {
  const trimmed = (rawPhone || '').trim();
  if (!trimmed) {
    return required ? 'Masukkan nomor telepon yang valid.' : '';
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15) {
    return 'Nomor telepon harus terdiri dari 9–15 digit angka.';
  }
  if (!/^[0-9+\-\s()]+$/.test(trimmed)) {
    return 'Nomor telepon hanya boleh berisi angka, spasi, +, atau tanda hubung.';
  }
  return '';
}

export function validateAlias(rawAlias) {
  const trimmed = (rawAlias || '').trim();
  if (trimmed.length < 2) {
    return 'Nama samaran minimal 2 karakter.';
  }
  if (trimmed.length > 28) {
    return 'Nama samaran maksimal 28 karakter.';
  }
  const normalized = trimmed.toLowerCase().replace(/[^a-z0-9\s]/g, '');
  const hasBlocked = BLOCKED_ALIAS_KEYWORDS.some((word) => {
    const pattern = new RegExp(`(^|\\s)${word}(\\s|$)`, 'i');
    return pattern.test(normalized) || normalized.includes(word);
  });
  if (hasBlocked) {
    return 'Nama samaran mengandung kata yang tidak sesuai etika ruang aman. Pilih nama lain.';
  }
  return '';
}

function readCachedUser() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function normalizeUserSession(rawUser) {
  if (!rawUser) return null;
  const role = rawUser.role || 'client';
  const rawEmergency = rawUser.emergencyContact || {};
  const resolvedAvatarUrl =
    role === 'psychologist' && rawUser.psychologistId
      ? rawUser.avatarUrl || getSavedPractitionerAvatar(rawUser.psychologistId, '')
      : rawUser.avatarUrl || '';

  return {
    ...rawUser,
    role,
    avatarUrl: resolvedAvatarUrl || '',
    phoneNumber: rawUser.phoneNumber || '',
    emergencyContact: {
      name: rawEmergency.name || '',
      relation: rawEmergency.relation || '',
      phone: rawEmergency.phone || '',
    },
  };
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    if (!hasAuthToken()) return null;
    return normalizeUserSession(readCachedUser());
  });
  const [isHydrating, setIsHydrating] = useState(() => hasAuthToken());

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [user]);

  const refreshUser = useCallback(async () => {
    if (!hasAuthToken()) {
      setUser(null);
      return null;
    }
    try {
      const res = await authApi.getMe();
      const mapped = normalizeUserSession(mapBackendUser(res?.data));
      setUser(mapped);
      return mapped;
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        clearAuthTokens();
        setUser(null);
      }
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (!hasAuthToken()) {
      setIsHydrating(false);
      return undefined;
    }
    refreshUser().finally(() => {
      if (active) setIsHydrating(false);
    });
    return () => {
      active = false;
    };
  }, [refreshUser]);

  useEffect(() => {
    const onExpired = () => {
      clearAuthTokens();
      setUser(null);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  const register = useCallback(async ({ fullName, email, password, isAnonymous, alias }) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();
    const cleanAlias = isAnonymous ? (alias || '').trim() || 'Kawan Biru' : undefined;

    try {
      const res = await authApi.register({
        legal_full_name: cleanName,
        email: cleanEmail,
        password,
        is_anonymous: Boolean(isAnonymous),
        alias_name: cleanAlias,
      });

      const data = res?.data || {};
      if (data.session?.access_token) {
        setAuthTokens(data.session);
        const mapped = normalizeUserSession(mapBackendUser(data.user));
        setUser(mapped);
        return { ok: true, user: mapped, requiresEmailVerification: false };
      }

      if (data.requires_email_verification) {
        return {
          ok: true,
          user: null,
          requiresEmailVerification: true,
          email: cleanEmail,
          message:
            res?.message ||
            'Akun berhasil dibuat. Silakan cek kotak masuk emailmu untuk konfirmasi sebelum masuk.',
        };
      }

      return { ok: false, error: 'Registrasi belum menghasilkan sesi aktif. Silakan masuk.' };
    } catch (err) {
      return {
        ok: false,
        error: err?.message || 'Gagal mendaftarkan akun. Silakan coba lagi.',
      };
    }
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await authApi.login({ email: cleanEmail, password });
      const data = res?.data || {};
      if (!data.session?.access_token || !data.user) {
        return { ok: false, error: 'Respons login tidak lengkap dari server.' };
      }
      setAuthTokens(data.session);
      const mapped = normalizeUserSession(mapBackendUser(data.user));
      setUser(mapped);
      return { ok: true, user: mapped };
    } catch (err) {
      return {
        ok: false,
        error: err?.message || 'Email atau kata sandi tidak sesuai.',
      };
    }
  }, []);

  const updateIdentity = useCallback(
    async ({ isAnonymous, alias }) => {
      if (!user) return { ok: false, error: 'Belum masuk akun.' };
      if (isAnonymous) {
        const aliasError = validateAlias(alias);
        if (aliasError) return { ok: false, error: aliasError };
      }

      try {
        const res = await authApi.updateMyIdentity({
          is_anonymous: Boolean(isAnonymous),
          alias_name: isAnonymous ? alias.trim() : undefined,
        });
        const mapped = normalizeUserSession(mapBackendUser(res?.data));
        setUser(mapped);
        return { ok: true, user: mapped };
      } catch (err) {
        return { ok: false, error: err?.message || 'Gagal menyimpan identitas.' };
      }
    },
    [user]
  );

  const updateProfile = useCallback(
    async ({ fullName, phoneNumber, isAnonymous, alias, emergencyContact, avatarUrl }) => {
      if (!user) return { ok: false, error: 'Belum masuk akun.' };

      // Sinkronisasi avatar lokal untuk portal praktisi setelah PUT /psychologist/profile
      if (
        avatarUrl !== undefined &&
        fullName === undefined &&
        phoneNumber === undefined &&
        isAnonymous === undefined &&
        alias === undefined &&
        emergencyContact === undefined
      ) {
        const next = normalizeUserSession({ ...user, avatarUrl });
        setUser(next);
        return { ok: true, user: next };
      }

      const payload = {};
      if (fullName !== undefined) {
        const clean = fullName.trim();
        if (clean.length < 2) {
          return { ok: false, error: 'Nama lengkap legal minimal 2 karakter.' };
        }
        payload.legal_full_name = clean;
      }

      if (phoneNumber !== undefined) {
        const cleanPhone = phoneNumber.trim();
        const phoneErr = validatePhone(cleanPhone, { required: false });
        if (phoneErr) return { ok: false, error: phoneErr };
        payload.phone_number = cleanPhone;
      }

      if (isAnonymous !== undefined) {
        payload.is_anonymous = Boolean(isAnonymous);
      }

      if (alias !== undefined) {
        const cleanAlias = alias.trim();
        const effectiveAnon = isAnonymous !== undefined ? Boolean(isAnonymous) : user.isAnonymous;
        if (effectiveAnon) {
          const aliasErr = validateAlias(cleanAlias);
          if (aliasErr) return { ok: false, error: aliasErr };
        }
        payload.alias_name = cleanAlias;
      }

      if (emergencyContact !== undefined) {
        const cleanName = (emergencyContact.name || '').trim();
        const cleanRelation = (emergencyContact.relation || '').trim();
        const cleanPhone = (emergencyContact.phone || '').trim();

        if (cleanName || cleanPhone) {
          if (cleanName.length < 2) {
            return { ok: false, error: 'Nama kontak darurat minimal 2 karakter.' };
          }
          const ePhoneErr = validatePhone(cleanPhone, { required: true });
          if (ePhoneErr) {
            return { ok: false, error: `Kontak darurat: ${ePhoneErr}` };
          }
        }

        payload.emergency_contact = {
          name: cleanName,
          relation: cleanRelation,
          phone: cleanPhone,
        };
      }

      try {
        const res = await authApi.updateMe(payload);
        const mapped = normalizeUserSession(mapBackendUser(res?.data));
        setUser(mapped);
        return { ok: true, user: mapped };
      } catch (err) {
        return { ok: false, error: err?.message || 'Gagal memperbarui profil akun.' };
      }
    },
    [user]
  );

  const changePassword = useCallback(
    async ({ currentPassword, newPassword }) => {
      if (!user) return { ok: false, error: 'Belum masuk akun.' };
      if (!newPassword || newPassword.length < 6) {
        return { ok: false, error: 'Kata sandi baru minimal 6 karakter.' };
      }
      if (newPassword === currentPassword) {
        return { ok: false, error: 'Kata sandi baru harus berbeda dari sebelumnya.' };
      }

      try {
        await authApi.changePassword({
          current_password: currentPassword,
          new_password: newPassword,
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err?.message || 'Gagal memperbarui kata sandi.' };
      }
    },
    [user]
  );

  const logout = useCallback(async () => {
    try {
      if (hasAuthToken()) {
        await authApi.logout();
      }
    } catch {
      // Tetap bersihkan sesi lokal walaupun server sedang tidak terjangkau
    } finally {
      clearAuthTokens();
      setUser(null);
    }
  }, []);

  const value = useMemo(() => {
    const role = user?.role || null;
    const isPsychologist = role === 'psychologist';
    const isAdmin = role === 'admin';
    const isClient = role === 'client';

    const displayName = user
      ? isPsychologist
        ? user.fullName
        : user.isAnonymous
          ? user.alias || 'Kawan Biru'
          : user.fullName
      : '';

    return {
      user,
      role,
      isClient,
      isPsychologist,
      isAdmin,
      isAuthenticated: Boolean(user),
      isHydrating,
      displayName,
      register,
      login,
      updateIdentity,
      updateProfile,
      changePassword,
      refreshUser,
      logout,
    };
  }, [
    user,
    isHydrating,
    register,
    login,
    updateIdentity,
    updateProfile,
    changePassword,
    refreshUser,
    logout,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
