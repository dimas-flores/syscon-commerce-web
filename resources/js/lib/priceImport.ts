import { parseCsv } from './csv';

export type CostRow = { sku: string; cost: string; description?: string; imageUrl?: string };

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();

/** "1,234.50", "140,5" and Excel's 140.19999999 all end up as two decimals. */
function money(text: string): string | null {
  let value = text.replace(/s\/|\s/gi, '');
  value = value.includes('.') ? value.replace(/,/g, '') : value.replace(',', '.');
  return /^\d+(\.\d+)?$/.test(value) && Number(value) >= 0.01 ? Number(value).toFixed(2) : null;
}

/** Reads the header row (sku, costo and optionally descripcion, imagen) and checks every line. */
export function toCostRows(table: string[][]): CostRow[] {
  const header = (table[0] ?? []).map(plain);
  const column = (...names: string[]) => header.findIndex((cell) => names.includes(cell));
  const sku = column('sku', 'codigo');
  const cost = column('costo', 'precio', 'precio costo');
  const description = column('descripcion');
  const image = column('imagen', 'foto');
  if (sku < 0 || cost < 0) throw new Error('La primera fila debe tener las columnas sku y costo.');
  const seen = new Set<string>();
  const rows = table.slice(1).flatMap((line, index) => {
    const code = (line[sku] ?? '').trim();
    const raw = (line[cost] ?? '').trim();
    // The template lists every product: the ones left without cost stay as they are.
    if (!raw) return [];
    const value = money(raw);
    if (!code || !value)
      throw new Error(`Fila ${index + 2}: falta el código o el costo no es válido.`);
    if (seen.has(code.toUpperCase()))
      throw new Error(`Fila ${index + 2}: el código ${code} está repetido.`);
    seen.add(code.toUpperCase());
    const text = (line[description] ?? '').trim();
    const url = (line[image] ?? '').trim();
    return [
      { sku: code, cost: value, ...(text && { description: text }), ...(url && { imageUrl: url }) },
    ];
  });
  if (!rows.length) throw new Error('El archivo no tiene productos.');
  return rows;
}

/** An .xlsx file is a zip of XML files; the browser can inflate it without extra libraries. */
async function unzip(buffer: ArrayBuffer): Promise<(name: string) => Promise<string>> {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('El archivo no es un Excel (.xlsx) válido.');
  const files = new Map<string, { method: number; start: number; size: number }>();
  let entry = view.getUint32(end + 16, true);
  for (let i = 0; i < view.getUint16(end + 10, true); i++) {
    const nameLength = view.getUint16(entry + 28, true);
    const name = new TextDecoder().decode(new Uint8Array(buffer, entry + 46, nameLength));
    const local = view.getUint32(entry + 42, true);
    files.set(name, {
      method: view.getUint16(entry + 10, true),
      size: view.getUint32(entry + 20, true),
      start: local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true),
    });
    entry += 46 + nameLength + view.getUint16(entry + 30, true) + view.getUint16(entry + 32, true);
  }
  return async (name) => {
    const file = files.get(name);
    if (!file) return '';
    const bytes = new Blob([new Uint8Array(buffer, file.start, file.size)]);
    if (!file.method) return bytes.text();
    return new Response(bytes.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
}

const unescape = (text: string) =>
  text.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (_, code: string) =>
    code[0] === '#'
      ? String.fromCodePoint(Number(code[1] === 'x' ? `0x${code.slice(2)}` : code.slice(1)))
      : { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[code.toLowerCase() as 'amp']!,
  );

/** Text of a cell or shared string, joining the pieces of formatted text. */
const textOf = (xml: string) =>
  unescape([...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((match) => match[1]).join(''));

/** Rows of the first sheet. */
export async function parseXlsx(buffer: ArrayBuffer): Promise<string[][]> {
  const read = await unzip(buffer);
  const shared = [...(await read('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(
    (match) => textOf(match[1]),
  );
  const sheet = await read('xl/worksheets/sheet1.xml');
  return [...sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].map((row) => {
    const cells: string[] = [];
    for (const [, attributes, body = ''] of row[1].matchAll(
      /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,
    )) {
      const letters = /\br="([A-Z]+)/.exec(attributes)?.[1] ?? '';
      const column = [...letters].reduce((n, letter) => n * 26 + letter.charCodeAt(0) - 64, 0) - 1;
      const value = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1] ?? '';
      cells[column < 0 ? cells.length : column] = attributes.includes('t="s"')
        ? (shared[Number(value)] ?? '')
        : attributes.includes('t="inlineStr"')
          ? textOf(body)
          : unescape(value);
    }
    return Array.from(cells, (cell) => cell ?? '');
  });
}

export async function readCostFile(file: File): Promise<CostRow[]> {
  if (/\.xlsx$/i.test(file.name)) return toCostRows(await parseXlsx(await file.arrayBuffer()));
  if (/\.(csv|txt)$/i.test(file.name)) return toCostRows(parseCsv(await file.text()));
  throw new Error('Sube un archivo .xlsx o .csv.');
}
