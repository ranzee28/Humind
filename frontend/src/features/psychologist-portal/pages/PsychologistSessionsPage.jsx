import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarBlank,
  Clock,
  EyeSlash,
  User,
  ChatCircleText,
  Phone,
  VideoCamera,
  CheckCircle,
  NotePencil,
  ShieldWarning,
  X,
  LockSimple,
  PhoneCall,
  ClipboardText,
} from '@phosphor-icons/react';
import Badge from '../../../components/common/Badge';
import Button from '../../../components/common/Button';
import Dass21PsychologistCard from '../components/Dass21PsychologistCard';
import { findDass21ForPortalSession } from '../../../utils/dass21';
import {
  usePsychologistPortal,
  formatIndonesianDate,
} from '../context/PsychologistPortalContext';
import { COUNSELING_DURATION_MINUTES } from '../../../data/specialties';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const METHOD_META = {
  chat: { icon: ChatCircleText, label: 'Chat', fullLabel: 'Chat Teks Real-Time' },
  call: { icon: Phone, label: 'Voice', fullLabel: 'Voice Call' },
  video: { icon: VideoCamera, label: 'Video', fullLabel: 'Video Call' },
};

export default function PsychologistSessionsPage() {
  const {
    isCounselor,
    upcomingSessions,
    completedSessions,
    noShowSessions,
    markSessionCompleted,
    toggleCrisisFlag,
  } = usePsychologistPortal();

  const [activeTab, setActiveTab] = useState('upcoming');
  const [methodFilter, setMethodFilter] = useState('all');
  const [selectedSessionId, setSelectedSessionId] = useState(null);

  const list =
    activeTab === 'upcoming'
      ? upcomingSessions
      : activeTab === 'completed'
        ? completedSessions
        : noShowSessions;

  const filteredList = useMemo(() => {
    if (methodFilter === 'all') return list;
    return list.filter((item) => item.counseling_method === methodFilter);
  }, [list, methodFilter]);

  const selectedSession = useMemo(() => {
    const all = [...upcomingSessions, ...completedSessions, ...noShowSessions];
    return all.find((s) => s.id === selectedSessionId) || null;
  }, [upcomingSessions, completedSessions, noShowSessions, selectedSessionId]);

  return (
    <div className="space-y-6">
      {/* Header + Filters */}
      <div className="bg-white rounded-[26px] p-5 sm:p-6 border border-humind-neutral-200/75 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter status sesi">
          {[
            { id: 'upcoming', label: `Mendatang (${upcomingSessions.length})` },
            { id: 'completed', label: `Selesai (${completedSessions.length})` },
            { id: 'no_show', label: `No-Show (${noShowSessions.length})` },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-humind-ink text-white'
                    : 'bg-humind-surface text-humind-neutral-700 hover:bg-humind-primary-50 hover:text-humind-cobalt'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'Semua Metode' },
            { id: 'chat', label: 'Chat' },
            { id: 'call', label: 'Voice' },
            { id: 'video', label: 'Video' },
          ].map((item) => {
            const active = methodFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMethodFilter(item.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-humind-primary-50 text-humind-cobalt ring-1 ring-humind-cobalt/25'
                    : 'text-humind-neutral-600 hover:bg-humind-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Session List */}
      {filteredList.length > 0 ? (
        <div className="space-y-3.5">
          {filteredList.map((session) => {
            const method = METHOD_META[session.counseling_method] || METHOD_META.chat;
            const MethodIcon = method.icon;
            const isAnon = session.identity_mode === 'anonymous';
            const isCompleted = session.session_status === 'completed';

            return (
              <article
                key={session.id}
                className="bg-white rounded-[24px] p-5 border border-humind-neutral-200/75 hover:border-humind-cobalt/30 hover:shadow-soft transition-all duration-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      isAnon ? 'bg-humind-cobalt text-humind-lime' : 'bg-humind-primary-50 text-humind-cobalt'
                    }`}
                  >
                    {isAnon ? (
                      <EyeSlash weight="duotone" className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <User weight="duotone" className="w-5 h-5" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-humind-ink">
                        {session.client_display_name}
                      </h3>
                      <Badge variant={isAnon ? 'ink' : 'default'} size="sm">
                        {isAnon ? 'Anonim' : 'Nama Asli'}
                      </Badge>
                      <Badge variant="primary" size="sm" icon={MethodIcon}>
                        {method.label}
                      </Badge>
                      {session.is_crisis_alert && (
                        <Badge variant="crisis" size="sm" icon={ShieldWarning}>
                          Rujukan Krisis Aktif
                        </Badge>
                      )}
                      {!isCounselor && findDass21ForPortalSession(session) && (
                        <Badge variant="success" size="sm" icon={ClipboardText}>
                          DASS-21 Masuk
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-humind-neutral-600">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarBlank weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                        <span>{formatIndonesianDate(session.scheduled_date)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums-clean font-medium text-humind-ink">
                        <Clock weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                        <span>
                          {session.start_time.replace(':', '.')} – {session.end_time.replace(':', '.')} WIB ({COUNSELING_DURATION_MINUTES}m)
                        </span>
                      </span>
                      <span className="text-humind-neutral-500">
                        Sesi {session.session_number}/{session.total_sessions} · {session.order_number}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {session.session_status === 'no_show' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedSessionId(session.id)}
                    >
                      Lihat Log No-Show
                    </Button>
                  ) : isCompleted ? (
                    <>
                      <Link to={`/psychologist/summaries?session=${session.id}`}>
                        <Button
                          variant={session.summary ? 'secondary' : 'primary'}
                          size="sm"
                          iconLeft={session.summary ? CheckCircle : NotePencil}
                        >
                          {session.summary ? 'Rangkuman & Catatan' : 'Tulis Rangkuman'}
                        </Button>
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedSessionId(session.id)}
                      >
                        Info
                      </Button>
                    </>
                  ) : (
                    <>
                      <Link to={`/psychologist/room/${session.id}`}>
                        <Button variant="primary" size="sm">
                          Masuk Ruang Sesi
                        </Button>
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedSessionId(session.id)}
                      >
                        Info
                      </Button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-[26px] p-10 border border-humind-neutral-200/75 text-center space-y-2">
          <p className="text-base font-semibold text-humind-ink">
            Tidak ada sesi pada filter ini.
          </p>
          <p className="text-xs text-humind-neutral-500">
            Coba pilih tab lain atau ubah filter metode sesi.
          </p>
        </div>
      )}

      {/* Session Detail & Clinical Room Preview Modal */}
      <AnimatePresence>
        {selectedSession && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSelectedSessionId(null)}
            className="fixed inset-0 z-50 bg-humind-ink/55 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Detail sesi konseling"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.24, ease: EASE_HUMIND }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-[28px] max-w-lg w-full p-6 sm:p-7 shadow-hero ring-1 ring-humind-ink/10 space-y-5 relative max-h-[90dvh] overflow-y-auto"
            >
              <button
                type="button"
                onClick={() => setSelectedSessionId(null)}
                className="absolute top-5 right-5 w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 hover:text-humind-ink flex items-center justify-center"
                aria-label="Tutup detail sesi"
              >
                <X weight="bold" className="w-4 h-4" />
              </button>

              <div className="space-y-1 pr-10">
                <p className="text-xs font-semibold text-humind-cobalt">
                  {selectedSession.order_number} · Sesi {selectedSession.session_number} dari {selectedSession.total_sessions}
                </p>
                <h3 className="font-display text-2xl font-semibold text-humind-ink">
                  {selectedSession.client_display_name}
                </h3>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Badge
                    variant={selectedSession.identity_mode === 'anonymous' ? 'ink' : 'default'}
                    size="sm"
                  >
                    {selectedSession.identity_mode === 'anonymous'
                      ? 'Mode Anonim (Identitas Legal Disembunyikan)'
                      : 'Menggunakan Nama Asli'}
                  </Badge>
                </div>
              </div>

              <div className="rounded-2xl bg-humind-surface p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-humind-neutral-500">Jadwal</span>
                  <span className="font-semibold text-humind-ink">
                    {formatIndonesianDate(selectedSession.scheduled_date)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-humind-neutral-500">Waktu Sesi</span>
                  <span className="font-semibold text-humind-ink tabular-nums-clean">
                    {selectedSession.start_time.replace(':', '.')} – {selectedSession.end_time.replace(':', '.')} WIB ({COUNSELING_DURATION_MINUTES} menit)
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-humind-neutral-500">Metode</span>
                  <span className="font-semibold text-humind-ink">
                    {(METHOD_META[selectedSession.counseling_method] || METHOD_META.chat).fullLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-humind-neutral-500">ID Ruang Enkripsi</span>
                  <span className="font-mono text-[11px] text-humind-neutral-700">
                    {selectedSession.webrtc_room_id}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-humind-neutral-200/70">
                  <span className="inline-flex items-center gap-1.5 text-humind-neutral-600">
                    <LockSimple weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt" aria-hidden="true" />
                    <span>Informed Consent</span>
                  </span>
                  <span className="font-semibold text-humind-wellness-700">Disetujui klien</span>
                </div>
              </div>

              {/* Private Pre-Session DASS-21 Results (Psychologist Only) */}
              {!isCounselor && (
                <Dass21PsychologistCard
                  submission={findDass21ForPortalSession(selectedSession)}
                  session={selectedSession}
                  compact
                />
              )}

              {/* Crisis Escalation Quick Control (PRD 5.6) */}
              <div className="rounded-2xl bg-humind-crisis-50/70 border border-humind-crisis-200/70 p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <PhoneCall weight="duotone" className="w-4 h-4 text-humind-crisis-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-semibold text-humind-ink">
                        Kartu Rujukan Darurat (SEJIWA 119 ext 8)
                      </p>
                      <p className="text-[11px] text-humind-neutral-600 leading-relaxed mt-0.5">
                        Aktifkan hanya jika terdeteksi krisis akut untuk mengirim kartu hotline langsung ke layar klien.
                      </p>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleCrisisFlag(selectedSession.id)}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-semibold transition-colors ${
                    selectedSession.is_crisis_alert
                      ? 'bg-humind-crisis-600 text-white'
                      : 'bg-white text-humind-crisis-700 border border-humind-crisis-200 hover:bg-humind-crisis-50'
                  }`}
                >
                  {selectedSession.is_crisis_alert
                    ? 'Flag Krisis Darurat Aktif (Klik untuk Nonaktifkan)'
                    : 'Kirim Kartu Rujukan Krisis'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                {selectedSession.session_status === 'no_show' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedSessionId(null)}
                  >
                    Tutup
                  </Button>
                ) : selectedSession.session_status !== 'completed' ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedSessionId(null)}
                    >
                      Tutup
                    </Button>
                    <Link
                      to={`/psychologist/room/${selectedSession.id}`}
                      onClick={() => setSelectedSessionId(null)}
                    >
                      <Button variant="primary" size="sm">
                        Masuk Ruang Sesi
                      </Button>
                    </Link>
                    <Button
                      variant="ink"
                      size="sm"
                      iconLeft={CheckCircle}
                      onClick={() => {
                        markSessionCompleted(selectedSession.id);
                        setSelectedSessionId(null);
                      }}
                    >
                      Selesaikan
                    </Button>
                  </>
                ) : (
                  <Link
                    to={`/psychologist/summaries?session=${selectedSession.id}`}
                    onClick={() => setSelectedSessionId(null)}
                  >
                    <Button variant="primary" size="sm" iconLeft={NotePencil}>
                      {selectedSession.summary ? 'Lihat / Edit Rangkuman' : 'Tulis Rangkuman Pasca-Sesi'}
                    </Button>
                  </Link>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
