/**
 * Utilitas ekspor Rangkuman Pasca-Sesi Humind (Salin Teks, Unduh .txt, dan Cetak / Simpan PDF).
 * Hanya mengekspor rangkuman yang memang dibagikan ke klien (tidak pernah memuat catatan klinis privat).
 */

function escapeHtml(value = '') {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatReadableDate(isoDate) {
  if (!isoDate) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(`${isoDate}T00:00:00+07:00`));
  } catch {
    return isoDate;
  }
}

export function formatSummaryPlainText({ session, summary }) {
  if (!summary) return '';
  const practitionerName = session?.practitioner?.full_name_with_title || 'Praktisi Humind';
  const roleLabel = session?.practitioner?.clinical_role || 'Praktisi';
  const dateLabel = formatReadableDate(session?.scheduled_date);
  const timeLabel =
    session?.start_time && session?.end_time
      ? `${session.start_time}–${session.end_time} WIB`
      : '-';

  const lines = [
    '============================================================',
    'HUMIND — RANGKUMAN PASCA-SESI KONSELING',
    '============================================================',
    `Praktisi     : ${practitionerName} (${roleLabel})`,
    `Tanggal      : ${dateLabel}`,
    `Jadwal       : ${timeLabel}`,
    `Kode Order   : ${session?.order_number || '-'}`,
    '',
    '1. POIN UTAMA PEMBAHASAN',
    summary.key_takeaways || '-',
    '',
    '2. RENCANA AKSI PEMULIHAN',
    summary.action_plan || '-',
  ];

  if (summary.coping_homework) {
    lines.push('', '3. LATIHAN MANDIRI DI RUMAH', summary.coping_homework);
  }

  if (summary.recommended_follow_up) {
    lines.push(
      '',
      'SARAN TINDAK LANJUT',
      'Praktisi menyarankan mempertimbangkan sesi lanjutan untuk memantau progres rencana aksimu.'
    );
  }

  lines.push(
    '',
    '------------------------------------------------------------',
    'Dokumen pribadi untuk klien Humind. Simpan di tempat yang aman.',
    'Catatan klinis pribadi praktisi tidak disertakan dalam dokumen ini.'
  );

  return lines.join('\n');
}

export async function copySummaryToClipboard({ session, summary }) {
  const text = formatSummaryPlainText({ session, summary });
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
      return true;
    } catch {
      return false;
    }
  }
}

export function downloadSummaryTxt({ session, summary }) {
  const text = formatSummaryPlainText({ session, summary });
  if (!text) return;
  const safeCode = String(session?.order_number || session?.scheduled_date || 'sesi')
    .replace(/[^a-zA-Z0-9_-]+/g, '-');
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rangkuman-humind-${safeCode}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function printSummaryPdf({ session, summary }) {
  if (!summary || typeof window === 'undefined') return false;
  const practitionerName = escapeHtml(
    session?.practitioner?.full_name_with_title || 'Praktisi Humind'
  );
  const roleLabel = escapeHtml(session?.practitioner?.clinical_role || 'Praktisi');
  const dateLabel = escapeHtml(formatReadableDate(session?.scheduled_date));
  const timeLabel = escapeHtml(
    session?.start_time && session?.end_time
      ? `${session.start_time}–${session.end_time} WIB`
      : '-'
  );
  const orderNumber = escapeHtml(session?.order_number || '-');
  const takeaways = escapeHtml(summary.key_takeaways || '-').replace(/\n/g, '<br />');
  const actionPlan = escapeHtml(summary.action_plan || '-').replace(/\n/g, '<br />');
  const homework = summary.coping_homework
    ? escapeHtml(summary.coping_homework).replace(/\n/g, '<br />')
    : '';

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Rangkuman Sesi Humind — ${orderNumber}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0F172A;
      margin: 0;
      padding: 36px 40px;
      line-height: 1.6;
      background: #FFFFFF;
    }
    .header {
      border-bottom: 2px solid #2554D7;
      padding-bottom: 16px;
      margin-bottom: 24px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
    }
    .brand {
      font-size: 20px;
      font-weight: 800;
      color: #2554D7;
      letter-spacing: -0.02em;
    }
    .subtitle {
      font-size: 12px;
      color: #64748B;
      margin-top: 2px;
    }
    .meta {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 14px;
      padding: 14px 18px;
      margin-bottom: 22px;
      font-size: 13px;
    }
    .meta-row { margin: 4px 0; }
    .meta-label { color: #64748B; display: inline-block; width: 110px; }
    .section {
      border: 1px solid #E2E8F0;
      border-radius: 14px;
      padding: 16px 18px;
      margin-bottom: 14px;
      page-break-inside: avoid;
    }
    .section-title {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #2554D7;
      margin: 0 0 8px 0;
    }
    .section-body { font-size: 14px; margin: 0; color: #1E293B; }
    .followup {
      background: #FFFBEB;
      border: 1px solid #FDE68A;
      color: #78350F;
      border-radius: 12px;
      padding: 12px 16px;
      font-size: 13px;
      margin-top: 14px;
    }
    .footer {
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px solid #E2E8F0;
      font-size: 11px;
      color: #64748B;
    }
    @media print {
      body { padding: 16px 20px; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Humind</div>
      <div class="subtitle">Rangkuman Pasca-Sesi Konseling</div>
    </div>
    <div class="subtitle">Order: ${orderNumber}</div>
  </div>

  <div class="meta">
    <div class="meta-row"><span class="meta-label">Praktisi</span><strong>${practitionerName}</strong> (${roleLabel})</div>
    <div class="meta-row"><span class="meta-label">Tanggal</span>${dateLabel}</div>
    <div class="meta-row"><span class="meta-label">Jadwal</span>${timeLabel}</div>
  </div>

  <div class="section">
    <h2 class="section-title">Poin Utama Pembahasan</h2>
    <p class="section-body">${takeaways}</p>
  </div>

  <div class="section">
    <h2 class="section-title">Rencana Aksi Pemulihan</h2>
    <p class="section-body">${actionPlan}</p>
  </div>

  ${
    homework
      ? `<div class="section">
    <h2 class="section-title">Latihan Mandiri di Rumah</h2>
    <p class="section-body">${homework}</p>
  </div>`
      : ''
  }

  ${
    summary.recommended_follow_up
      ? `<div class="followup"><strong>Saran Tindak Lanjut:</strong> Praktisi menyarankan mempertimbangkan sesi lanjutan untuk memantau progres rencana aksimu.</div>`
      : ''
  }

  <div class="footer">
    Dokumen pribadi untuk klien Humind. Simpan di tempat yang aman. Catatan klinis pribadi praktisi tidak disertakan dalam dokumen ini.
  </div>

  <script>
    window.addEventListener('load', () => {
      setTimeout(() => { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=820,height=920');
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
