import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { getSavedPractitionerAvatar } from '../utils/practitionerAvatars';

const SESSION_KEY = 'humind_auth_session_v1';
const USERS_KEY = 'humind_auth_users_v1';

/**
 * Akun psikolog mitra terverifikasi SIPP (simulasi Opsi A: dibuatkan admin setelah verifikasi SIPP).
 * Terhubung ke MOCK_PSYCHOLOGISTS di src/data/specialties.js.
 */
export const SEEDED_PSYCHOLOGIST_ACCOUNTS = [
  {
    id: 'usr-psy-01',
    psychologistId: 'psy-01',
    role: 'psychologist',
    providerType: 'psychologist',
    fullName: 'Nadia Larasati, M.Psi., Psikolog',
    sippNumber: 'SIPP 2024-08-1123',
    avatarUrl: '/images/psychologist-session.jpg',
    email: 'psikolog@humind.id',
    password: 'password123', // Demo mock only
    pathway: 'partner',
    isAnonymous: false,
    alias: '',
    createdAt: '2026-01-10T08:00:00.000Z',
  },
  {
    id: 'usr-psy-02',
    psychologistId: 'psy-02',
    role: 'psychologist',
    providerType: 'psychologist',
    fullName: 'Dimas Satria, M.Psi., Psikolog',
    sippNumber: 'SIPP 2023-11-0982',
    avatarUrl: '/images/psychologist-dimas.jpg',
    email: 'dimas.psikolog@humind.id',
    password: 'password123',
    pathway: 'partner',
    isAnonymous: false,
    alias: '',
    createdAt: '2026-01-12T08:00:00.000Z',
  },
  {
    id: 'usr-psy-03',
    psychologistId: 'psy-03',
    role: 'psychologist',
    providerType: 'psychologist',
    fullName: 'Aulia Rahma, M.Psi., Psikolog',
    sippNumber: 'SIPP 2022-04-0541',
    avatarUrl: '/images/psychologist-aulia.jpg',
    email: 'aulia.psikolog@humind.id',
    password: 'password123',
    pathway: 'partner',
    isAnonymous: false,
    alias: '',
    createdAt: '2026-01-15T08:00:00.000Z',
  },
  {
    id: 'usr-csl-01',
    psychologistId: 'csl-01',
    role: 'psychologist',
    providerType: 'counselor',
    fullName: 'Raka Pratama, S.Pd.',
    sippNumber: '',
    avatarUrl: '',
    email: 'konselor@humind.id',
    password: 'password123',
    pathway: 'partner',
    isAnonymous: false,
    alias: '',
    createdAt: '2026-01-20T08:00:00.000Z',
  },
];

export const SEEDED_ADMIN_ACCOUNTS = [
  {
    id: 'usr-admin-01',
    role: 'admin',
    fullName: 'Administrator Humind',
    email: 'admin@humind.id',
    password: 'admin123',
    isAnonymous: false,
    alias: '',
    createdAt: '2026-12-24T08:00:00.000Z',
  },
];


export const SEEDED_CLIENT_ACCOUNTS = [
  {
    id: 'usr-demo',
    role: 'client',
    fullName: 'Nadia Putri',
    email: 'mahasiswa@humind.id',
    password: 'password123',
    pathway: 'mandiri',
    isAnonymous: true,
    alias: 'Kawan Biru',
    phoneNumber: '0812-3456-7890',
    emergencyContact: {
      name: 'Rina Wijaya',
      relation: 'Orang Tua / Wali',
      phone: '0813-9876-5432',
    },
    createdAt: '2026-10-12T08:00:00.000Z',
    updatedAt: '2026-12-10T11:20:00.000Z',
  },
];

const EMERGENCY_RELATIONS = [
  'Orang Tua / Wali',
  'Saudara Kandung',
  'Pasangan',
  'Teman Dekat',
  'Dosen Wali / Kerabat',
  'Lainnya',
];

export { EMERGENCY_RELATIONS };

function normalizeUserSession(rawUser) {
  if (!rawUser) return null;
  const role = rawUser.role || 'client';
  const rawEmergency = rawUser.emergencyContact || {};
  const resolvedAvatarUrl =
    role === 'psychologist' && rawUser.psychologistId
      ? getSavedPractitionerAvatar(rawUser.psychologistId, rawUser.avatarUrl || '')
      : rawUser.avatarUrl || '';
  return {
    ...rawUser,
    role,
    avatarUrl: resolvedAvatarUrl || rawUser.avatarUrl || '',
    phoneNumber: rawUser.phoneNumber || '',
    emergencyContact: {
      name: rawEmergency.name || '',
      relation: rawEmergency.relation || '',
      phone: rawEmergency.phone || '',
    },
  };
}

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

