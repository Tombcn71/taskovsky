import 'server-only';
import JSZip from 'jszip';

/** Wat we uit een bestand kunnen halen: tekst, of (bij Pages, Numbers, Keynote) de voorbeeld-pdf die erin zit. */
export type Extracted = { text: string } | { pdf: Buffer };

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
    return pdf ? { pdf } : null;
  }
  return null;
}
