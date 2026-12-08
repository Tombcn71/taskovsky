import 'server-only';
import { after } from 'next/server';
import { and, eq, gte, sql } from 'drizzle-orm';
import { aiUsage, db, members } from './db';
import type { Track } from './ai';
import { uid } from '@/app/app/lib/seed';

export type AiKind = 'aanslag' | 'brief' | 'contract' | 'velden' | 'antwoord' | 'ticket' | 'post';

/** Geeft de functie waarmee een AI-aanroep zichzelf meldt. Zonder ingelogde gebruiker (lokaal) wordt niets vastgelegd. */
export function trackerFor(tenant: { tenant: string; userId: string } | null, kind: AiKind): Track | undefined {
  if (!tenant) return undefined;
  // after(): de server blijft wakker tot de telling is weggeschreven (anders gaat hij op Vercel verloren)
  return (usage) => {
    after(async () => {
      try {
        const [m] = await db.select({ id: members.id }).from(members).where(and(eq(members.orgId, tenant.tenant), eq(members.clerkUserId, tenant.userId)));
        await db.insert(aiUsage).values({ orgId: tenant.tenant, id: uid(), memberId: m?.id ?? null, kind, inputTokens: usage.input_tokens ?? 0, outputTokens: usage.output_tokens ?? 0 });
      } catch (e) {
        console.error('AI-gebruik vastleggen mislukt', e);
      }
    });
  };
}

const monthStart = (back = 0) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() - back, 1);
};

export interface UsageRow {
  kind: string;
  memberId: string | null;
  calls: number;
  tokens: number;
}

/** Aantal aanroepen en verwerkte tekst per soort en per medewerker, deze en vorige maand. */
export async function usageSummary(tenant: string) {
  const out: { thisMonth: UsageRow[]; lastMonth: UsageRow[] } = { thisMonth: [], lastMonth: [] };
  for (const [key, back] of [['thisMonth', 0], ['lastMonth', 1]] as const) {
    const from = monthStart(back);
    const to = monthStart(back - 1);
    out[key] = await db
      .select({ kind: aiUsage.kind, memberId: aiUsage.memberId, calls: sql<number>`count(*)::int`, tokens: sql<number>`coalesce(sum(${aiUsage.inputTokens} + ${aiUsage.outputTokens}), 0)::int` })
      .from(aiUsage)
      .where(and(eq(aiUsage.orgId, tenant), gte(aiUsage.at, from), sql`${aiUsage.at} < ${to}`))
      .groupBy(aiUsage.kind, aiUsage.memberId);
  }
  return out;
}