// Basic client-side moderation blacklist per PRD 1.1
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

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => normalizeUserSession(readJson(SESSION_KEY, null)));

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

  const register = ({ fullName, email, password, isAnonymous, alias }) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();
    const cleanAlias = isAnonymous ? (alias || '').trim() || 'Kawan Biru' : '';

    const users = readJson(USERS_KEY, []);
    if (
  users.some((u) => u.email === cleanEmail) ||
  SEEDED_PSYCHOLOGIST_ACCOUNTS.some((u) => u.email === cleanEmail) ||
  SEEDED_ADMIN_ACCOUNTS.some((u) => u.email === cleanEmail)
    ) {
      return { ok: false, error: 'Email ini sudah terdaftar. Silakan masuk dengan akunmu.' };
    }

    const newUser = {
      id: `usr-${Date.now()}`,
      role: 'client',
      fullName: cleanName,
      email: cleanEmail,
      password, // Local demo mock only — backend will hash with bcrypt/argon2
      pathway: 'mandiri',
      isAnonymous: Boolean(isAnonymous),
      alias: cleanAlias || 'Kawan Biru',
      phoneNumber: '',
      emergencyContact: { name: '', relation: '', phone: '' },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(USERS_KEY, JSON.stringify([...users, newUser]));
    } catch {
      // Ignore storage quota errors
    }

    const { password: _omitted, ...publicSession } = newUser;
    setUser(publicSession);
    return { ok: true, user: publicSession };
  };


