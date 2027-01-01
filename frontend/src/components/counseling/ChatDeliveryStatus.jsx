import React from 'react';
import { Checks } from '@phosphor-icons/react';

/**
 * Menentukan apakah pesan keluar milik sendiri sudah dibaca oleh lawan bicara:
 * 1. Lawan bicara mengirim receipt `chat:read` terbaru (real-time via Data Channel), ATAU
 * 2. Lawan bicara sudah membalas dengan pesan yang lebih baru (berlaku juga di sesi chat-only).
 */
export function isMessageReadByPeer(msg, { peerReadUpToIso, latestPeerMessageIso } = {}) {
  const msgTime = msg?.sent_at ? new Date(msg.sent_at).getTime() : 0;
  if (!msgTime) return false;

  if (peerReadUpToIso) {
    const readTime = new Date(peerReadUpToIso).getTime();
    if (!Number.isNaN(readTime) && readTime >= msgTime) return true;
  }

  if (latestPeerMessageIso) {
    const replyTime = new Date(latestPeerMessageIso).getTime();
    if (!Number.isNaN(replyTime) && replyTime >= msgTime) return true;
  }

  return false;
}

/**
 * Mengambil timestamp pesan terbaru dari lawan bicara (untuk fallback read receipt).
 */
export function getLatestPeerMessageIso(messages = [], peerRole) {
  let latest = null;
  for (const m of messages) {
    if (m?.sender_role === peerRole && m?.sent_at) {
      if (!latest || new Date(m.sent_at).getTime() > new Date(latest).getTime()) {
        latest = m.sent_at;
      }
    }
  }
  return latest;
}

/**
 * Ikon status pengiriman pesan:
 * - Terkirim (belum dibaca): centang 2 abu-abu
 * - Dibaca lawan bicara   : centang 2 hijau
 */
export function MessageReadTicks({ isRead }) {
  return (
    <span
      className="inline-flex items-center ml-1 align-middle"
      title={isRead ? 'Dibaca' : 'Terkirim'}
      aria-label={isRead ? 'Dibaca' : 'Terkirim'}
    >
      <Checks
        weight="bold"
        className={`w-3.5 h-3.5 transition-colors ${
          isRead ? 'text-emerald-500' : 'text-humind-neutral-400'
        }`}
        aria-hidden="true"
      />
    </span>
  );
}

/**
 * Indikator animasi halus "sedang mengetik..."
 */
export function TypingIndicatorBanner({ peerName }) {
  if (!peerName) return null;
  return (
    <div className="px-4 py-1.5 bg-white/95 border-t border-humind-neutral-100 flex items-center gap-2 text-[11px] font-medium text-humind-neutral-500">
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        <span className="w-1.5 h-1.5 rounded-full bg-humind-cobalt animate-bounce [animation-delay:-0.25s]" />
        <span className="w-1.5 h-1.5 rounded-full bg-humind-cobalt animate-bounce [animation-delay:-0.12s]" />
        <span className="w-1.5 h-1.5 rounded-full bg-humind-cobalt animate-bounce" />
      </span>
      <span className="truncate">
        <strong className="text-humind-ink font-semibold">{peerName}</strong> sedang mengetik...
      </span>
    </div>
  );
}
