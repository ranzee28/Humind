import React, { useEffect, useState } from 'react';
import {
  ClipboardText,
  CaretDown,
  CaretUp,
  DownloadSimple,
} from '@phosphor-icons/react';
import {
  DASS21_ITEMS,
  DASS21_SCALE_OPTIONS,
  DASS21_SUBSCALE_LABELS,
  computeDass21Scores,
} from '../../../utils/dass21';
import { engagementApi } from '../../../lib/humindApi';

const TONE_CLASSES = {
  neutral: 'bg-humind-wellness-50 text-humind-wellness-700 border-humind-wellness-100',
  mild: 'bg-humind-primary-50 text-humind-cobalt border-humind-primary-100',
  moderate: 'bg-amber-50 text-amber-800 border-amber-200',
  severe: 'bg-orange-50 text-orange-800 border-orange-200',
  extreme: 'bg-humind-crisis-50 text-humind-crisis-700 border-humind-crisis-200',
};

function formatSubmittedAt(iso) {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const PRINT_TONE_STYLES = {
  neutral: 'background:#ecfdf5;color:#047857;border-color:#a7f3d0;',
  mild: 'background:#edf6fd;color:#1353b4;border-color:#bfdbfe;',
  moderate: 'background:#fffbeb;color:#b45309;border-color:#fde68a;',
  severe: 'background:#fff7ed;color:#c2410c;border-color:#fed7aa;',
  extreme: 'background:#fff1f2;color:#be123c;border-color:#fecdd3;',
};

function openDass21PrintReport(submission, session, scores) {
  if (typeof window === 'undefined' || !submission) return;

  const scaleMap = Object.fromEntries(
    DASS21_SCALE_OPTIONS.map((o) => [o.value, o.label])
  );
  const clientName = session?.client_display_name || submission.client_display_name || 'Klien';
  const orderNumber = session?.order_number || submission.order_number || '-';
  const submittedLabel = formatSubmittedAt(submission.submitted_at);
  const printedLabel = formatSubmittedAt(new Date().toISOString());
  const logoUrl = `${window.location.origin}/logo-humind-256.png`;

  const itemRowsHtml = DASS21_ITEMS.map((item) => {
    const val = Number(
      submission.answers?.[item.id] ?? submission.answers?.[String(item.id)] ?? 0
    );
    const valColor = val >= 2 ? '#b45309' : '#0B1B35';
    return `
      <tr>
        <td class="col-num">${item.id}</td>
        <td class="col-text">${escapeHtml(item.text)}</td>
        <td class="col-sub">${escapeHtml(DASS21_SUBSCALE_LABELS[item.subscale])}</td>
        <td class="col-ans" style="color:${valColor};">${val} &middot; ${escapeHtml(scaleMap[val] || '-')}</td>
      </tr>
    `;
  }).join('');

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Laporan DASS-21 - ${escapeHtml(clientName)} (${escapeHtml(orderNumber)})</title>
  <style>
    @page { size: A4 portrait; margin: 10mm 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      color: #0B1B35;
      margin: 0;
      padding: 20px 24px;
      line-height: 1.4;
      background: #ffffff;
    }
    .toolbar {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 14px;
    }
    .btn-print {
      background: #1353B4;
      color: #ffffff;
      border: none;
      border-radius: 999px;
      padding: 8px 18px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
    }
    .letterhead {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      padding-bottom: 12px;
      margin-bottom: 14px;
      border-bottom: 1.5px solid #E2E8F0;
    }
    .conf-badge {
      display: inline-block;
      padding: 3px 9px;
      border-radius: 999px;
      background: #EDF6FD;
      border: 1px solid #BFDBFE;
      color: #1353B4;
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .conf-note {
      font-size: 10px;
      color: #475569;
      margin-top: 4px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      flex-shrink: 0;
    }
    .brand-logo {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      object-fit: contain;
      display: block;
    }
    .brand-text {
      text-align: left;
    }
    .brand-name {
      font-size: 17px;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: #1353B4;
      line-height: 1;
    }
    .brand-sub {
      font-size: 9.5px;
      color: #64748B;
      margin-top: 2px;
    }
    h1 {
      font-size: 17px;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin: 0 0 10px;
      color: #0B1B35;
    }
    .meta {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      background: #F4F7FC;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      padding: 9px 13px;
      margin-bottom: 12px;
      font-size: 11px;
    }
    .meta-label { color: #64748B; font-size: 9.5px; }
    .meta-val { font-weight: 700; margin-top: 1px; color: #0B1B35; }
    .scores {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-bottom: 10px;
    }
    .score-card {
      border: 1px solid #CBD5E1;
      border-radius: 10px;
      padding: 10px 13px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      background: #FFFFFF;
    }
    .score-title { font-size: 10.5px; color: #64748B; font-weight: 600; }
    .score-num { font-size: 21px; font-weight: 800; line-height: 1.1; margin-top: 2px; font-variant-numeric: tabular-nums; }
    .score-num span { font-size: 10.5px; color: #94A3B8; font-weight: 500; }
    .pill {
      display: inline-block;
      padding: 3px 9px;
      border-radius: 999px;
      border: 1px solid;
      font-size: 10px;
      font-weight: 700;
      white-space: nowrap;
    }
    .disclaimer {
      font-size: 9.8px;
      color: #475569;
      background: #F8FAFC;
      border-left: 3px solid #1353B4;
      padding: 6px 10px;
      border-radius: 0 6px 6px 0;
      margin-bottom: 12px;
      line-height: 1.4;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
    }
    th, td {
      border-bottom: 1px solid #E2E8F0;
      padding: 4.5px 6px;
      vertical-align: top;
      line-height: 1.32;
    }
    th {
      text-align: left;
      background: #F4F7FC;
      font-size: 9.8px;
      font-weight: 700;
      color: #475569;
      padding: 6px;
    }
    .col-num { width: 26px; text-align: center; color: #64748B; font-variant-numeric: tabular-nums; }
    .col-text { color: #0B1B35; }
    .col-sub { width: 76px; color: #1353B4; font-weight: 600; white-space: nowrap; }
    .col-ans { width: 112px; text-align: right; font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .doc-footer {
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px solid #E2E8F0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 9px;
      color: #94A3B8;
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="toolbar no-print">
    <button class="btn-print" onclick="window.print()">Cetak / Simpan PDF</button>
  </div>

  <header class="letterhead">
    <div>
      <span class="conf-badge">Rahasia Rekam Medis &middot; Khusus Psikolog</span>
      <div class="conf-note">Dokumen internal Humind &mdash; tidak untuk dibagikan otomatis kepada klien.</div>
    </div>
    <div class="brand">
      <img src="${escapeHtml(logoUrl)}" alt="Humind" class="brand-logo" />
      <div class="brand-text">
        <div class="brand-name">Humind</div>
        <div class="brand-sub">Ruang Aman Pikiranmu</div>
      </div>
    </div>
  </header>

  <h1>Hasil Inventori Pra-Sesi DASS-21</h1>

  <div class="meta">
    <div><div class="meta-label">Klien</div><div class="meta-val">${escapeHtml(clientName)}</div></div>
    <div><div class="meta-label">Nomor Order</div><div class="meta-val">${escapeHtml(orderNumber)}</div></div>
    <div><div class="meta-label">Waktu Pengisian</div><div class="meta-val">${escapeHtml(submittedLabel)} WIB</div></div>
  </div>

  <div class="scores">
    ${['depression', 'anxiety', 'stress']
      .map(
        (key) => `
      <div class="score-card">
        <div>
          <div class="score-title">${escapeHtml(DASS21_SUBSCALE_LABELS[key])}</div>
          <div class="score-num">${scores[key].score} <span>/42</span></div>
        </div>
        <span class="pill" style="${PRINT_TONE_STYLES[scores[key].tone] || PRINT_TONE_STYLES.neutral}">${escapeHtml(scores[key].label)}</span>
      </div>`
      )
      .join('')}
  </div>

  <div class="disclaimer">
    <strong>Catatan Klinis:</strong> Skor dihitung sesuai panduan standar DASS-21 (skor mentah &times; 2, Lovibond &amp; Lovibond). Bukan alat diagnosis tunggal; digunakan sebagai data awal pendukung asesmen psikolog. Simpan dokumen sesuai ketentuan kerahasiaan rekam medis.
  </div>

  <table>
    <thead>
      <tr>
        <th style="text-align:center;">#</th>
        <th>Pernyataan (1 minggu terakhir)</th>
        <th>Subskala</th>
        <th style="text-align:right;">Jawaban</th>
      </tr>
    </thead>
    <tbody>
      ${itemRowsHtml}
    </tbody>
  </table>

  <footer class="doc-footer">
    <span>Humind Telekonseling &middot; Portal Praktisi</span>
    <span>Dicetak ${escapeHtml(printedLabel)} WIB</span>
  </footer>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=860,height=960');
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();

  let printed = false;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      win.print();
    } catch {
      // User can click the print button inside the popup
    }
  };

  win.onload = () => window.setTimeout(triggerPrint, 180);
  window.setTimeout(triggerPrint, 550);
}

export default function Dass21PsychologistCard({
  submission: propSubmission = null,
  session = null,
  compact = false,
  defaultExpanded = false,
}) {
  const [showItems, setShowItems] = useState(defaultExpanded);
  const [fetchedSubmission, setFetchedSubmission] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (propSubmission || !session?.id) return undefined;
    let active = true;
    setIsLoading(true);
    engagementApi
      .getDass21ForPsychologist(session.id)
      .then((res) => {
        if (active) setFetchedSubmission(res?.data || null);
      })
      .catch(() => {
        if (active) setFetchedSubmission(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [propSubmission, session?.id]);

  const submission = propSubmission || fetchedSubmission;

  if (isLoading && !submission) {
    return (
      <div className="rounded-2xl border border-humind-neutral-200/80 bg-humind-surface/50 p-4 animate-pulse">
        <div className="h-4 w-40 rounded-full bg-humind-neutral-200/70" />
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="rounded-2xl border border-dashed border-humind-neutral-200 bg-humind-surface/50 p-4 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-humind-ink">
          <ClipboardText weight="duotone" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
          <span>Inventori Pra-Sesi (DASS-21)</span>
        </div>
        <p className="text-[11px] text-humind-neutral-500 leading-relaxed">
          Klien belum mengisi DASS-21 untuk sesi ini. Skor akan otomatis muncul di sini (hanya untuk Anda) setelah klien mengirimkannya.
        </p>
      </div>
    );
  }

  const scores = computeDass21Scores(submission.answers);
  const scaleMap = Object.fromEntries(
    DASS21_SCALE_OPTIONS.map((o) => [o.value, o.label])
  );

  return (
    <div className="rounded-2xl border border-humind-primary-100 bg-humind-primary-50/35 p-4 space-y-3.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-ink">
            <ClipboardText weight="duotone" className="w-4 h-4 text-humind-cobalt shrink-0" aria-hidden="true" />
            <span>Hasil DASS-21 Pra-Sesi</span>
          </div>
          <p className="text-[11px] text-humind-neutral-500 tabular-nums-clean">
            Diisi {formatSubmittedAt(submission.submitted_at)} WIB · Skor standar (×2)
          </p>
        </div>

        <button
          type="button"
          onClick={() => openDass21PrintReport(submission, session, scores)}
          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-humind-neutral-200 hover:border-humind-cobalt hover:text-humind-cobalt text-[11px] font-semibold text-humind-ink transition-colors whitespace-nowrap"
          title="Cetak atau simpan sebagai PDF (dokumen rahasia psikolog)"
        >
          <DownloadSimple weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Unduh PDF</span>
        </button>
      </div>

      {/* 3 Subscale Score Tiles */}
      <div className="grid grid-cols-3 gap-2">
        {['depression', 'anxiety', 'stress'].map((key) => {
          const item = scores[key];
          const toneCls = TONE_CLASSES[item.tone] || TONE_CLASSES.neutral;
          return (
            <div
              key={key}
              className="rounded-xl bg-white border border-humind-neutral-200/80 p-3 space-y-1.5"
            >
              <p className="text-[11px] font-semibold text-humind-neutral-500">
                {DASS21_SUBSCALE_LABELS[key]}
              </p>
              <p className="font-display text-xl font-bold text-humind-ink tabular-nums-clean leading-none">
                {item.score}
                <span className="text-[11px] font-medium text-humind-neutral-400">
                  /42
                </span>
              </p>
              <span
                className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-semibold leading-tight ${toneCls}`}
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-humind-neutral-600 leading-relaxed">
        <strong>Bukan diagnosis tunggal.</strong> Gunakan sebagai data awal pendukung asesmen klinis selama sesi; tidak pernah ditampilkan di sisi klien.
      </p>

      {/* Expandable 21-item Breakdown */}
      <div>
        <button
          type="button"
          onClick={() => setShowItems((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-humind-cobalt hover:underline"
        >
          <span>{showItems ? 'Sembunyikan rincian 21 item' : 'Lihat rincian jawaban 21 item'}</span>
          {showItems ? (
            <CaretUp weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <CaretDown weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        {showItems && (
          <div
            className={`mt-2.5 rounded-xl bg-white border border-humind-neutral-200/70 divide-y divide-humind-neutral-100 overflow-y-auto ${
              compact ? 'max-h-56' : 'max-h-80'
            }`}
          >
            {DASS21_ITEMS.map((item) => {
              const val = Number(
                submission.answers?.[item.id] ?? submission.answers?.[String(item.id)] ?? 0
              );
              return (
                <div
                  key={item.id}
                  className="px-3 py-2 flex items-start justify-between gap-3 text-[11px]"
                >
                  <div className="min-w-0 space-y-0.5">
                    <span className="text-humind-neutral-400 font-semibold mr-1.5 tabular-nums-clean">
                      {item.id}.
                    </span>
                    <span className="text-humind-ink leading-snug">{item.text}</span>
                    <span className="ml-1.5 text-[10px] text-humind-cobalt font-semibold">
                      ({DASS21_SUBSCALE_LABELS[item.subscale]})
                    </span>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-md font-semibold tabular-nums-clean ${
                      val >= 2
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-humind-surface text-humind-neutral-600'
                    }`}
                  >
                    {val} · {scaleMap[val] || '-'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