const login = ({ email, password }) => {
  const cleanEmail = email.trim().toLowerCase();
  const users = readJson(USERS_KEY, []);

  const matched =
    SEEDED_ADMIN_ACCOUNTS.find(
      (u) => u.email === cleanEmail
    ) ||
    SEEDED_PSYCHOLOGIST_ACCOUNTS.find(
      (u) => u.email === cleanEmail
    ) ||
    users.find(
      (u) => u.email === cleanEmail
    ) ||
    SEEDED_CLIENT_ACCOUNTS.find(
      (u) => u.email === cleanEmail
    );

  if (!matched) {
    return {
      ok: false,
      error: 'Akun belum terdaftar. Periksa kembali emailmu atau buat akun baru.',
    };
  }

  if (matched.password !== password) {
    return {
      ok: false,
      error: 'Kata sandi tidak sesuai. Silakan coba lagi.',
    };
  }

  const { password: _omitted, ...publicSession } = matched;
  const normalized = normalizeUserSession(publicSession);

  setUser(normalized);

  return {
    ok: true,
    user: normalized,
  };
};


  const loginDemo = () => {
    const users = readJson(USERS_KEY, []);
    const savedDemo = users.find((u) => u.id === 'usr-demo');
    const demoUser = savedDemo
      ? normalizeUserSession(savedDemo)
      : {
          id: 'usr-demo',
          role: 'client',
          fullName: 'Nadia Putri',
          email: 'mahasiswa@humind.id',
          pathway: 'mandiri',
          isAnonymous: true,
          alias: 'Kawan Biru',
          phoneNumber: '0812-3456-7890',
          emergencyContact: {
            name: 'Rina Wijaya',
            relation: 'Orang Tua / Wali',
            phone: '0813-9876-5432',
          },
          createdAt: '2026-10-12T08:00:00.000Z',
          updatedAt: '2026-12-10T11:20:00.000Z',
        };
    setUser(demoUser);
    return { ok: true, user: demoUser };
  };

  const loginDemoPsychologist = (psychologistId = 'psy-01') => {
    const seeded =
      SEEDED_PSYCHOLOGIST_ACCOUNTS.find((acc) => acc.psychologistId === psychologistId) ||
      SEEDED_PSYCHOLOGIST_ACCOUNTS[0];
    const { password: _omitted, ...publicSession } = seeded;
    const normalized = normalizeUserSession(publicSession);
    setUser(normalized);
    return { ok: true, user: normalized };
  };

  const syncUserToRegistry = (updatedUser, patchExtra = {}) => {
    const users = readJson(USERS_KEY, []);
    const exists = users.some((u) => u.id === updatedUser.id);
    let nextUsers;
    if (exists) {
      nextUsers = users.map((u) =>
        u.id === updatedUser.id
          ? {
              ...u,
              fullName: updatedUser.fullName,
              isAnonymous: updatedUser.isAnonymous,
              alias: updatedUser.alias,
              phoneNumber: updatedUser.phoneNumber,
              emergencyContact: updatedUser.emergencyContact,
              updatedAt: updatedUser.updatedAt,
              ...patchExtra,
            }
          : u
      );
    } else if (updatedUser.id === 'usr-demo') {
      nextUsers = [...users, { ...updatedUser, ...patchExtra }];
    } else {
      nextUsers = users;
    }

    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(nextUsers));
    } catch {
      // Ignore storage errors
    }
  };

  const updateIdentity = ({ isAnonymous, alias }) => {
    if (!user) return { ok: false, error: 'Belum masuk akun.' };
    if (isAnonymous) {
      const aliasError = validateAlias(alias);
      if (aliasError) return { ok: false, error: aliasError };
    }

    const updated = {
      ...user,
      isAnonymous: Boolean(isAnonymous),
      alias: isAnonymous ? alias.trim() : user.alias || 'Kawan Biru',
      updatedAt: new Date().toISOString(),
    };
    setUser(updated);
    syncUserToRegistry(updated);

    return { ok: true, user: updated };
  };

  const updateProfile = ({ fullName, phoneNumber, isAnonymous, alias, emergencyContact, avatarUrl }) => {
    if (!user) return { ok: false, error: 'Belum masuk akun.' };

    const nextFullName = fullName !== undefined ? fullName.trim() : user.fullName;
    if (nextFullName.length < 2) {
      return { ok: false, error: 'Nama lengkap legal minimal 2 karakter.' };
    }

    const nextIsAnonymous = isAnonymous !== undefined ? Boolean(isAnonymous) : user.isAnonymous;
    const nextAlias = alias !== undefined ? alias.trim() : user.alias;
    if (nextIsAnonymous) {
      const aliasErr = validateAlias(nextAlias);
      if (aliasErr) return { ok: false, error: aliasErr };
    }

    const nextPhone = phoneNumber !== undefined ? phoneNumber.trim() : user.phoneNumber || '';
    const phoneErr = validatePhone(nextPhone, { required: false });
    if (phoneErr) return { ok: false, error: phoneErr };

    let nextEmergency = user.emergencyContact || { name: '', relation: '', phone: '' };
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

      nextEmergency = {
        name: cleanName,
        relation: cleanRelation,
        phone: cleanPhone,
      };
    }

    const updated = {
      ...user,
      fullName: nextFullName,
      avatarUrl: avatarUrl !== undefined ? avatarUrl : user.avatarUrl,
      isAnonymous: nextIsAnonymous,
      alias: nextIsAnonymous ? nextAlias : user.alias || 'Kawan Biru',
      phoneNumber: nextPhone,
      emergencyContact: nextEmergency,
      updatedAt: new Date().toISOString(),
    };
    setUser(updated);
    if (user.role !== 'psychologist') {
      syncUserToRegistry(updated);
    }

    return { ok: true, user: updated };
  };

  const changePassword = ({ currentPassword, newPassword }) => {
    if (!user) return { ok: false, error: 'Belum masuk akun.' };
    if (user.id === 'usr-demo') {
      return {
        ok: false,
        error: 'Kata sandi akun demo tidak dapat diubah. Gunakan pendaftaran akun baru untuk mencoba fitur ini.',
      };
    }
    const users = readJson(USERS_KEY, []);
    const matched = users.find((u) => u.id === user.id);
    if (!matched) {
      return { ok: false, error: 'Data akun tidak ditemukan di perangkat ini.' };
    }
    if (matched.password !== currentPassword) {
      return { ok: false, error: 'Kata sandi saat ini tidak sesuai.' };
    }
    if (!newPassword || newPassword.length < 6) {
      return { ok: false, error: 'Kata sandi baru minimal 6 karakter.' };
    }
    if (newPassword === currentPassword) {
      return { ok: false, error: 'Kata sandi baru harus berbeda dari sebelumnya.' };
    }

    const updatedAt = new Date().toISOString();
    const updatedUser = { ...user, updatedAt };
    setUser(updatedUser);
    syncUserToRegistry(updatedUser, { password: newPassword });

    return { ok: true };
  };

  const logout = () => {
    setUser(null);
  };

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
      displayName,
      register,
      login,
      loginDemo,
      loginDemoPsychologist,
      updateIdentity,
      updateProfile,
      changePassword,
      logout,
    };
  }, [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
