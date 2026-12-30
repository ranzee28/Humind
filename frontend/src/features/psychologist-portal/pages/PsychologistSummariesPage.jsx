import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  NotePencil,
  CheckCircle,
  EyeSlash,
  User,
  CalendarBlank,
  ShieldCheck,
  WarningCircle,
  LockSimple,
} from '@phosphor-icons/react';
import Button from '../../../components/common/Button';
import Badge from '../../../components/common/Badge';
import {
  usePsychologistPortal,
  formatIndonesianDate,
} from '../context/PsychologistPortalContext';

const RISK_OPTIONS = [
  { id: 'low', label: 'Rendah (Stabil)', tone: 'bg-humind-wellness-50 text-humind-wellness-700 border-humind-wellness-100' },
  { id: 'moderate', label: 'Sedang (Pantau)', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'high', label: 'Tinggi (Krisis)', tone: 'bg-humind-crisis-50 text-humind-crisis-700 border-humind-crisis-200' },
];

export default function PsychologistSummariesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { completedSessions, saveSessionSummary, savePrivateClinicalNote } =
    usePsychologistPortal();

  const initialSessionId =
    searchParams.get('session') ||
    completedSessions.find((s) => !s.summary)?.id ||
    completedSessions[0]?.id ||
    null;

  const [selectedId, setSelectedId] = useState(initialSessionId);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'pending' | 'done'
  const [editorTab, setEditorTab] = useState('client_summary'); // 'client_summary' | 'private_note'

  // Client-facing summary state (`session_summaries`)
  const [keyTakeaways, setKeyTakeaways] = useState('');
  const [actionPlan, setActionPlan] = useState('');
  const [copingHomework, setCopingHomework] = useState('');
  const [recommendedFollowUp, setRecommendedFollowUp] = useState(false);

  // Private clinical note state (`private_clinical_notes`)
  const [observation, setObservation] = useState('');
  const [clinicalHypothesis, setClinicalHypothesis] = useState('');
  const [riskLevel, setRiskLevel] = useState('low');
  const [nextSessionFocus, setNextSessionFocus] = useState('');

  const [statusNotice, setStatusNotice] = useState({ type: '', message: '' });

  const filteredSessions = useMemo(() => {
    if (filterMode === 'pending') return completedSessions.filter((s) => !s.summary);
    if (filterMode === 'done') return completedSessions.filter((s) => Boolean(s.summary));
    return completedSessions;
  }, [completedSessions, filterMode]);

  const selectedSession = useMemo(
    () => completedSessions.find((s) => s.id === selectedId) || null,
    [completedSessions, selectedId]
  );

  // Sync URL query param if navigated from dashboard/sessions
  useEffect(() => {
    const q = searchParams.get('session');
    if (q && completedSessions.some((s) => s.id === q)) {
      setSelectedId(q);
    }
  }, [searchParams, completedSessions]);

  // Populate form when selected session changes
  useEffect(() => {
    setStatusNotice({ type: '', message: '' });
    if (!selectedSession) {
      setKeyTakeaways('');
      setActionPlan('');
      setCopingHomework('');
      setRecommendedFollowUp(false);
      setObservation('');
      setClinicalHypothesis('');
      setRiskLevel('low');
      setNextSessionFocus('');
      return;
    }
    setKeyTakeaways(selectedSession.summary?.key_takeaways || '');
    setActionPlan(selectedSession.summary?.action_plan || '');
    setCopingHomework(selectedSession.summary?.coping_homework || '');
    setRecommendedFollowUp(Boolean(selectedSession.summary?.recommended_follow_up));

    const priv = selectedSession.private_clinical_note || {};
    setObservation(priv.observation || '');
    setClinicalHypothesis(priv.clinical_hypothesis || '');
    setRiskLevel(priv.risk_level || 'low');
    setNextSessionFocus(priv.next_session_focus || '');
  }, [selectedSession]);

  const handleSelect = (id) => {
    setSelectedId(id);
    setSearchParams({ session: id }, { replace: true });
  };

  const handleSubmitClientSummary = async (e) => {
    e.preventDefault();
    if (!selectedSession) return;
    setStatusNotice({ type: '', message: '' });

    const res = await saveSessionSummary(selectedSession.id, {
      key_takeaways: keyTakeaways,
      action_plan: actionPlan,
      coping_homework: copingHomework,
      recommended_follow_up: recommendedFollowUp,
    });

    if (!res.ok) {
      setStatusNotice({ type: 'error', message: res.error });
      return;
    }

    setStatusNotice({
      type: 'success',
      message: 'Rangkuman pasca-sesi berhasil disimpan dan dapat dibaca oleh klien di halaman Jadwal Saya.',
    });
  };

  const handleSubmitPrivateNote = async (e) => {
    e.preventDefault();
    if (!selectedSession) return;
    setStatusNotice({ type: '', message: '' });

    const res = await savePrivateClinicalNote(selectedSession.id, {
      observation,
      clinical_hypothesis: clinicalHypothesis,
      risk_level: riskLevel,
      next_session_focus: nextSessionFocus,
    });

    if (res && !res.ok) {
      setStatusNotice({ type: 'error', message: res.error });
      return;
    }

    setStatusNotice({
      type: 'success',
      message: 'Catatan Klinis Privat berhasil disimpan (terenkripsi, hanya terlihat oleh Anda).',
    });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left 5 Cols: Completed Sessions List */}
      <section className="xl:col-span-5 min-w-0 bg-white rounded-[26px] p-5 border border-humind-neutral-200/75 space-y-4">
        <div className="space-y-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-humind-ink">
              Daftar Sesi Selesai
            </h2>
            <p className="text-xs text-humind-neutral-500 mt-0.5">
              Pilih sesi untuk mengisi atau memperbarui rangkuman (`session_summaries`).
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {[
              { id: 'all', label: `Semua (${completedSessions.length})` },
              {
                id: 'pending',
                label: `Belum Diisi (${completedSessions.filter((s) => !s.summary).length})`,
              },
              {
                id: 'done',
                label: `Terkirim (${completedSessions.filter((s) => Boolean(s.summary)).length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors ${
                  filterMode === tab.id
                    ? 'bg-humind-ink text-white'
                    : 'bg-humind-surface text-humind-neutral-600 hover:text-humind-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredSessions.length > 0 ? (
          <div className="space-y-2.5">
            {filteredSessions.map((session) => {
              const active = session.id === selectedId;
              const isAnon = session.identity_mode === 'anonymous';
              const hasSummary = Boolean(session.summary);

              return (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => handleSelect(session.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 space-y-2 ${
                    active
                      ? 'bg-humind-primary-50/70 border-humind-cobalt ring-1 ring-humind-cobalt/20'
                      : 'bg-humind-surface/70 border-humind-neutral-200/70 hover:bg-humind-surface'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-white text-humind-cobalt flex items-center justify-center shrink-0">
                        {isAnon ? (
                          <EyeSlash weight="duotone" className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <User weight="duotone" className="w-4 h-4" aria-hidden="true" />
                        )}
                      </span>
                      <span className="text-sm font-semibold text-humind-ink truncate">
                        {session.client_display_name}
                      </span>
                    </div>

                    {hasSummary ? (
                      <span className="px-2 py-0.5 rounded-full bg-humind-wellness-50 text-humind-wellness-700 text-[10px] font-semibold shrink-0">
                        Terkirim
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold shrink-0">
                        Belum Diisi
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-humind-neutral-500">
                    <span className="inline-flex items-center gap-1">
                      <CalendarBlank weight="duotone" className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{formatIndonesianDate(session.scheduled_date)}</span>
                    </span>
                    <span className="tabular-nums-clean font-medium">
                      {session.start_time.replace(':', '.')} WIB
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-humind-surface text-center text-xs text-humind-neutral-500">
            Tidak ada sesi pada kategori ini.
          </div>
        )}
      </section>

      {/* Right 7 Cols: Split Client Summary vs Private Clinical Note */}
      <section className="xl:col-span-7 min-w-0 bg-white rounded-[26px] p-5 sm:p-6 border border-humind-neutral-200/75">
        {selectedSession ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-humind-neutral-100">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-humind-cobalt">
                  {selectedSession.order_number} · Sesi {selectedSession.session_number}/{selectedSession.total_sessions}
                </p>
                <h3 className="font-display text-2xl font-semibold text-humind-ink">
                  {selectedSession.client_display_name}
                </h3>
                <p className="text-xs text-humind-neutral-500">
                  {formatIndonesianDate(selectedSession.scheduled_date)} ·{' '}
                  {selectedSession.start_time.replace(':', '.')} – {selectedSession.end_time.replace(':', '.')} WIB
                </p>
              </div>

              <Badge
                variant={selectedSession.summary ? 'success' : 'warning'}
                size="sm"
                icon={selectedSession.summary ? CheckCircle : NotePencil}
              >
                {selectedSession.summary ? 'Rangkuman Terkirim' : 'Menunggu Rangkuman'}
              </Badge>
            </div>

            {/* Strict Visibility Switcher: Client Summary vs Private Clinical Note */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1.5 rounded-2xl bg-humind-surface">
              <button
                type="button"
                onClick={() => {
                  setEditorTab('client_summary');
                  setStatusNotice({ type: '', message: '' });
                }}
                className={`py-2.5 px-3.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                  editorTab === 'client_summary'
                    ? 'bg-humind-cobalt text-white shadow-sm'
                    : 'text-humind-neutral-700 hover:text-humind-ink'
                }`}
              >
                <NotePencil weight="duotone" className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Rangkuman untuk Klien</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditorTab('private_note');
                  setStatusNotice({ type: '', message: '' });
                }}
                className={`py-2.5 px-3.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                  editorTab === 'private_note'
                    ? 'bg-humind-ink text-white shadow-sm'
                    : 'text-humind-neutral-700 hover:text-humind-ink'
                }`}
              >
                <LockSimple weight="duotone" className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Catatan Klinis Privat (Hanya Anda)</span>
              </button>
            </div>

            {statusNotice.message && (
              <div
                role={statusNotice.type === 'error' ? 'alert' : 'status'}
                className={`p-3.5 rounded-2xl text-xs font-medium flex items-start gap-2.5 ${
                  statusNotice.type === 'error'
                    ? 'bg-[#FFF6F6] border border-rose-200 text-rose-700'
                    : 'bg-humind-wellness-50 border border-humind-wellness-100 text-humind-wellness-700'
                }`}
              >
                {statusNotice.type === 'error' ? (
                  <WarningCircle weight="duotone" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <CheckCircle weight="duotone" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{statusNotice.message}</span>
              </div>
            )}

            {editorTab === 'client_summary' ? (
              <form onSubmit={handleSubmitClientSummary} className="space-y-5">
                {/* Client-facing Ethics Notice */}
                <div className="p-3.5 rounded-2xl bg-humind-primary-50/70 border border-humind-primary-100 flex items-start gap-2.5 text-xs text-humind-neutral-700 leading-relaxed">
                  <ShieldCheck weight="duotone" className="w-4 h-4 text-humind-cobalt shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong>Dibagikan ke Klien:</strong> Gunakan bahasa suportif dan praktis untuk panduan pasca-sesi mahasiswa. Hindari label diagnosis medis formal (simpan catatan observasi klinis pada tab <em>Catatan Klinis Privat</em>).
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sum-takeaways" className="block text-xs font-semibold text-humind-ink">
                    Poin Utama Hasil Konseling <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="sum-takeaways"
                    rows={4}
                    value={keyTakeaways}
                    onChange={(e) => setKeyTakeaways(e.target.value)}
                    placeholder="Ringkas pola emosi, pemicu utama, atau refleksi penting yang ditemukan selama sesi..."
                    className="w-full px-4 py-3 rounded-2xl border border-humind-neutral-200 bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt leading-relaxed"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sum-action" className="block text-xs font-semibold text-humind-ink">
                    Rencana Aksi Pemulihan <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="sum-action"
                    rows={3}
                    value={actionPlan}
                    onChange={(e) => setActionPlan(e.target.value)}
                    placeholder="Langkah konkret yang realistis untuk dilakukan klien selama 1–2 minggu ke depan..."
                    className="w-full px-4 py-3 rounded-2xl border border-humind-neutral-200 bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt leading-relaxed"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sum-homework" className="block text-xs font-semibold text-humind-ink">
                    Latihan Mandiri Disarankan (Opsional)
                  </label>
                  <textarea
                    id="sum-homework"
                    rows={2}
                    value={copingHomework}
                    onChange={(e) => setCopingHomework(e.target.value)}
                    placeholder="Contoh: Box Breathing 60 detik sebelum tidur, jurnal 3 hal kecil di Daily Mood Tracker..."
                    className="w-full px-4 py-3 rounded-2xl border border-humind-neutral-200 bg-white text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt leading-relaxed"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-humind-surface flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-humind-ink">
                      Sarankan Sesi Tindak Lanjut
                    </p>
                    <p className="text-[11px] text-humind-neutral-500 mt-0.5">
                      Tampilkan rekomendasi halus untuk menjadwalkan sesi lanjutan.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={recommendedFollowUp}
                    aria-label="Sarankan sesi tindak lanjut"
                    onClick={() => setRecommendedFollowUp((prev) => !prev)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                      recommendedFollowUp ? 'bg-humind-cobalt' : 'bg-humind-neutral-300'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                        recommendedFollowUp ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex justify-end pt-1">
                  <Button type="submit" variant="primary" size="md" iconLeft={CheckCircle}>
                    {selectedSession.summary ? 'Perbarui Rangkuman Klien' : 'Simpan & Kirim ke Klien'}
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSubmitPrivateNote} className="space-y-5">
                {/* Strict Private Banner */}
                <div className="p-4 rounded-2xl bg-humind-ink text-white flex items-start gap-2.5 text-xs leading-relaxed">
                  <LockSimple weight="fill" className="w-4 h-4 text-humind-lime shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="text-humind-lime">Privat Psikolog (Terenkripsi):</strong> Catatan ini hanya dapat diakses oleh Anda sebagai dokumentasi klinis internal (HIMPSI) dan <strong>tidak pernah ditampilkan ke klien</strong>.
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-humind-ink">Tingkat Risiko Klinis</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {RISK_OPTIONS.map((opt) => {
                      const active = riskLevel === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setRiskLevel(opt.id)}
                          className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all text-center ${
                            active
                              ? `${opt.tone} ring-2 ring-humind-cobalt/25`
                              : 'bg-white border-humind-neutral-200 text-humind-neutral-600 hover:bg-humind-surface'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sum-priv-obs" className="block text-xs font-semibold text-humind-ink">
                    Observasi Klinis & Afek
                  </label>
                  <textarea
                    id="sum-priv-obs"
                    rows={3}
                    value={observation}
                    onChange={(e) => setObservation(e.target.value)}
                    placeholder="Observasi perilaku, nada bicara/tulisan, afek, dan respons selama sesi..."
                    className="w-full px-4 py-3 rounded-2xl border border-humind-neutral-200 bg-white text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt leading-relaxed"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sum-priv-hyp" className="block text-xs font-semibold text-humind-ink">
                    Hipotesis Klinis / Catatan Intervensi
                  </label>
                  <textarea
                    id="sum-priv-hyp"
                    rows={3}
                    value={clinicalHypothesis}
                    onChange={(e) => setClinicalHypothesis(e.target.value)}
                    placeholder="Dinamika psikologis sementara, pola kognitif, dan pendekatan intervensi..."
                    className="w-full px-4 py-3 rounded-2xl border border-humind-neutral-200 bg-white text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt leading-relaxed"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sum-priv-next" className="block text-xs font-semibold text-humind-ink">
                    Rencana Fokus Sesi Berikutnya
                  </label>
                  <textarea
                    id="sum-priv-next"
                    rows={2}
                    value={nextSessionFocus}
                    onChange={(e) => setNextSessionFocus(e.target.value)}
                    placeholder="Otomatis muncul di panel Konteks & Riwayat pada sesi lanjutan klien ini..."
                    className="w-full px-4 py-3 rounded-2xl border border-humind-neutral-200 bg-white text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt leading-relaxed"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <Button type="submit" variant="ink" size="md" iconLeft={LockSimple}>
                    Simpan Catatan Privat
                  </Button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="py-12 text-center space-y-2">
            <p className="text-base font-semibold text-humind-ink">
              Belum ada sesi selesai yang dipilih
            </p>
            <p className="text-xs text-humind-neutral-500">
              Pilih sesi selesai di daftar sebelah kiri untuk menulis rangkuman pasca-sesi.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
