import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Headset,
  EnvelopeSimple,
  WhatsappLogo,
  Copy,
  Check,
  PaperPlaneTilt,
  CheckCircle,
  WarningCircle,
  Clock,
  ShieldCheck,
} from '@phosphor-icons/react';
import Button from '../../../components/common/Button';
import Badge from '../../../components/common/Badge';
import { usePsychologistPortal } from '../context/PsychologistPortalContext';

const ADMIN_TOPICS = [
  {
    id: 'sipp',
    label: 'Pembaruan SIPP / Gelar',
    defaultSubject: 'Pengajuan pembaruan nomor SIPP / gelar profesi',
    placeholder:
      'Cantumkan nomor SIPP terbaru, masa berlaku, atau tautan dokumen resmi HIMPSI untuk diverifikasi admin...',
  },
  {
    id: 'emergency_reschedule',
    label: 'Izin / Reschedule Darurat',
    defaultSubject: 'Permohonan reschedule darurat sesi terjadwal',
    placeholder:
      'Cantumkan kode order/tanggal sesi dan alasan darurat agar admin segera membantu penjadwalan ulang klien...',
  },
  {
    id: 'technical',
    label: 'Kendala Teknis Ruang Sesi',
    defaultSubject: 'Kendala teknis audio/video/chat saat sesi',
    placeholder:
      'Jelaskan kendala yang terjadi, waktu kejadian, serta perangkat/browser yang digunakan...',
  },
  {
    id: 'payout',
    label: 'Bagi Hasil & Pencairan',
    defaultSubject: 'Pertanyaan rincian sesi / pencairan dana',
    placeholder:
      'Tuliskan periode sesi atau pertanyaan terkait pencairan dana praktik...',
  },
  {
    id: 'other',
    label: 'Lainnya',
    defaultSubject: '',
    placeholder: 'Tuliskan pesan atau masukan Anda untuk tim operasional Humind...',
  },
];

const ADMIN_CHANNELS = {
  email: 'mitra@humind.id',
  whatsappDisplay: '+62 812-0000-1190',
  whatsappHref: 'https://wa.me/6281200001190?text=Halo%20Tim%20Admin%20Humind%2C%20saya%20mitra%20psikolog%20ingin%20berkoordinasi.',
  hours: 'Senin–Sabtu, 08.00–20.00 WIB',
};

function formatTicketTimestamp(isoString) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return '-';
  }
}

