import 'server-only';
import JSZip from 'jszip';

/** Wat we uit een bestand kunnen halen: tekst, of (als er geen tekst te vinden is) de voorbeeldfoto die in Pages, Numbers en Keynote zit. */
export type Extracted = { text: string } | { pdf: Buffer } | { image: Buffer };

const MAX_TEXT = 120_000;

const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

const clean = (s: string) => s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const tagsOut = (xml: string) => decode(xml.replace(/<[^>]+>/g, ''));

/** Alle <tag>…</tag>-teksten in één alinea samenvoegen (bijv. w:t in w:p). */
const texts = (xml: string, tag: string) => [...xml.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => tagsOut(m[1]));

function docx(xml: string) {
  return xml
    .split(/<\/w:p>/)
    .map((p) =>
      [...p.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>/g)]
        .map((m) => (m[0] === '<w:tab/>' ? '\t' : m[0] === '<w:br/>' ? '\n' : decode(m[1])))
        .join(''),
    )
    .join('\n');
}

async function xlsx(zip: JSZip) {
  const shared = zip.file('xl/sharedStrings.xml');
  const strings = shared ? [...(await shared.async('string')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => texts(m[1], 't').join('')) : [];
  const names = [...((await zip.file('xl/workbook.xml')?.async('string')) ?? '').matchAll(/<sheet [^>]*name="([^"]*)"/g)].map((m) => decode(m[1]));
  const sheets = Object.keys(zip.files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f)).sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
  const out: string[] = [];
  for (const [i, f] of sheets.entries()) {
    const xml = await zip.file(f)!.async('string');
    out.push(`# ${names[i] ?? `Blad ${i + 1}`}`);
    for (const row of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
      const cells = [...row[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map((c) => {
        const body = c[2] ?? '';
        const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? '';
        if (/t="s"/.test(c[1])) return strings[Number(v)] ?? '';
        if (/t="inlineStr"/.test(c[1])) return texts(body, 't').join('');
        return decode(v);
      });
      if (cells.some(Boolean)) out.push(cells.join('\t'));
    }
  }
  return out.join('\n');
}

const odf = (xml: string) =>
  decode(
    xml
      .replace(/<text:tab\/>/g, '\t')
      .replace(/<text:line-break\/>/g, '\n')
      .replace(/<\/(text:p|text:h|table:table-row)>/g, '\n')
      .replace(/<\/table:table-cell>/g, '\t')
      .replace(/<[^>]+>/g, ''),
  );

async function pptx(zip: JSZip) {
  const slides = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
  const out: string[] = [];
  for (const [i, f] of slides.entries()) out.push(`# Dia ${i + 1}`, ...texts(await zip.file(f)!.async('string'), 'a:t'));
  return out.join('\n');
}

const rtf = (s: string) =>
  s
    .replace(/\\'([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\tab/g, '\t')
    .replace(/\{\\\*[^{}]*\}/g, '')
    .replace(/\\[a-z]+-?\d* ?/gi, '')
    .replace(/[{}]/g, '');

/** Snappy-blok uitpakken (Apple bewaart de inhoud van Pages, Numbers en Keynote zo). */
function snappy(src: Buffer): Buffer {
  let pos = 0;
  let len = 0;
  for (let shift = 0; ; shift += 7) {
    const b = src[pos++];
    len |= (b & 0x7f) << shift;
    if (!(b & 0x80)) break;
  }
  const out = Buffer.alloc(len);
  let o = 0;
  while (pos < src.length && o < len) {
    const tag = src[pos++];
    const kind = tag & 3;
    if (kind === 0) {
      let n = tag >> 2;
      if (n >= 60) {
        const extra = n - 59;
        n = 0;
        for (let i = 0; i < extra; i++) n |= src[pos++] << (8 * i);
      }
      n += 1;
      src.copy(out, o, pos, pos + n);
      pos += n;
      o += n;
    } else {
      let n: number;
      let off: number;
      if (kind === 1) {
        n = 4 + ((tag >> 2) & 7);
        off = ((tag >> 5) << 8) | src[pos++];
      } else if (kind === 2) {
        n = 1 + (tag >> 2);
        off = src[pos] | (src[pos + 1] << 8);
        pos += 2;
      } else {
        n = 1 + (tag >> 2);
        off = src[pos] | (src[pos + 1] << 8) | (src[pos + 2] << 16) | (src[pos + 3] << 24);
        pos += 4;
      }
      for (let i = 0; i < n; i++, o++) out[o] = out[o - off];
    }
  }
  return out;
}

/** Een .iwa-bestand bestaat uit stukken (kop van 4 bytes + Snappy-blok); samen vormen ze berichten met tekst erin. */
function iwaStrings(file: Buffer): string[] {
  const parts: Buffer[] = [];
  for (let pos = 0; pos + 4 <= file.length; ) {
    if (file[pos] !== 0) break;
    const n = file[pos + 1] | (file[pos + 2] << 8) | (file[pos + 3] << 16);
    try {
      parts.push(snappy(file.subarray(pos + 4, pos + 4 + n)));
    } catch {
      break;
    }
    pos += 4 + n;
  }
  const text = Buffer.concat(parts).toString('utf8');
  // stukken leesbare tekst (letters, cijfers, leestekens, spaties, regelovergangen), geen binaire rommel
  return [...text.matchAll(/[\p{L}\p{N}\p{P}\p{S}\p{Zs}\n\t]{4,}/gu)].map((m) => m[0].trim()).filter((x) => /\p{L}{3}|\d{2}/u.test(x));
}

const CAL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'Jan', 'Feb', 'Mar', 'Apr', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'gregorian', 'latn', 'AM', 'PM', 'BC', 'AD', 'Before Christ', 'Anno Domini', 'Q1', 'Q2', 'Q3', 'Q4', '1st quarter', '2nd quarter', '3rd quarter', '4th quarter'];
/** Vaste gegevens die Apple in elk bestand zet (maand- en dagnamen, taalcode) zijn geen inhoud. */
const boilerplate = (piece: string) =>
  /^[a-z]{2}_[A-Z]{2}/.test(piece) ||
  /^\d+\.\d+$/.test(piece) ||
  piece.split('\t').every((part) => {
    const letters = part.replace(/[^\p{L}\p{N} ]/gu, '');
    return CAL.some((w) => part.startsWith(w) && letters.length <= w.length + 1);
  });

const IWA_SKIP = /(DocumentStylesheet|Metadata|ViewState|AnnotationAuthorStorage|CalculationEngine|\/Tables\/Tile-)/;

/** Tekst uit een Pages-, Numbers- of Keynote-bestand; zonder tekst de voorbeeldfoto als vangnet. */
async function appleIwork(zip: JSZip): Promise<Extracted | null> {
  const files = Object.keys(zip.files).filter((f) => /\.iwa$/.test(f) && !IWA_SKIP.test(f)).sort();
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const f of files) {
    for (const piece of iwaStrings(await zip.file(f)!.async('nodebuffer'))) {
      if (seen.has(piece) || boilerplate(piece) || !/\p{Ll}{3}/u.test(piece) || /^(Blank$|Standard TOC|iso-a\d|Application\/|\d{4}-\d{2}-\d{2}T)/.test(piece)) continue;
      seen.add(piece);
      lines.push(piece);
    }
  }
  const text = clean(lines.join('\n'));
  if (text.replace(/\s/g, '').length >= 20) return { text: text.slice(0, MAX_TEXT) };
  const preview = zip.file('preview.jpg') ?? zip.file('QuickLook/Thumbnail.jpg');
  return preview ? { image: await preview.async('nodebuffer') } : null;
}

const ext = (name: string) => name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? '';
const TEXT_EXT = new Set(['txt', 'csv', 'tsv', 'md', 'json', 'xml', 'log', 'ini', 'eml', 'ics', 'yml', 'yaml']);

/**
 * Haalt de tekst uit een bestand: gewone tekst, Word, Excel, PowerPoint, OpenDocument, RTF en HTML.
 * Pages, Numbers en Keynote bevatten een voorbeeld-pdf; die geven we terug zodat de AI hem kan lezen.
 * Oude binaire formaten (.doc, .xls) en onbekende bestanden geven null.
 */
export async function extractText(bytes: Buffer, name: string, mediaType: string): Promise<Extracted | null> {
  const e = ext(name);
  const cap = (s: string): Extracted | null => (clean(s) ? { text: clean(s).slice(0, MAX_TEXT) } : null);

  if (TEXT_EXT.has(e) || mediaType.startsWith('text/plain') || mediaType === 'text/csv' || mediaType === 'application/json') return cap(bytes.toString('utf8'));
  if (e === 'html' || e === 'htm' || mediaType === 'text/html') return cap(tagsOut(bytes.toString('utf8').replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<(br|\/p|\/div|\/tr|\/h\d)\s*\/?>/gi, '\n')));
  if (e === 'rtf' || mediaType === 'application/rtf' || mediaType === 'text/rtf') return cap(rtf(bytes.toString('latin1')));

  // alles hieronder is een zip-bestand
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(bytes);
  } catch {
    return null;
  }
  const read = async (f: string) => zip.file(f)?.async('string');
  if (e === 'docx' || e === 'docm' || e === 'dotx') {
    const x = await read('word/document.xml');
    return x ? cap(docx(x)) : null;
  }
  if (e === 'xlsx' || e === 'xlsm') return cap(await xlsx(zip));
  if (e === 'pptx') return cap(await pptx(zip));
  if (e === 'odt' || e === 'ods' || e === 'odp') {
    const x = await read('content.xml');
    return x ? cap(odf(x)) : null;
  }
  if (e === 'pages' || e === 'numbers' || e === 'key') {
    const pdf = await zip.file('QuickLook/Preview.pdf')?.async('nodebuffer');
    return pdf ? { pdf } : appleIwork(zip);
  }
  return null;
}
