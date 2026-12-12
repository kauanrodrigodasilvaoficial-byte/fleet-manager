// Exportações profissionais: Excel (.xlsx de verdade, com abas) e PDF tabulado.
// Substitui os CSV/TXT simples que ficavam feios ao abrir.
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface SheetDef {
  name: string;
  rows: Record<string, unknown>[];
}

function autoWidth(rows: Record<string, unknown>[]): { wch: number }[] {
  if (!rows.length) return [{ wch: 20 }];
  const cols = Object.keys(rows[0]);
  return cols.map((c) => {
    let max = String(c).length;
    for (const r of rows.slice(0, 500)) max = Math.max(max, String(r[c] ?? '').length);
    return { wch: Math.min(42, Math.max(12, max + 2)) };
  });
}

export function downloadXlsx(fileName: string, sheets: SheetDef[]): void {
  const wb = XLSX.utils.book_new();
  for (const s of sheets) {
    const rows = s.rows.length ? s.rows : [{ '(sem dados)': '—' }];
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = autoWidth(rows);
    XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
  }
  XLSX.writeFile(wb, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
}

export function downloadPdf(opts: {
  fileName: string;
  title: string;
  meta: string[];
  head: string[];
  body: (string | number)[][];
  foot?: (string | number)[];
}): void {
  const doc = new jsPDF();
  doc.setFontSize(15);
  doc.text(opts.title, 14, 15);
  doc.setFontSize(9);
  doc.setTextColor(90);
  opts.meta.forEach((m, i) => doc.text(m, 14, 22 + i * 5));
  doc.setTextColor(0);
  autoTable(doc, {
    startY: 24 + opts.meta.length * 5,
    head: [opts.head],
    body: opts.body.length ? opts.body : [['—', 'Sem dados no período']],
    foot: opts.foot ? [opts.foot] : undefined,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [31, 99, 224], textColor: 255, fontStyle: 'bold' },
    footStyles: { fillColor: [240, 240, 240], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 248, 248] },
  });
  doc.save(opts.fileName.endsWith('.pdf') ? opts.fileName : `${opts.fileName}.pdf`);
}

export function downloadCsv(fileName: string, rows: Record<string, unknown>[]): void {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const text = '﻿' + [cols.join(';'), ...rows.map((r) => cols.map((c) => esc(r[c])).join(';'))].join('\n');
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export const BRL = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
