/**
 * Notifikasi suara lembut (Web Audio API) untuk ruang telekonseling Humind.
 * Menggunakan nada sine lembut bervolume rendah agar tetap tenang & tidak mengagetkan.
 */

const SOUND_MUTED_KEY = 'humind_room_sound_muted_v1';

let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function isRoomSoundMuted() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SOUND_MUTED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setRoomSoundMuted(muted) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_MUTED_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignore storage error
  }
}

function playSoftNotes(notes = []) {
  if (isRoomSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    for (const { freq, startOffset, duration, peakGain } of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);

      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    }
  } catch {
    // Abaikan bila browser belum membuka izin audio
  }
}

/**
 * Nada lembut 2 ketukan saat pesan baru masuk (C5 -> G5).
 */
export function playMessageChime() {
  playSoftNotes([
    { freq: 523.25, startOffset: 0, duration: 0.16, peakGain: 0.05 },
    { freq: 783.99, startOffset: 0.09, duration: 0.24, peakGain: 0.045 },
  ]);
}

/**
 * Nada lembut naik saat lawan bicara bergabung ke panggilan (E5 -> B5).
 */
export function playParticipantJoinChime() {
  playSoftNotes([
    { freq: 659.25, startOffset: 0, duration: 0.18, peakGain: 0.055 },
    { freq: 987.77, startOffset: 0.11, duration: 0.3, peakGain: 0.05 },
  ]);
}
