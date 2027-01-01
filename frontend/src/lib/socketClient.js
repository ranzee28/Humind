/**
 * Client Socket.IO terpusat untuk ruang telekonseling Humind (real-time < 300 ms).
 * Mengikuti kontrak backend/src/socket/index.js:
 * - Auth handshake: { token: access_token }
 * - Client -> Server: 'session:join' (sessionId, ack), 'session:leave' (sessionId)
 * - Server -> Client: 'message:new', 'crisis:alert', 'session:status'
 */
import { io } from 'socket.io-client';
import { API_BASE_URL, getAuthTokens } from './apiClient';

function resolveSocketBaseUrl() {
  const override = import.meta.env.VITE_SOCKET_URL;
  if (override && typeof override === 'string') {
    return override.replace(/\/+$/, '');
  }
  return API_BASE_URL.replace(/\/api\/v\d+\/?$/i, '').replace(/\/+$/, '');
}

let socketInstance = null;
let activeSubscriptions = 0;

function getOrCreateSocket() {
  if (socketInstance) return socketInstance;

  socketInstance = io(resolveSocketBaseUrl(), {
    autoConnect: false,
    withCredentials: true,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 8000,
    auth: (cb) => {
      const token = getAuthTokens()?.access_token || '';
      cb({ token });
    },
  });

  return socketInstance;
}

/**
 * Berlangganan ke satu ruang sesi konseling (`session:<sessionId>`).
 * Aman dipakai ulang baik untuk portal psikolog maupun ruang klien nantinya.
 *
 * @returns {() => void} fungsi cleanup untuk keluar room & melepas listener
 */
export function subscribeToSessionRoom(
  sessionId,
  { onMessage, onCrisisAlert, onSessionStatus, onConnectionChange } = {}
) {
  if (!sessionId || typeof window === 'undefined') {
    return () => {};
  }

  const token = getAuthTokens()?.access_token;
  if (!token) {
    onConnectionChange?.('disconnected');
    return () => {};
  }

  const socket = getOrCreateSocket();
  activeSubscriptions += 1;

  let disposed = false;
  let hasConnectedOnce = false;

  const emitJoin = (isReconnect = false) => {
    if (disposed) return;
    socket.emit('session:join', sessionId, (ack) => {
      if (disposed) return;
      if (ack?.ok) {
        onConnectionChange?.('connected', { isReconnect });
      } else {
        onConnectionChange?.('error', { error: ack?.error || 'Gagal bergabung ke ruang sesi.' });
      }
    });
  };

  const handleConnect = () => {
    const isReconnect = hasConnectedOnce;
    hasConnectedOnce = true;
    emitJoin(isReconnect);
  };

  const handleDisconnect = () => {
    if (!disposed) onConnectionChange?.('disconnected');
  };

  const handleConnectError = () => {
    if (!disposed) onConnectionChange?.('disconnected');
  };

  const handleMessageNew = (payload) => {
    if (!disposed && payload && payload.session_id === sessionId) {
      onMessage?.(payload);
    }
  };

  const handleCrisisAlert = (payload) => {
    if (!disposed && payload && payload.session_id === sessionId) {
      onCrisisAlert?.(payload);
    }
  };

  const handleSessionStatus = (payload) => {
    if (!disposed && payload && payload.session_id === sessionId) {
      onSessionStatus?.(payload);
    }
  };

  socket.on('connect', handleConnect);
  socket.on('disconnect', handleDisconnect);
  socket.on('connect_error', handleConnectError);
  socket.on('message:new', handleMessageNew);
  socket.on('crisis:alert', handleCrisisAlert);
  socket.on('session:status', handleSessionStatus);

  onConnectionChange?.(socket.connected ? 'connected' : 'connecting', { isReconnect: false });

  if (socket.connected) {
    hasConnectedOnce = true;
    emitJoin(false);
  } else {
    socket.connect();
  }

  return () => {
    disposed = true;
    if (socket.connected) {
      socket.emit('session:leave', sessionId);
    }
    socket.off('connect', handleConnect);
    socket.off('disconnect', handleDisconnect);
    socket.off('connect_error', handleConnectError);
    socket.off('message:new', handleMessageNew);
    socket.off('crisis:alert', handleCrisisAlert);
    socket.off('session:status', handleSessionStatus);

    activeSubscriptions = Math.max(0, activeSubscriptions - 1);
    if (activeSubscriptions === 0 && socketInstance) {
      socketInstance.disconnect();
      socketInstance = null;
    }
  };
}
