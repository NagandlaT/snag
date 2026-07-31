// Minimal CSV export helper. Produces an Excel-friendly file (UTF-8 with BOM so
// Excel reads accented characters correctly) and triggers a browser download.

type Cell = string | number | null | undefined;

function escapeCell(value: Cell): string {
  const s = value == null ? "" : String(value);
  // Quote if the value contains a comma, quote, or newline; double up quotes.
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Cell[][]
): void {
  const lines = [headers, ...rows].map((r) => r.map(escapeCell).join(","));
  const BOM = String.fromCharCode(0xfeff); // helps Excel detect UTF-8
  const blob = new Blob([BOM + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function csvDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}
