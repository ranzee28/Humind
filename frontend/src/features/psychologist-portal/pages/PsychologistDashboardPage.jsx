import React from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  NotePencil,
  EyeSlash,
  User,
  ChatCircleText,
  Phone,
  VideoCamera,
  ShieldCheck,
  ArrowRight,
  CheckCircle,
  LockSimple,
  WarningCircle,
  Wallet,
} from '@phosphor-icons/react';
import Badge from '../../../components/common/Badge';
import Button, { ActionPill } from '../../../components/common/Button';
import {
  usePsychologistPortal,
  formatIndonesianDate,
} from '../context/PsychologistPortalContext';
import { COUNSELING_DURATION_MINUTES, SLOT_BUFFER_MINUTES, formatRupiah } from '../../../data/specialties';

const METHOD_META = {
  chat: { icon: ChatCircleText, label: 'Chat' },
  call: { icon: Phone, label: 'Voice Call' },
  video: { icon: VideoCamera, label: 'Video Call' },
};

export default function PsychologistDashboardPage() {
  const {
    profile,
    isCounselor,
    sippExpiryInfo,
    availableBalanceIdr,
    todaySessions,
    upcomingSessions,
    pendingSummaries,
    activeWeeklySlotsCount,
  } = usePsychologistPortal();

  const nextSession = upcomingSessions[0] || null;
  const remainingToday = todaySessions.slice(1);

  return (
    <div className="space-y-6">
      {/* SIPP Renewal Reminder Banner (H-60 / Expired) — Psychologist only */}
      {!isCounselor && (sippExpiryInfo.status === 'expiring_soon' || sippExpiryInfo.status === 'expired') && (
        <section
          className={`rounded-[22px] p-4 sm:px-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            sippExpiryInfo.status === 'expired'
              ? 'bg-humind-crisis-50 border-humind-crisis-200 text-humind-crisis-700'
              : 'bg-amber-50 border-amber-200/80 text-amber-900'
          }`}
        >
          <div className="flex items-start gap-2.5 text-xs leading-relaxed">
            <WarningCircle weight="duotone" className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                {sippExpiryInfo.status === 'expired'
                  ? 'SIPP Anda telah kedaluwarsa'
                  : `Masa berlaku SIPP berakhir dalam ${sippExpiryInfo.daysLeft} hari (${sippExpiryInfo.formatted})`}
              </p>
              <p className="opacity-85 mt-0.5">
                {sippExpiryInfo.status === 'expired'
                  ? 'Profil Anda sementara disembunyikan dari direktori publik hingga dokumen perpanjangan diverifikasi admin.'
                  : 'Ajukan dokumen perpanjangan lebih awal ke tim admin agar jadwal praktik tidak terputus.'}
              </p>
            </div>
          </div>
          <Link
            to="/psychologist/support?topic=sipp"
            className="shrink-0 inline-flex items-center justify-center px-4 py-2 rounded-full bg-white text-humind-ink border border-current/15 text-xs font-semibold hover:bg-humind-surface transition-colors"
          >
            Ajukan Perpanjangan SIPP
          </Link>
        </section>
      )}
      {/* Compact Clinical Welcome Card (Cobalt Brand Anchor, Non-Marketing) */}
      <section className="rounded-[28px] bg-humind-cobalt text-white p-6 sm:p-8 shadow-soft flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-humind-lime text-xs font-semibold">
              <ShieldCheck weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isCounselor ? 'Konselor Sebaya · Aktif' : `${profile.sipp_number} · Terverifikasi`}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-medium">
              <span>{profile.is_active ? 'Status: Aktif di Direktori' : 'Status: Sedang Jeda'}</span>
            </span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.015em] leading-[1.18] text-white">
            Selamat bertugas,{' '}
            <span className="text-humind-lime">{profile.full_name_with_title.split(',')[0]}.</span>
          </h2>
          <p className="text-sm text-white/80 leading-relaxed max-w-[56ch]">
            {todaySessions.length > 0
              ? `Ada ${todaySessions.length} sesi konseling berdurasi ${COUNSELING_DURATION_MINUTES} menit pada agenda hari ini. Identitas asli klien dalam Mode Anonim otomatis terlindungi.`
              : 'Belum ada sesi terjadwal untuk hari ini. Anda dapat meninjau slot praktik rutin atau melengkapi rangkuman sesi sebelumnya.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/psychologist/schedules"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-full"
          >
            <ActionPill tone="white" size="md">
              Atur Jadwal Praktik
            </ActionPill>
          </Link>
        </div>
      </section>

      {/* 4 Key Operational Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link
          to="/psychologist/sessions"
          className="group bg-white rounded-[24px] p-5 border border-humind-neutral-200/75 hover:border-humind-cobalt/35 hover:shadow-soft transition-all duration-200 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="w-10 h-10 rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
              <CalendarCheck weight="duotone" className="w-5 h-5" aria-hidden="true" />
            </span>
            <ArrowRight
              weight="bold"
              className="w-4 h-4 text-humind-neutral-400 group-hover:text-humind-cobalt group-hover:translate-x-0.5 transition-all"
              aria-hidden="true"
            />
          </div>
          <div>
            <p className="font-display text-3xl font-semibold text-humind-ink tabular-nums-clean">
              {todaySessions.length}
            </p>
            <p className="text-xs font-semibold text-humind-neutral-600 mt-0.5">
              Sesi Hari Ini ({COUNSELING_DURATION_MINUTES} menit)
            </p>
          </div>
        </Link>

        <Link
          to="/psychologist/summaries"
          className="group bg-white rounded-[24px] p-5 border border-humind-neutral-200/75 hover:border-humind-cobalt/35 hover:shadow-soft transition-all duration-200 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span
              className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                pendingSummaries.length > 0
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-humind-wellness-50 text-humind-wellness-700'
              }`}
            >
              <NotePencil weight="duotone" className="w-5 h-5" aria-hidden="true" />
            </span>
            <ArrowRight
              weight="bold"
              className="w-4 h-4 text-humind-neutral-400 group-hover:text-humind-cobalt group-hover:translate-x-0.5 transition-all"
              aria-hidden="true"
            />
          </div>
          <div>
            <p className="font-display text-3xl font-semibold text-humind-ink tabular-nums-clean">
              {pendingSummaries.length}
            </p>
            <p className="text-xs font-semibold text-humind-neutral-600 mt-0.5">
              Rangkuman Menunggu Diisi
            </p>
          </div>
        </Link>

        <Link
          to="/psychologist/schedules"
          className="group bg-white rounded-[24px] p-5 border border-humind-neutral-200/75 hover:border-humind-cobalt/35 hover:shadow-soft transition-all duration-200 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="w-10 h-10 rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
              <Clock weight="duotone" className="w-5 h-5" aria-hidden="true" />
            </span>
            <ArrowRight
              weight="bold"
              className="w-4 h-4 text-humind-neutral-400 group-hover:text-humind-cobalt group-hover:translate-x-0.5 transition-all"
              aria-hidden="true"
            />
          </div>
          <div>
            <p className="font-display text-3xl font-semibold text-humind-ink tabular-nums-clean">
              {activeWeeklySlotsCount}
            </p>
            <p className="text-xs font-semibold text-humind-neutral-600 mt-0.5">
              Slot Rutin Aktif / Minggu
            </p>
          </div>
        </Link>

        <Link
          to="/psychologist/earnings"
          className="group bg-white rounded-[24px] p-5 border border-humind-neutral-200/75 hover:border-humind-cobalt/35 hover:shadow-soft transition-all duration-200 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="w-10 h-10 rounded-2xl bg-humind-wellness-50 text-humind-wellness-700 flex items-center justify-center">
              <Wallet weight="duotone" className="w-5 h-5" aria-hidden="true" />
            </span>
            <ArrowRight
              weight="bold"
              className="w-4 h-4 text-humind-neutral-400 group-hover:text-humind-cobalt group-hover:translate-x-0.5 transition-all"
              aria-hidden="true"
            />
          </div>
          <div>
            <p className="font-display text-2xl sm:text-[26px] font-semibold text-humind-ink tabular-nums-clean leading-tight">
              {formatRupiah(availableBalanceIdr)}
            </p>
            <p className="text-xs font-semibold text-humind-neutral-600 mt-1">
              Saldo Siap Cair
            </p>
          </div>
        </Link>
      </section>

      {/* Main 2-Column Clinical Overview */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Next Session + Today's Agenda */}
        <div className="xl:col-span-7 min-w-0 space-y-5">
          {/* Next Session Highlight */}
          <div className="bg-white rounded-[26px] p-6 border border-humind-neutral-200/75 shadow-soft space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-humind-cobalt">Sesi Terdekat</p>
                <h3 className="text-lg font-semibold text-humind-ink mt-0.5">
                  Siap untuk didampingi
                </h3>
              </div>
              <Badge variant="primary" size="sm">
                Durasi {COUNSELING_DURATION_MINUTES} menit
              </Badge>
            </div>

            {nextSession ? (
              (() => {
                const method = METHOD_META[nextSession.counseling_method] || METHOD_META.chat;
                const MethodIcon = method.icon;
                const isAnon = nextSession.identity_mode === 'anonymous';

                return (
                  <div className="rounded-2xl bg-humind-surface p-4 sm:p-5 space-y-4 border border-humind-neutral-200/70">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-humind-cobalt text-white flex items-center justify-center shrink-0">
                          {isAnon ? (
                            <EyeSlash weight="duotone" className="w-5 h-5 text-humind-lime" aria-hidden="true" />
                          ) : (
                            <User weight="duotone" className="w-5 h-5" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-base font-semibold text-humind-ink truncate">
                              {nextSession.client_display_name}
                            </p>
                            <Badge variant={isAnon ? 'ink' : 'default'} size="sm">
                              {isAnon ? 'Mode Anonim' : 'Nama Asli'}
                            </Badge>
                          </div>
                          <p className="text-xs text-humind-neutral-500 mt-0.5">
                            Sesi {nextSession.session_number} dari {nextSession.total_sessions} ·{' '}
                            {nextSession.order_number}
                          </p>
                        </div>
                      </div>

                      <Badge variant="primary" size="md" icon={MethodIcon}>
                        {method.label}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="px-3.5 py-2.5 rounded-xl bg-white border border-humind-neutral-200/60 flex items-center gap-2">
                        <CalendarCheck weight="duotone" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
                        <span className="font-medium text-humind-ink">
                          {formatIndonesianDate(nextSession.scheduled_date)}
                        </span>
                      </div>
                      <div className="px-3.5 py-2.5 rounded-xl bg-white border border-humind-neutral-200/60 flex items-center gap-2">
                        <Clock weight="duotone" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
                        <span className="font-semibold text-humind-ink tabular-nums-clean">
                          {nextSession.start_time.replace(':', '.')} – {nextSession.end_time.replace(':', '.')} WIB
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <p className="inline-flex items-center gap-1.5 text-[11px] text-humind-neutral-500">
                        <LockSimple weight="duotone" className="w-3.5 h-3.5 text-humind-cobalt shrink-0" aria-hidden="true" />
                        <span>Informed Consent disetujui · Ruang dibuka H-5 menit</span>
                      </p>
                      <Link to={`/psychologist/room/${nextSession.id}`}>
                        <Button variant="primary" size="sm">
                          Masuk Ruang Sesi
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="rounded-2xl bg-humind-surface p-6 text-center space-y-2">
                <p className="text-sm font-semibold text-humind-ink">
                  Belum ada sesi mendatang
                </p>
                <p className="text-xs text-humind-neutral-500">
                  Pastikan slot praktik rutin aktif agar mahasiswa bisa menjadwalkan sesi.
                </p>
              </div>
            )}
          </div>

          {/* Remaining Agenda Today */}
          <div className="bg-white rounded-[26px] p-6 border border-humind-neutral-200/75 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-humind-ink">
                Agenda Lainnya Hari Ini
              </h3>
              <Link
                to="/psychologist/sessions"
                className="text-xs font-semibold text-humind-cobalt hover:text-humind-ink transition-colors"
              >
                Lihat semua
              </Link>
            </div>

            {remainingToday.length > 0 ? (
              <div className="space-y-2.5">
                {remainingToday.map((session) => {
                  const method = METHOD_META[session.counseling_method] || METHOD_META.chat;
                  const MethodIcon = method.icon;
                  const isAnon = session.identity_mode === 'anonymous';

                  return (
                    <div
                      key={session.id}
                      className="p-3.5 rounded-2xl bg-humind-surface flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="px-3 py-1.5 rounded-xl bg-white border border-humind-neutral-200/70 text-xs font-semibold text-humind-cobalt tabular-nums-clean shrink-0">
                          {session.start_time.replace(':', '.')} WIB
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-humind-ink truncate">
                              {session.client_display_name}
                            </p>
                            {isAnon && (
                              <span className="px-2 py-0.5 rounded-full bg-humind-ink text-white text-[10px] font-semibold">
                                Anonim
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-humind-neutral-500">
                            Sesi {session.session_number}/{session.total_sessions} · {COUNSELING_DURATION_MINUTES} menit
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant="default" size="sm" icon={MethodIcon}>
                          {method.label}
                        </Badge>
                        <Link
                          to={`/psychologist/room/${session.id}`}
                          className="px-3 py-1.5 rounded-full bg-white border border-humind-neutral-200 hover:border-humind-cobalt/40 text-xs font-semibold text-humind-cobalt transition-colors"
                        >
                          Masuk
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-humind-neutral-500 py-2">
                Tidak ada sesi tambahan lainnya untuk hari ini.
              </p>
            )}
          </div>
        </div>

        {/* Right 5 Cols: Pending Summaries + Practice Standards */}
        <div className="xl:col-span-5 min-w-0 space-y-5">
          {/* Pending Post-Session Summaries */}
          <div className="bg-white rounded-[26px] p-6 border border-humind-neutral-200/75 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-humind-ink">
                  Rangkuman Pasca-Sesi
                </h3>
                <p className="text-xs text-humind-neutral-500 mt-0.5">
                  Dikirim ke klien setelah sesi selesai
                </p>
              </div>
              <Link
                to="/psychologist/summaries"
                className="text-xs font-semibold text-humind-cobalt hover:text-humind-ink transition-colors"
              >
                Kelola
              </Link>
            </div>

            {pendingSummaries.length > 0 ? (
              <div className="space-y-2.5">
                {pendingSummaries.map((session) => (
                  <div
                    key={session.id}
                    className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/70 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-humind-ink truncate">
                          {session.client_display_name}
                        </p>
                        <p className="text-[11px] text-humind-neutral-600">
                          {formatIndonesianDate(session.scheduled_date)} · {session.start_time.replace(':', '.')} WIB
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold shrink-0">
                        Belum diisi
                      </span>
                    </div>
                    <Link
                      to={`/psychologist/summaries?session=${session.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt hover:text-humind-ink transition-colors"
                    >
                      <span>Tulis rangkuman sekarang</span>
                      <ArrowRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-humind-wellness-50/80 border border-humind-wellness-100 flex items-start gap-2.5">
                <CheckCircle weight="duotone" className="w-5 h-5 text-humind-wellness-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-humind-wellness-700">
                    Semua rangkuman sudah lengkap
                  </p>
                  <p className="text-[11px] text-humind-neutral-600 mt-0.5">
                    Terima kasih telah mendokumentasikan poin pemulihan untuk setiap klien.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Standard Practice Rules Reminder */}
          <div className="bg-white rounded-[26px] p-6 border border-humind-neutral-200/75 space-y-3.5">
            <h3 className="text-sm font-semibold text-humind-ink">
              Standar Praktik Humind
            </h3>
            <ul className="space-y-2.5 text-xs text-humind-neutral-600 leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-humind-cobalt mt-1.5 shrink-0" />
                <span>
                  Setiap sesi terkunci <strong className="text-humind-ink">{COUNSELING_DURATION_MINUTES} menit</strong> dengan jeda antar-sesi minimal <strong className="text-humind-ink">{SLOT_BUFFER_MINUTES} menit</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-humind-cobalt mt-1.5 shrink-0" />
                <span>
                  Saat klien memakai <strong className="text-humind-ink">Mode Anonim</strong>, hanya nama samaran yang tampil pada portal & ruang sesi.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-humind-cobalt mt-1.5 shrink-0" />
                <span>
                  Direktori publik tidak menampilkan rating bintang/ulasan demi menjaga etika profesi HIMPSI.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
