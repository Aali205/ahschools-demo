// Reads the first sheet of an Excel file (.xlsx) in the browser: no library, nothing leaves the computer.
// An .xlsx file is a zip of XML parts; only the shared texts and the first sheet are opened.
const DATE_HEAD = /dob|birth|date|ميلاد|مواليد|تولد|تاريخ/i;
async function unzip(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf), out = {};
  let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('invalid_file');
  let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0 && v.getUint32(p, true) === 0x02014b50; i--) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)), from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
    out[name] = async () => { const raw = new Blob([u.subarray(from, from + size)]); return method ? new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : raw.text(); };
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}
const xml = s => new DOMParser().parseFromString(s, 'application/xml'), tags = (n, t) => [...n.getElementsByTagNameNS('*', t)];
const words = n => tags(n, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
const col = ref => [...ref.replace(/\d/g, '')].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
const day = n => new Date(Math.round((n - 25569) * 864e5)).toISOString().slice(0, 10);
export async function readXlsx(file) {
  const z = await unzip(await file.arrayBuffer());
  const shared = z['xl/sharedStrings.xml'] ? tags(xml(await z['xl/sharedStrings.xml']()), 'si').map(words) : [];
  // The first tab the person sees, which is not always sheet1.xml.
  const first = tags(xml(await z['xl/workbook.xml']()), 'sheet').find(s => !s.getAttribute('state')), rid = first?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
  const rel = z['xl/_rels/workbook.xml.rels'] ? tags(xml(await z['xl/_rels/workbook.xml.rels']()), 'Relationship').find(r => r.getAttribute('Id') === rid)?.getAttribute('Target') : null;
  const part = rel ? (rel.startsWith('/') ? rel.slice(1) : `xl/${rel}`) : 'xl/worksheets/sheet1.xml';
  if (!z[part]) throw new Error('invalid_file');
  const rows = tags(xml(await z[part]()), 'row').map(r => {
    const cells = [];
    tags(r, 'c').forEach((c, i) => {
      const t = c.getAttribute('t'), v = tags(c, 'v')[0]?.textContent ?? '', ref = c.getAttribute('r');
      cells[ref ? col(ref) : i] = t === 's' ? shared[+v] ?? '' : t === 'inlineStr' ? words(c) : v;
    });
    return Array.from(cells, x => String(x ?? '').trim());
  }).filter(r => r.some(Boolean));
  if (!rows.length) return rows;
  const w = rows[0].length, dates = rows[0].map(h => DATE_HEAD.test(h));
  return [rows[0], ...rows.slice(1).map(r => Array.from({ length: w }, (_, i) => { const x = r[i] ?? ''; return dates[i] && /^\d{4,5}(\.\d+)?$/.test(x) && +x > 3000 ? day(+x) : /^\d+(\.\d+)?E\+?\d+$/i.test(x) ? String(Math.round(+x)) : x; }))];
}
