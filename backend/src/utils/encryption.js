import crypto from 'node:crypto';
import { env } from '../config/env.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Rekomendasi NIST untuk GCM
const KEY = Buffer.from(env.DATA_ENCRYPTION_KEY, 'hex');

/**
 * Mengenkripsi teks sensitif (pesan chat, catatan klinis privat, nomor rekening)
 * memakai AES-256-GCM. Format simpan: `v1:<iv_b64>:<tag_b64>:<ciphertext_b64>`.
 */
export function encryptText(plainText) {
  if (plainText === null || plainText === undefined) return null;
  const text = String(plainText);
  if (!text) return '';

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `v1:${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
}

/**
 * Mendekripsi payload AES-256-GCM kembali ke teks asli.
 */
export function decryptText(payload) {
  if (payload === null || payload === undefined || payload === '') return '';
  const parts = String(payload).split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Format payload terenkripsi tidak dikenali.');
  }

  const [, ivB64, tagB64, cipherB64] = parts;
  const iv = Buffer.from(ivB64, 'base64');
  const authTag = Buffer.from(tagB64, 'base64');
  const ciphertext = Buffer.from(cipherB64, 'base64');

  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

export function extractLast4Digits(accountNumber) {
  const digits = String(accountNumber || '').replace(/\D/g, '');
  return digits.slice(-4).padStart(4, '*');
}

export function computeHmacSignature(payloadString, secret = env.PAYMENT_WEBHOOK_SECRET) {
  return crypto.createHmac('sha256', secret).update(payloadString).digest('hex');
}

/**
 * Perbandingan signature constant-time untuk mencegah timing attack.
 */
export function verifyHmacSignature(payloadString, receivedSignature, secret = env.PAYMENT_WEBHOOK_SECRET) {
  if (!receivedSignature || typeof receivedSignature !== 'string') return false;
  const expected = computeHmacSignature(payloadString, secret);
  const expectedBuf = Buffer.from(expected, 'hex');
  let receivedBuf;
  try {
    receivedBuf = Buffer.from(receivedSignature.trim(), 'hex');
  } catch {
    return false;
  }
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}
