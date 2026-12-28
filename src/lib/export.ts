export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function downloadJSON(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}

export function downloadDoc(filename: string, title: string, htmlBody: string) {
  const doc = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  body { font-family: Arial, sans-serif; color: #1f2937; line-height: 1.5; font-size: 11pt; margin: 24px; }
  h1 { font-size: 16pt; color: #3b227a; border-bottom: 2px solid #482b91; padding-bottom: 6px; margin-bottom: 12px; }
  h2 { font-size: 12.5pt; color: #211245; margin-top: 18px; margin-bottom: 6px; }
  h3 { font-size: 11pt; color: #3b227a; margin-top: 12px; margin-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 10pt; }
  th, td { border: 1px solid #9ca3af; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #ede7f7; color: #211245; }
  ul, ol { margin: 6px 0 6px 20px; }
  .meta { font-size: 10pt; color: #4b5563; margin-bottom: 14px; }
</style>
</head>
<body>${htmlBody}</body>
</html>`;
  const blob = new Blob(['\uFEFF' + doc], { type: 'application/msword;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.doc') ? filename : `${filename}.doc`);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function escapeHtml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
