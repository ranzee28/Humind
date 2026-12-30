import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
import { logger } from '../config/logger.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

let io = null;

function extractToken(socket) {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.replace(/^Bearer\s+/i, '').trim();
  }
  const header = socket.handshake.headers?.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

function getRoomName(sessionId) {
  return `session:${sessionId}`;
}

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin || env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('CORS_ORIGIN_NOT_ALLOWED'));
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Middleware autentikasi wajib sebelum klien diizinkan terhubung ke Socket.IO
  io.use(async (socket, next) => {
    try {
      const token = extractToken(socket);
      if (!token) {
        return next(new Error('Token autentikasi wajib dikirim.'));
      }

      const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);
      if (authErr || !authData?.user) {
        return next(new Error('Token tidak valid atau sesi telah berakhir.'));
      }

      const { data: profile, error: profErr } = await supabaseAdmin
        .from('profiles')
        .select('id, role, is_suspended')
        .eq('id', authData.user.id)
        .maybeSingle();

      if (profErr || !profile || profile.is_suspended) {
        return next(new Error('Akun tidak ditemukan atau sedang dinonaktifkan.'));
      }

      let psychologistId = null;
      if (profile.role === 'psychologist') {
        const { data: psy } = await supabaseAdmin
          .from('psychologist_profiles')
          .select('id')
          .eq('user_id', profile.id)
          .maybeSingle();
        psychologistId = psy?.id || null;
      }

      socket.user = {
        id: profile.id,
        role: profile.role,
        psychologistId,
      };
      return next();
    } catch {
      return next(new Error('Gagal memverifikasi sesi pengguna.'));
    }
  });

  io.on('connection', (socket) => {
    logger.debug({ userId: socket.user.id, role: socket.user.role }, 'Socket terhubung');

    socket.on('session:join', async (sessionId, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try {
        if (!sessionId || !UUID_REGEX.test(String(sessionId))) {
          return reply({ ok: false, error: 'ID sesi tidak valid.' });
        }

        const { data: session, error } = await supabaseAdmin
          .from('counseling_sessions')
          .select('id, psychologist_id, counseling_orders!inner ( user_id )')
          .eq('id', sessionId)
          .maybeSingle();

        if (error || !session) {
          return reply({ ok: false, error: 'Sesi konseling tidak ditemukan.' });
        }

        const isClientOwner =
          socket.user.role === 'client' && session.counseling_orders.user_id === socket.user.id;
        const isPsychologistOwner =
          socket.user.role === 'psychologist' &&
          socket.user.psychologistId === session.psychologist_id;

        if (!isClientOwner && !isPsychologistOwner) {
          return reply({ ok: false, error: 'Anda bukan peserta pada sesi konseling ini.' });
        }

        const room = getRoomName(sessionId);
        await socket.join(room);
        return reply({ ok: true, room });
      } catch {
        return reply({ ok: false, error: 'Gagal bergabung ke ruang sesi.' });
      }
    });

    socket.on('session:leave', async (sessionId) => {
      if (sessionId && UUID_REGEX.test(String(sessionId))) {
        await socket.leave(getRoomName(sessionId));
      }
    });

    socket.on('disconnect', () => {
      logger.debug({ userId: socket.user.id }, 'Socket terputus');
    });
  });

  return io;
}

export function emitToSession(sessionId, eventName, payload) {
  if (!io || !sessionId) return;
  io.to(getRoomName(sessionId)).emit(eventName, payload);
}

export function closeSocket() {
  if (io) {
    io.close();
    io = null;
  }
}
