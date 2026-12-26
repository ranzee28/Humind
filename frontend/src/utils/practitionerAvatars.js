/**
 * Penyimpanan foto profil praktisi per `psychologistId` (simulasi frontend via localStorage).
 * Foto dikompresi & dipotong otomatis ke rasio persegi 400×400 agar ringan dan tidak melebihi kuota storage.
 */

const AVATARS_STORAGE_KEY = 'humind_practitioner_avatars_v1';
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

export function savePractitionerAvatar(practitionerId, dataUrl) {
  if (typeof window === 'undefined' || !practitionerId) return;
  try {
    const map = readAvatarMap();
    if (dataUrl && String(dataUrl).startsWith('data:image/')) {
      map[practitionerId] = dataUrl;
    } else {
      delete map[practitionerId];
    }
    window.localStorage.setItem(AVATARS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function compressAvatarImage(file, targetSize = 400) {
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
            resolve(reader.result);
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
          resolve(dataUrl);
        } catch {
          reject(new Error('Gagal memproses foto profil.'));
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
