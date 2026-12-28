import { BLOCKED_ALIAS_KEYWORDS } from '../config/constants.js';

/**
 * Validasi nama samaran agar bebas kata kasar/SARA (selaras dengan AuthContext.jsx frontend).
 */
export function validateAliasText(rawAlias) {
  const trimmed = String(rawAlias || '').trim();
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

  return null;
}
