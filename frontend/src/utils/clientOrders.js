/**
 * Penyimpanan riwayat order & transaksi klien per akun login.
 * Struktur selaras dengan tabel `counseling_orders` & `transactions` di `database_skema.md`.
 */

const USER_ORDERS_PREFIX = 'humind_client_orders_v1_user_';

export const METHOD_LABELS = {
  chat: 'Chat',
  call: 'Voice Call',
  video: 'Video Call',
};

export const PAYMENT_METHOD_LABELS = {
  QRIS: 'QRIS Dinamis',
  VA_BCA: 'Virtual Account BCA',
  VA_MANDIRI: 'Virtual Account Mandiri',
  VA_BRI: 'Virtual Account BRI',
  VA_BNI: 'Virtual Account BNI',
};

export function getOrdersStorageKey(user) {
  return user?.id ? `${USER_ORDERS_PREFIX}${user.id}` : null;
}

function buildDemoOrders(userId) {
  return [
    {
      id: 'ord-demo-01',
      order_number: 'ORD-202612-0142',
      user_id: userId,
      package_method: 'video',
      session_count: 2,
      duration_minutes: 50,
      total_sessions: 2,
      used_sessions: 1,
      remaining_sessions: 1,
      order_status: 'paid',
      psychologist_name: 'Nadia Larasati, M.Psi., Psikolog',
      psychologist_sipp: 'SIPP 2024-08-1123',
      identity_mode: 'anonymous',
      client_display_name: 'Kawan Biru',
      created_at: '2026-12-18T19:10:00+07:00',
      transaction: {
        id: 'trx-demo-01',
        payment_gateway_ref: 'INV-HMD-20261218-0142',
        payment_method: 'QRIS',
        original_price_idr: 200000,
        discount_percentage: 10,
        gross_amount_idr: 180000,
        payment_status: 'paid',
        expires_at: '2026-12-18T19:25:00+07:00',
        paid_at: '2026-12-18T19:12:41+07:00',
      },
    },
    {
      id: 'ord-demo-02',
      order_number: 'ORD-202611-0089',
      user_id: userId,
      package_method: 'chat',
      session_count: 1,
      duration_minutes: 50,
      total_sessions: 1,
      used_sessions: 1,
      remaining_sessions: 0,
      order_status: 'completed',
      psychologist_name: 'Dimas Satria, M.Psi., Psikolog',
      psychologist_sipp: 'SIPP 2023-11-0982',
      identity_mode: 'anonymous',
      client_display_name: 'Kawan Biru',
      created_at: '2026-11-24T13:40:00+07:00',
      transaction: {
        id: 'trx-demo-02',
        payment_gateway_ref: 'INV-HMD-20261124-0089',
        payment_method: 'VA_BCA',
        original_price_idr: 50000,
        discount_percentage: 0,
        gross_amount_idr: 50000,
        payment_status: 'paid',
        expires_at: '2026-11-24T13:55:00+07:00',
        paid_at: '2026-11-24T13:46:18+07:00',
      },
    },
    {
      id: 'ord-demo-03',
      order_number: 'ORD-202611-0054',
      user_id: userId,
      package_method: 'call',
      session_count: 1,
      duration_minutes: 50,
      total_sessions: 1,
      used_sessions: 0,
      remaining_sessions: 0,
      order_status: 'expired',
      psychologist_name: 'Aulia Rahma, M.Psi., Psikolog',
      psychologist_sipp: 'SIPP 2022-04-0541',
      identity_mode: 'real_name',
      client_display_name: 'Nadia Putri',
      created_at: '2026-11-10T20:05:00+07:00',
      transaction: {
        id: 'trx-demo-03',
        payment_gateway_ref: 'INV-HMD-20261110-0054',
        payment_method: 'VA_MANDIRI',
        original_price_idr: 80000,
        discount_percentage: 0,
        gross_amount_idr: 80000,
        payment_status: 'expired',
        expires_at: '2026-11-10T20:20:00+07:00',
        paid_at: null,
      },
    },
  ];
}

export function loadClientOrders(user) {
  const key = getOrdersStorageKey(user);
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
    if (user.id === 'usr-demo') {
      const seeded = buildDemoOrders(user.id);
      localStorage.setItem(key, JSON.stringify(seeded));
      return seeded;
    }
    return [];
  } catch {
    return [];
  }
}

export function saveClientOrder(user, orderRecord) {
  const key = getOrdersStorageKey(user);
  if (!key || !orderRecord) return orderRecord;
  try {
    const existing = loadClientOrders(user);
    const next = [orderRecord, ...existing];
    localStorage.setItem(key, JSON.stringify(next));
    return orderRecord;
  } catch {
    return orderRecord;
  }
}

export function formatOrderDate(isoDate) {
  if (!isoDate) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}
