/**
 * Penyimpanan sementara draft checkout (15 menit kunci slot simulasi)
 * antara modal pemilihan slot -> /pembayaran/ringkasan -> /pembayaran/metode.
 */

const PENDING_CHECKOUT_KEY = 'humind_pending_checkout_v1';
export const CHECKOUT_HOLD_SECONDS = 15 * 60;

export function generateOrderRefs() {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const ymd = `${ym}${String(now.getDate()).padStart(2, '0')}`;
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return {
    orderNumber: `ORD-${ym}-${rand}`,
    invoiceRef: `INV-HMD-${ymd}-${rand}`,
  };
}

export function savePendingCheckout(draft) {
  if (typeof window === 'undefined' || !draft) return;
  try {
    window.sessionStorage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage errors
  }
}

export function loadPendingCheckout() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_CHECKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function clearPendingCheckout() {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getRemainingHoldSeconds(expiresAtIso) {
  if (!expiresAtIso) return CHECKOUT_HOLD_SECONDS;
  const diffMs = new Date(expiresAtIso).getTime() - Date.now();
  return Math.max(0, Math.floor(diffMs / 1000));
}

export function formatCountdownParts(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return {
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  };
}