export default function PsychologistSupportPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { profile, adminRequests, submitAdminRequest } = usePsychologistPortal();

  const initialTopicParam = searchParams.get('topic');
  const matchedInitialTopic =
    ADMIN_TOPICS.find((t) => t.id === initialTopicParam) || ADMIN_TOPICS[0];

  const [selectedTopic, setSelectedTopic] = useState(matchedInitialTopic.id);
  const [subject, setSubject] = useState(
    initialTopicParam ? matchedInitialTopic.defaultSubject : ''
  );
  const [referenceNumber, setReferenceNumber] = useState(
    initialTopicParam === 'sipp' ? profile.sipp_number : ''
  );
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    const param = searchParams.get('topic');
    if (!param) return;
    const found = ADMIN_TOPICS.find((t) => t.id === param);
    if (found) {
      setSelectedTopic(found.id);
      if (found.defaultSubject) setSubject(found.defaultSubject);
      if (found.id === 'sipp') setReferenceNumber(profile.sipp_number);
    }
  }, [searchParams, profile.sipp_number]);

  const currentTopicMeta =
    ADMIN_TOPICS.find((t) => t.id === selectedTopic) || ADMIN_TOPICS[0];

  const handleSelectTopic = (topicId) => {
    const found = ADMIN_TOPICS.find((t) => t.id === topicId);
    setSelectedTopic(topicId);
    setNotice({ type: '', text: '' });
    setSearchParams({ topic: topicId }, { replace: true });
    if (found?.defaultSubject) {
      setSubject(found.defaultSubject);
    }
    if (topicId === 'sipp') {
      setReferenceNumber(profile.sipp_number);
    } else if (referenceNumber === profile.sipp_number) {
      setReferenceNumber('');
    }
  };

  const handleCopy = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      // Ignore clipboard failure in unsupported contexts
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice({ type: '', text: '' });

    const res = await submitAdminRequest({
      topic: currentTopicMeta.id,
      topicLabel: currentTopicMeta.label,
      subject,
      message,
      referenceNumber,
    });

    if (!res.ok) {
      setNotice({ type: 'error', text: res.error });
      return;
    }

    setMessage('');
    setNotice({
      type: 'success',
      text: `Permintaan berhasil dikirim (${res.ticket?.ticket_number || 'OK'}). Tim Admin Humind akan menindaklanjuti pada jam operasional.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Direct Support Channels Header */}
      <section className="rounded-[26px] bg-humind-cobalt text-white p-6 sm:p-7 shadow-soft grid grid-cols-1 xl:grid-cols-12 gap-5 items-center">
        <div className="xl:col-span-7 space-y-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-humind-lime text-xs font-semibold">
            <Headset weight="duotone" className="w-4 h-4" aria-hidden="true" />
            <span>Dukungan Mitra Psikolog</span>
          </span>
          <h2 className="font-display text-2xl sm:text-[28px] font-semibold tracking-[-0.015em] leading-[1.18] text-white">
            Hubungi Tim Admin Humind secara langsung.
          </h2>
          <p className="text-sm text-white/80 leading-relaxed max-w-[58ch]">
            Ajukan pembaruan nomor SIPP/gelar, koordinasi reschedule darurat, atau kendala teknis langsung dari portal ini tanpa perlu mencari kontak di luar aplikasi.
          </p>
        </div>

        <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2.5 min-w-0">
          {/* Email Channel */}
          <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <EnvelopeSimple weight="duotone" className="w-4 h-4 text-humind-lime" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] text-white/70">Email Resmi Admin Mitra</p>
                <a
                  href={`mailto:${ADMIN_CHANNELS.email}?subject=${encodeURIComponent(
                    `[Mitra Psikolog] ${profile.full_name_with_title}`
                  )}`}
                  className="text-xs font-semibold text-white hover:text-humind-lime transition-colors truncate block"
                >
                  {ADMIN_CHANNELS.email}
                </a>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('email', ADMIN_CHANNELS.email)}
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors"
              aria-label="Salin email admin Humind"
            >
              {copiedKey === 'email' ? (
                <Check weight="bold" className="w-4 h-4 text-humind-lime" />
              ) : (
                <Copy weight="bold" className="w-3.5 h-3.5 text-white" />
              )}
            </button>
          </div>

          {/* WhatsApp Operational Channel */}
          <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <WhatsappLogo weight="duotone" className="w-4 h-4 text-humind-lime" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] text-white/70">WhatsApp Operasional Mitra</p>
                <a
                  href={ADMIN_CHANNELS.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-white hover:text-humind-lime transition-colors truncate block tabular-nums-clean"
                >
                  {ADMIN_CHANNELS.whatsappDisplay}
                </a>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('wa', ADMIN_CHANNELS.whatsappDisplay)}
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors"
              aria-label="Salin nomor WhatsApp admin Humind"
            >
              {copiedKey === 'wa' ? (
                <Check weight="bold" className="w-4 h-4 text-humind-lime" />
              ) : (
                <Copy weight="bold" className="w-3.5 h-3.5 text-white" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Main 2-Column Content: Ticket Form + Ticket History */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Structured Admin Request Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 min-w-0 bg-white rounded-[26px] p-6 border border-humind-neutral-200/75 space-y-5"
        >
          <div>
            <h3 className="font-display text-xl font-semibold text-humind-ink">
              Kirim Permintaan ke Tim Admin
            </h3>
            <p className="text-xs text-humind-neutral-500 mt-0.5">
              Setiap pengajuan tercatat dengan nomor tiket agar proses verifikasi SIPP & operasional transparan.
            </p>
          </div>

          {notice.text && (
            <div
              role={notice.type === 'error' ? 'alert' : 'status'}
              className={`p-3.5 rounded-2xl text-xs font-medium flex items-start gap-2.5 ${
                notice.type === 'error'
                  ? 'bg-[#FFF6F6] border border-rose-200 text-rose-700'
                  : 'bg-humind-wellness-50 border border-humind-wellness-100 text-humind-wellness-700'
              }`}
            >
              {notice.type === 'error' ? (
                <WarningCircle weight="duotone" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle weight="duotone" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {/* Topic Selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-humind-ink">Kategori Permintaan</p>
            <div className="flex flex-wrap gap-2">
              {ADMIN_TOPICS.map((topic) => {
                const active = selectedTopic === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleSelectTopic(topic.id)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-humind-ink text-white border-humind-ink'
                        : 'bg-humind-surface text-humind-neutral-700 border-transparent hover:border-humind-neutral-300'
                    }`}
                  >
                    {topic.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 min-w-0">
              <label htmlFor="req-subject" className="block text-xs font-semibold text-humind-ink">
                Subjek <span className="text-rose-600">*</span>
              </label>
              <input
                id="req-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ringkasan kebutuhan Anda"
                className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-humind-neutral-200 text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt"
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label htmlFor="req-ref" className="block text-xs font-semibold text-humind-ink">
                {selectedTopic === 'sipp'
                  ? 'Nomor SIPP Saat Ini / Baru'
                  : 'Kode Order / Referensi (Opsional)'}
              </label>
              <input
                id="req-ref"
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder={selectedTopic === 'sipp' ? 'SIPP 2026-XX-XXXX' : 'Contoh: ORD-202612-0142'}
                className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-humind-neutral-200 text-sm text-humind-ink focus:outline-none focus:ring-2 focus:ring-humind-cobalt"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="req-message" className="block text-xs font-semibold text-humind-ink">
              Detail Permintaan <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="req-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={currentTopicMeta.placeholder}
              className="w-full px-4 py-3 rounded-2xl border border-humind-neutral-200 text-sm text-humind-ink placeholder:text-humind-neutral-400 focus:outline-none focus:ring-2 focus:ring-humind-cobalt leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] text-humind-neutral-500">
              <Clock weight="duotone" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
              <span>Jam operasional admin: {ADMIN_CHANNELS.hours}</span>
            </p>
            <Button type="submit" variant="ink" size="md" iconLeft={PaperPlaneTilt}>
              Kirim ke Tim Admin
            </Button>
          </div>
        </form>

        {/* Right 5 Cols: Request History & SLA */}
        <aside className="xl:col-span-5 min-w-0 space-y-5">
          <div className="bg-white rounded-[26px] p-6 border border-humind-neutral-200/75 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-humind-ink">
                  Riwayat Pengajuan
                </h3>
                <p className="text-xs text-humind-neutral-500 mt-0.5">
                  Pantau status verifikasi & koordinasi dengan admin
                </p>
              </div>
              <Badge variant="primary" size="sm">
                {adminRequests.length} Tiket
              </Badge>
            </div>

            {adminRequests.length > 0 ? (
              <div className="space-y-3">
                {adminRequests.map((req) => {
                  const isResolved = req.status === 'resolved';
                  return (
                    <article
                      key={req.id}
                      className="p-4 rounded-2xl bg-humind-surface border border-humind-neutral-200/70 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-humind-cobalt tabular-nums-clean">
                            {req.ticket_number} · {req.topic_label}
                          </p>
                          <p className="text-sm font-semibold text-humind-ink mt-0.5 leading-snug">
                            {req.subject}
                          </p>
                        </div>
                        <Badge variant={isResolved ? 'success' : 'warning'} size="sm">
                          {isResolved ? 'Selesai' : 'Menunggu'}
                        </Badge>
                      </div>

                      <p className="text-xs text-humind-neutral-600 leading-relaxed">
                        {req.message}
                      </p>

                      {req.admin_note && (
                        <div className="p-2.5 rounded-xl bg-white border border-humind-neutral-200/70 text-[11px] text-humind-neutral-700 flex items-start gap-2">
                          <ShieldCheck
                            weight="duotone"
                            className="w-4 h-4 text-humind-wellness-700 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="text-humind-ink">Admin:</strong> {req.admin_note}
                          </span>
                        </div>
                      )}

                      <p className="text-[10px] text-humind-neutral-400">
                        {formatTicketTimestamp(req.created_at)} WIB
                      </p>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-humind-neutral-500 py-3">
                Belum ada permintaan yang dikirim.
              </p>
            )}
          </div>

          <div className="bg-white rounded-[24px] p-5 border border-humind-neutral-200/75 space-y-2 text-xs text-humind-neutral-600 leading-relaxed">
            <p className="font-semibold text-humind-ink">Estimasi Waktu Respons</p>
            <p>
              • <strong className="text-humind-ink">Kendala sesi / reschedule darurat:</strong> prioritas &lt; 15 menit via WhatsApp Operasional.
            </p>
            <p>
              • <strong className="text-humind-ink">Pembaruan SIPP & gelar:</strong> maksimal 1×24 jam kerja setelah verifikasi dokumen HIMPSI.
            </p>
          </div>
        </aside>
      </section>
    </div>
  );
}
