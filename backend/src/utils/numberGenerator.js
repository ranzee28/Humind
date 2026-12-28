import crypto from 'node:crypto';

function yearMonthStamp(now = new Date()) {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${y}${m}`;
}

function randomCode(length = 4) {
  const bytes = crypto.randomBytes(length);
  return bytes.toString('hex').toUpperCase().slice(0, length);
}

export function generateOrderNumber() {
  return `ORD-${yearMonthStamp()}-${randomCode(4)}`;
}

export function generateTicketNumber() {
  return `ADM-${yearMonthStamp()}-${randomCode(4)}`;
}

export function generatePayoutNumber() {
  return `PAY-${yearMonthStamp()}-${randomCode(4)}`;
}

export function generateInvoiceRef() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `INV-HMD-${datePart}-${randomCode(6)}`;
}

export function generateWebrtcRoomId() {
  return `room_counseling_${crypto.randomUUID().replace(/-/g, '')}`;
}
