/**
 * Pengelolaan foto profil praktisi Humind.
 * - Mengompresi & memotong otomatis foto menjadi persegi 400×400 JPEG.
 * - Mengunggah langsung ke Supabase Storage bucket `practitioner-avatars`
 *   (path: `<user_id>/avatar.jpg`) bila `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` tersedia.
 * - Fallback otomatis ke localStorage bila Storage belum dikonfigurasi / ditolak RLS.
 */
import { getAuthTokens } from '../lib/apiClient';

const AVATARS_STORAGE_KEY = 'humind_practitioner_avatars_v1';
const STORAGE_BUCKET = 'practitioner-avatars';
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function readAvatarMap() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(AVATARS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getSavedPractitionerAvatar(practitionerId, fallbackUrl = '') {
  if (!practitionerId) return fallbackUrl;
  const map = readAvatarMap();
  return map[practitionerId] || fallbackUrl;
}

export function hasCustomPractitionerAvatar(practitionerId) {
  if (!practitionerId) return false;
  const map = readAvatarMap();
  return Boolean(map[practitionerId]);
}

export function savePractitionerAvatar(practitionerId, avatarUrl) {
  if (typeof window === 'undefined' || !practitionerId) return;
  try {
    const map = readAvatarMap();
    if (avatarUrl && String(avatarUrl).startsWith('data:image/')) {
      map[practitionerId] = avatarUrl;
    } else {
      delete map[practitionerId];
    }
    window.localStorage.setItem(AVATARS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function compressAvatarToBlob(file, targetSize = 400) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('File gambar tidak ditemukan.'));
      return;
    }
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      reject(new Error('Format foto harus JPG, PNG, atau WebP.'));
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      reject(new Error('Ukuran foto maksimal 5 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File gambar tidak valid atau rusak.'));
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
            return;
          }

          // Center-top square crop so faces stay framed cleanly
          const side = Math.min(img.width, img.height);
          const sx = Math.max(0, (img.width - side) / 2);
          const sy = Math.max(0, (img.height - side) * 0.2);

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetSize, targetSize);
          ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

          const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
          canvas.toBlob(
            (blob) => {
              resolve({ blob, dataUrl });
            },
            'image/jpeg',
            0.86
          );
        } catch {
          reject(new Error('Gagal memproses foto profil.'));
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function compressAvatarImage(file, targetSize = 400) {
  const { dataUrl } = await compressAvatarToBlob(file, targetSize);
  return dataUrl;
}

/**
 * Mengunggah foto profil praktisi ke Supabase Storage (`practitioner-avatars/<userId>/avatar.jpg`).
 * Menggunakan anon/publishable key + JWT user aktif (aman untuk frontend, menghormati Storage RLS).
 */
export async function uploadPractitionerAvatarToSupabase({ file, userId }) {
  const { blob, dataUrl } = await compressAvatarToBlob(file, 400);

  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
  const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const accessToken = getAuthTokens()?.access_token || '';

  if (!supabaseUrl || !supabaseAnonKey || !accessToken || !userId || !blob) {
    return {
      url: dataUrl,
      storageMode: 'local',
      notice:
        'Foto profil diperbarui secara lokal. Lengkapi VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY agar tersimpan ke Supabase Storage.',
    };
  }

  const objectPath = `${userId}/avatar.jpg`;
  const uploadEndpoint = `${supabaseUrl}/storage/v1/object/${STORAGE_BUCKET}/${objectPath}`;

  try {
    const response = await fetch(uploadEndpoint, {
      method: 'POST',
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'image/jpeg',
        'x-upsert': 'true',
      },
      body: blob,
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      const rawMsg = String(errBody?.message || errBody?.error || '');
      const isRlsError =
        response.status === 403 ||
        response.status === 400 ||
        rawMsg.toLowerCase().includes('row-level security') ||
        rawMsg.toLowerCase().includes('policy');

      return {
        url: dataUrl,
        storageMode: 'local',
        notice: isRlsError
          ? 'Foto tersimpan di perangkat ini. Agar tersimpan di Supabase Storage lintas perangkat, pastikan policy RLS bucket practitioner-avatars sudah dipasang.'
          : `Upload ke Supabase Storage gagal (${response.status}), foto disimpan sementara di perangkat ini.`,
      };
    }

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${STORAGE_BUCKET}/${objectPath}?t=${Date.now()}`;
    return {
      url: publicUrl,
      storageMode: 'supabase',
      notice: 'Foto profil berhasil diunggah ke Supabase Storage & tersinkron ke semua perangkat.',
    };
  } catch {
    return {
      url: dataUrl,
      storageMode: 'local',
      notice: 'Tidak dapat menjangkau Supabase Storage. Foto disimpan sementara di perangkat ini.',
    };
  }
}
