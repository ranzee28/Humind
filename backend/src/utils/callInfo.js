import { env } from '../config/env.js';

const ACTIVE_CALL_STATUSES = new Set(['scheduled', 'ongoing']);

/**
 * Membentuk objek call_info berbasis webrtc_room_id untuk integrasi LiveKit Cloud.
 * Hanya dikembalikan saat sesi berstatus 'scheduled' atau 'ongoing' dan metode 'call'/'video'.
 */
export function buildCallInfo(session) {
  if (!session) return null;
  if (!ACTIVE_CALL_STATUSES.has(session.session_status)) return null;
  if (!session.webrtc_room_id) return null;

  const method =
    session.counseling_orders?.counseling_packages?.counseling_method ||
    session.counseling_method ||
    null;

  if (method !== 'call' && method !== 'video') {
    return null;
  }

  return {
    provider: 'livekit',
    room_id: session.webrtc_room_id,
    server_url: env.LIVEKIT_URL || null,
    audio_only: method === 'call',
    token_endpoint: `/api/v1/counseling/${session.id}/call-token`,
  };
}

export function attachCallInfo(session) {
  if (!session) return session;
  return {
    ...session,
    call_info: buildCallInfo(session),
  };
}
