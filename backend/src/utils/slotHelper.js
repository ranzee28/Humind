import { env } from '../config/env.js';
import { WIB_OFFSET_HOURS } from '../config/constants.js';

export function normalizeTimeHHMM(timeStr) {
  return String(timeStr || '').slice(0, 5);
}

export function timeToMinutes(timeStr) {
  const [h, m] = normalizeTimeHHMM(timeStr).split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = String(Math.floor(clamped / 60)).padStart(2, '0');
  const m = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function computeEndTime(startTime, durationMinutes = env.COUNSELING_DURATION_MINUTES) {
  return minutesToTime(timeToMinutes(startTime) + durationMinutes);
}

/**
 * Mengonversi tanggal YYYY-MM-DD dan jam HH:MM WIB (+07:00) menjadi objek Date UTC akurat.
 */
export function wibDateTimeToDate(isoDate, timeStr) {
  const hhmm = normalizeTimeHHMM(timeStr);
  return new Date(`${isoDate}T${hhmm}:00+07:00`);
}

/**
 * Mendapatkan hari ISO (1 = Senin .. 7 = Minggu) dari tanggal YYYY-MM-DD.
 */
export function getIsoDayOfWeek(isoDate) {
  const d = new Date(`${isoDate}T12:00:00+07:00`);
  const jsDay = d.getUTCDay(); // 0=Minggu..6=Sabtu (zona +07 pada jam 12 aman dari perpindahan tanggal)
  const wibDate = new Date(d.getTime() + WIB_OFFSET_HOURS * 3600 * 1000);
  const day = wibDate.getUTCDay();
  void jsDay;
  return day === 0 ? 7 : day;
}

export function getTodayWibIsoDate(now = new Date()) {
  const wib = new Date(now.getTime() + WIB_OFFSET_HOURS * 3600 * 1000);
  return wib.toISOString().slice(0, 10);
}

export function addDaysToIsoDate(isoDate, offsetDays) {
  const base = new Date(`${isoDate}T12:00:00Z`);
  base.setUTCDate(base.getUTCDate() + offsetDays);
  return base.toISOString().slice(0, 10);
}

/**
 * Validasi jeda buffer minimal antar-slot aktif psikolog pada hari yang sama.
 */
export function validateBufferConstraint(existingSlots, dayOfWeek, startTime, excludeId = null) {
  const startMin = timeToMinutes(startTime);
  const endMin = startMin + env.COUNSELING_DURATION_MINUTES;

  if (startMin < 6 * 60 || endMin > 23 * 60 + 50) {
    return 'Jam mulai praktik harus berada di antara 06:00 hingga 23:00 WIB agar sesi 50 menit selesai sebelum tengah malam.';
  }

  const sameDayActive = existingSlots.filter(
    (slot) =>
      slot.day_of_week === dayOfWeek &&
      slot.is_active &&
      slot.id !== excludeId
  );

  for (const slot of sameDayActive) {
    const slotStart = timeToMinutes(slot.start_time);
    const slotEnd = timeToMinutes(slot.end_time);

    const enoughGapBefore = endMin + env.SLOT_BUFFER_MINUTES <= slotStart;
    const enoughGapAfter = startMin >= slotEnd + env.SLOT_BUFFER_MINUTES;

    if (!enoughGapBefore && !enoughGapAfter) {
      return `Bentrok atau kurang dari jeda buffer ${env.SLOT_BUFFER_MINUTES} menit dengan slot ${normalizeTimeHHMM(slot.start_time)}–${normalizeTimeHHMM(slot.end_time)} WIB.`;
    }
  }

  return null;
}

export function isSlotWithinLeadTime(isoDate, startTime, now = new Date()) {
  const slotStart = wibDateTimeToDate(isoDate, startTime);
  const leadLimitMs = now.getTime() + env.MIN_LEAD_TIME_HOURS * 60 * 60 * 1000;
  return slotStart.getTime() < leadLimitMs;
}
