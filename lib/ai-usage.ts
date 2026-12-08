import 'server-only';
import { after } from 'next/server';
import { and, eq, gte, sql } from 'drizzle-orm';
import { aiUsage, db, members, postItems, tickets } from './db';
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

/** Prijs van het AI-model in dollars per miljoen tokens (Claude Haiku 5.5), en een vaste wisselkoers voor de schatting. */
const PRICE_IN = 0.1;
const PRICE_OUT = 0.5;
const USD_EUR = 0.9;

export interface MonthRow {
  month: string; // JJJJ-MM
  calls: number;
  tokens: number;
  euros: number;
  tickets: number;
  letters: number;
}

/** Alle maanden met AI-gebruik, nieuwe tickets en binnengekomen brieven; nieuwste eerst. */
async function history(tenant: string): Promise<MonthRow[]> {
  const aiMonth = sql<string>`to_char(${aiUsage.at}, 'YYYY-MM')`;
  const ticketMonth = sql<string>`to_char(${tickets.createdAt}, 'YYYY-MM')`;
  const postMonth = sql<string>`left(${postItems.createdAt}, 7)`;
  const [ai, tk, po] = await Promise.all([
    db
      .select({ month: aiMonth, calls: sql<number>`count(*)::int`, input: sql<number>`coalesce(sum(${aiUsage.inputTokens}), 0)::int`, output: sql<number>`coalesce(sum(${aiUsage.outputTokens}), 0)::int` })
      .from(aiUsage)
      .where(eq(aiUsage.orgId, tenant))
      .groupBy(aiMonth),
    db.select({ month: ticketMonth, n: sql<number>`count(*)::int` }).from(tickets).where(eq(tickets.orgId, tenant)).groupBy(ticketMonth),
    db.select({ month: postMonth, n: sql<number>`count(*)::int` }).from(postItems).where(eq(postItems.orgId, tenant)).groupBy(postMonth),
  ]);
  const months = [...new Set([...ai, ...tk, ...po].map((r) => r.month))].sort().reverse();
  return months.map((month) => {
    const a = ai.find((r) => r.month === month);
    return {
      month,
      calls: a?.calls ?? 0,
      tokens: (a?.input ?? 0) + (a?.output ?? 0),
      euros: (((a?.input ?? 0) * PRICE_IN + (a?.output ?? 0) * PRICE_OUT) / 1_000_000) * USD_EUR,
      tickets: tk.find((r) => r.month === month)?.n ?? 0,
      letters: po.find((r) => r.month === month)?.n ?? 0,
    };
  });
}

/** Aantal aanroepen en verwerkte tekst per soort en per medewerker, deze en vorige maand. */
export async function usageSummary(tenant: string) {
  const out: { thisMonth: UsageRow[]; lastMonth: UsageRow[]; months: MonthRow[] } = { thisMonth: [], lastMonth: [], months: await history(tenant) };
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
