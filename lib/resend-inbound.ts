import 'server-only';
import { Resend } from 'resend';
import type { InboundMail } from './db/inbound';

const MAX = 3 * 1024 * 1024; // bijlagen tot 3 MB (de rest slaan we over)
const OK_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export const resend = () => new Resend(process.env.RESEND_API_KEY);

/** Controleert dat het bericht echt van Resend komt. Zonder geheim weigeren we alles. */
export function verify(payload: string, headers: Headers) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) throw new Error('RESEND_WEBHOOK_SECRET ontbreekt');
  return resend().webhooks.verify({
    payload,
    headers: { id: headers.get('svix-id') ?? '', timestamp: headers.get('svix-timestamp') ?? '', signature: headers.get('svix-signature') ?? '' },
    webhookSecret: secret,
  }) as unknown as { type: string; data: { email_id: string } };
}

const header = (h: Record<string, string> | undefined, name: string) => {
  if (!h) return undefined;
  const k = Object.keys(h).find((x) => x.toLowerCase() === name);
  return k ? h[k] : undefined;
};
const idsOf = (v?: string) => (v ? v.match(/<[^>]+>/g) ?? [v.trim()] : []);

/** Haalt de volledige mail en de bijlagen op bij Resend (de webhook bevat alleen een id). */
export async function fetchMail(emailId: string): Promise<InboundMail> {
  const r = resend();
  const got = await r.emails.receiving.get(emailId);
  if (got.error || !got.data) throw new Error(`Mail ophalen mislukt: ${got.error?.message ?? 'onbekend'}`);
  const m = got.data as unknown as { from: string; to: string[]; subject: string; text?: string; html?: string; headers?: Record<string, string> };
  const attachments: InboundMail['attachments'] = [];
  const list = await r.emails.receiving.attachments.list({ emailId });
  for (const a of ((list.data as unknown as { data?: Record<string, unknown>[] })?.data ?? (list.data as unknown as Record<string, unknown>[]) ?? [])) {
    const type = String(a.content_type ?? '');
    const url = String(a.download_url ?? '');
    if (!url || !OK_TYPES.includes(type) || Number(a.size ?? 0) > MAX) continue;
    const res = await fetch(url);
    if (!res.ok) continue;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX) continue;
    attachments.push({ name: String(a.filename ?? 'bijlage'), mediaType: type, data: buf.toString('base64') });
  }
  const html = (m.html ?? '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, '');
  return {
    id: emailId,
    from: m.from,
    to: m.to ?? [],
    subject: m.subject ?? '',
    text: m.text || html,
    messageId: idsOf(header(m.headers, 'message-id'))[0],
    inReplyTo: idsOf(header(m.headers, 'in-reply-to'))[0],
    references: idsOf(header(m.headers, 'references')),
    attachments,
  };
}
