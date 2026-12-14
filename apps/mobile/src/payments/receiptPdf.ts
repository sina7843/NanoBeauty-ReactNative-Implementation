import { fontFamily, light } from '@nano/design-tokens';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

/** One receipt as it reads on PAY-09: the heading lines, then label / value rows in groups (a rule between groups). */
export interface ReceiptDoc {
  title: string;
  clinic: string;
  address: string | null;
  status: string;
  groups: { label: string; value: string; strong?: boolean }[][];
  notes: string[];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The PDF page (R5-PAY-1): the same rows, words and order as the screen, nothing added. Brand faces by name: the
 * app's embedded Sora is used where the print renderer can see app fonts (iOS); see docs/deviations.md "PAY-09 PDF".
 */
export function receiptHtml(doc: ReceiptDoc): string {
  const rows = doc.groups
    .map((g) => g.map((r) => `<tr${r.strong ? ' class="strong"' : ''}><td>${esc(r.label)}</td><td class="v">${esc(r.value)}</td></tr>`).join(''))
    .join('<tr class="rule"><td colspan="2"></td></tr>');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(doc.title)}</title><style>
body{font-family:'${fontFamily.sans.regular}',sans-serif;color:${light.ink};margin:40px;font-size:13px;line-height:1.5}
h1{font-family:'${fontFamily.serif.regular}',serif;font-weight:400;font-size:24px;margin:0 0 4px}
.status{font-family:'${fontFamily.sans.semibold}',sans-serif;margin:0 0 16px}
table{width:100%;border-collapse:collapse}td{padding:4px 0;vertical-align:baseline}td.v{text-align:right}
tr.strong td{font-family:'${fontFamily.sans.semibold}',sans-serif;font-size:16px}
tr.rule td{border-top:1px solid ${light.line};padding:0;height:8px}p.note{color:${light.inkMuted};margin:12px 0 0}
</style></head><body><h1>${esc(doc.clinic)}</h1>${doc.address ? `<p>${esc(doc.address)}</p>` : ''}<p class="status">${esc(doc.status)}</p>
<table>${rows}</table>${doc.notes.map((n) => `<p class="note">${esc(n)}</p>`).join('')}</body></html>`;
}

/**
 * Writes the receipt as a PDF in the app's cache and opens the system share sheet (Save to Files, Print, Mail…).
 * Resolves false when the phone can't share files or the PDF couldn't be made, so the screen can say so.
 */
export async function shareReceiptPdf(doc: ReceiptDoc): Promise<boolean> {
  try {
    if (!(await Sharing.isAvailableAsync())) return false;
    const { uri } = await Print.printToFileAsync({ html: receiptHtml(doc) });
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: doc.title });
    return true;
  } catch {
    return false;
  }
}
