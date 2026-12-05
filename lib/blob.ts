import 'server-only';
import { del, get, put } from '@vercel/blob';
import { uid } from '@/app/app/lib/seed';

/** Bestanden staan in Vercel Blob (privé, in Frankfurt). Zonder koppeling (bijv. lokaal) staan ze nog in de database. */
export const blobEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

const safe = (name: string) => name.normalize('NFD').replace(/[^\w.\-]+/g, '_').slice(-80) || 'bestand';

/** Het pad voor een nieuw bestand van dit kantoor; de browser uploadt daar rechtstreeks naartoe. */
export const newPath = (tenant: string, folder: string, name: string) => `${tenant}/${folder}/${uid()}-${safe(name)}`;

/** Bewaart een bestand onder de map van het kantoor en geeft het pad terug. */
export async function saveFile(tenant: string, folder: string, name: string, body: Buffer, contentType: string) {
  const res = await put(`${tenant}/${folder}/${uid()}-${safe(name)}`, body, { access: 'private', contentType, addRandomSuffix: true });
  return res.pathname;
}

/** Leest een bewaard bestand helemaal in (voor de AI). */
export async function readBytes(tenant: string, pathname: string) {
  const f = await readFile(tenant, pathname);
  if (!f) return null;
  return { bytes: Buffer.from(await new Response(f.stream).arrayBuffer()), mediaType: f.blob.contentType };
}

/** Leest een bestand, alleen uit de map van het eigen kantoor. */
export async function readFile(tenant: string, pathname: string) {
  if (!pathname.startsWith(`${tenant}/`) || pathname.includes('..')) return null;
  const r = await get(pathname, { access: 'private' });
  return r && r.statusCode === 200 ? r : null;
}

export async function removeFiles(tenant: string, pathnames: string[]) {
  const mine = pathnames.filter((p) => p.startsWith(`${tenant}/`));
  if (!mine.length || !blobEnabled()) return;
  try {
    await del(mine);
  } catch (e) {
    console.error('Bestanden verwijderen mislukt', e);
  }
}
