/**
 * Laden en opslaan van een complete werkomgeving voor één kantoor (tenant).
 * Elke query is beperkt tot org_id = tenant.
 */
import 'server-only';
import { and, desc, eq, getTableColumns, inArray, sql } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import type { PgTable } from 'drizzle-orm/pg-core';
import { removeFiles } from '@/lib/blob';
import { restrictWorkspace } from '@/app/app/lib/access';
import { db, activity, agreements, postItems, quotes, timeEntries, customers, documents, letters, members, projects, spaceMembers, spaces, tasks, templates, tickets, workspaces } from './index';
import type { Changes } from './changes';
import { PLANS, TRIAL_DAYS } from '../plans';
import { DEFAULT_CONTRACTS, DEFAULT_MESSAGES, DEFAULT_SJABLONEN, createWorkspace, newSpace, uid } from '@/app/app/lib/seed';
import type { Assessment, Attachment, ContractType, CustomerLang, FieldDef, FieldFind, Quote, Ticket, ReminderSettings, ScheduleException, WeekSchedule, Letter, TemplateKind, Workspace } from '@/app/app/lib/types';

type Stmt = BatchItem<'pg'>;

/** "set" voor een upsert: neem alle kolommen behalve de sleutel over uit de nieuwe rij. */
function excludedSet(table: PgTable, skip: string[]) {
  const cols = getTableColumns(table);
  return Object.fromEntries(
    Object.entries(cols)
      .filter(([k]) => !skip.includes(k))
      .map(([k, c]) => [k, sql.raw(`excluded."${c.name}"`)]),
  );
}

function upsert(table: PgTable & { orgId: unknown; id: unknown }, rows: Record<string, unknown>[], skip: string[] = []): Stmt {
  const t = table as never as typeof members;
  return db
    .insert(t)
    .values(rows as never)
    .onConflictDoUpdate({ target: [t.orgId, t.id], set: excludedSet(table, ['orgId', 'id', ...skip]) as never });
}

export async function loadWorkspace(tenant: string, clerkUserId: string, email: string): Promise<Workspace | null> {
  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, tenant));
  if (!ws) return null;

  const [m, s, sm, p, tk, tc, l, tp, a, dc, cu, ag, te, qu, po] = await Promise.all([
    db.select().from(members).where(eq(members.orgId, tenant)),
    db.select().from(spaces).where(eq(spaces.orgId, tenant)).orderBy(spaces.createdAt),
    db.select().from(spaceMembers).where(eq(spaceMembers.orgId, tenant)),
    db.select().from(projects).where(eq(projects.orgId, tenant)),
    db.select().from(tasks).where(eq(tasks.orgId, tenant)),
    db.select().from(tickets).where(eq(tickets.orgId, tenant)).orderBy(desc(tickets.createdAt)),
    db.select().from(letters).where(eq(letters.orgId, tenant)).orderBy(desc(letters.createdAt)),
    db.select().from(templates).where(eq(templates.orgId, tenant)),
    db.select().from(activity).where(eq(activity.orgId, tenant)).orderBy(desc(activity.at)).limit(200),
    db.select().from(documents).where(eq(documents.orgId, tenant)).orderBy(desc(documents.createdAt)),
    db.select().from(customers).where(eq(customers.orgId, tenant)).orderBy(customers.name),
    db.select().from(agreements).where(eq(agreements.orgId, tenant)),
    db.select().from(timeEntries).where(eq(timeEntries.orgId, tenant)),
    db.select().from(quotes).where(eq(quotes.orgId, tenant)).orderBy(desc(quotes.createdAt)),
    db.select().from(postItems).where(eq(postItems.orgId, tenant)).orderBy(desc(postItems.createdAt)),
  ]);

  // bestaande kantoren krijgen één keer de standaardcontracten en -berichten erbij
  for (const [kind, defaults] of [['contract', DEFAULT_CONTRACTS], ['bericht', DEFAULT_MESSAGES], ['sjabloon', DEFAULT_SJABLONEN]] as const) {
    if (tp.some((x) => x.kind === kind)) continue;
    const rows = defaults.map((x) => ({ orgId: tenant, id: x.id, name: x.name, instructions: x.instructions, kind, contractType: x.contractType ?? null, texts: x.texts ?? null, ticketType: x.ticketType ?? null, body: x.body ?? null, fields: x.fields ?? null, version: x.version ?? null }));
    await db.insert(templates).values(rows).onConflictDoNothing();
    tp.push(...rows);
  }

  // ingelogde gebruiker: op Clerk-id, anders op e-mail (bijv. een uitgenodigde medewerker)
  let me = m.find((x) => x.clerkUserId === clerkUserId);
  if (!me && email) {
    me = m.find((x) => x.email.toLowerCase() === email.toLowerCase());
    if (me) {
      await db
        .update(members)
        .set({ clerkUserId, status: 'actief' })
        .where(and(eq(members.orgId, tenant), eq(members.id, me.id)));
      me = { ...me, clerkUserId, status: 'actief' };
    }
  }
  if (!me) return null;
  // BSN en omzetbelastingnummer gaan alleen naar wie ze mag zien: de rest krijgt ze niet eens in de browser
  const taxIdsVisible = me.role === 'eigenaar' || ws.staffSeesTaxIds;

  const lettersByTicket = new Map<string, Letter[]>();
  for (const x of l) {
    const list = lettersByTicket.get(x.ticketId) ?? [];
    list.push({
      id: x.id,
      templateId: x.templateId,
      content: x.content,
      status: x.status as Letter['status'],
      createdAt: x.createdAt.toISOString(),
      createdBy: x.createdBy,
      approvedBy: x.approvedBy ?? undefined,
      warnings: (x.warnings as string[] | null) ?? undefined,
    });
    lettersByTicket.set(x.ticketId, list);
  }

  const result: Workspace = {
    orgName: ws.name,
    taxIdsVisible,
    staffSeesTaxIds: ws.staffSeesTaxIds,
    currentUserId: me.id,
    currentSpaceId: s[0]?.id ?? '',
    members: m.map((x) => ({
      id: x.id,
      name: x.name,
      email: x.email,
      role: x.role as 'eigenaar' | 'medewerker',
      status: x.status as 'actief' | 'uitgenodigd',
      schedule: (x.schedule as WeekSchedule | null) ?? undefined,
      exceptions: (x.exceptions as ScheduleException[] | null) ?? undefined,
      reminder: (x.reminder as ReminderSettings | null) ?? undefined,
      limits: (x.limits as Record<string, string[]> | null) ?? undefined,
    })),
    timeEntries: te.map((x) => ({
      id: x.id,
      memberId: x.memberId,
      ticketId: x.ticketId ?? undefined,
      taskId: x.taskId ?? undefined,
      date: x.date,
      minutes: x.minutes,
      note: x.note,
      running: x.running || undefined,
      startedAt: x.startedAt?.toISOString(),
    })),
    spaces: s.map((x) => ({
      id: x.id,
      name: x.name,
      kind: x.kind as 'bedrijf' | 'particulier',
      contact: x.contact,
      email: x.email,
      phone: x.phone,
      address: x.address,
      postcode: x.postcode,
      city: x.city,
      bsn: x.bsn,
      kvk: x.kvk,
      btw: x.btw,
      memberIds: sm.filter((r) => r.spaceId === x.id).map((r) => r.memberId),
      ...((x.extra as { logo?: Attachment; terms?: Attachment; inactive?: boolean } | null) ?? {}),
    })),
    clients: p.map((x) => ({ id: x.id, spaceId: x.spaceId, name: x.name, customerId: x.customerId ?? undefined })),
    customers: cu.map(({ orgId: _o, createdAt: _c, btw: _b, ...x }) => ({ ...x, bsn: taxIdsVisible ? x.bsn : '', vatTaxNumber: taxIdsVisible ? x.vatTaxNumber : '', country: x.country === 'PL' ? ('PL' as const) : ('NL' as const), kind: x.kind as 'bedrijf' | 'particulier', language: x.language as CustomerLang, portalToken: x.portalToken ?? undefined })),
    quotes: qu.map((x) => ({ ...(x.data as Quote), id: x.id, spaceId: x.spaceId, customerId: x.customerId, status: x.status as Quote['status'], token: x.token ?? undefined })),
    post: po.map((x) => ({
      id: x.id,
      spaceId: x.spaceId,
      status: x.status as 'nieuw' | 'gearchiveerd' | 'ticket',
      file: { name: x.fileName ?? '', mediaType: x.fileType ?? '', data: x.fileData ?? '' },
      blobPath: x.blobPath ?? undefined,
      sender: x.sender,
      letterDate: x.letterDate,
      reference: x.reference,
      subject: x.subject,
      deadline: x.deadline,
      text: x.text,
      customerId: x.customerId ?? undefined,
      note: x.note,
      ticketId: x.ticketId ?? undefined,
      createdAt: x.createdAt,
      createdBy: x.createdBy,
    })),
    agreements: ag.map((x) => ({
      id: x.id,
      customerId: x.customerId,
      group: x.group as 'kantoor' | 'overig',
      type: x.type,
      title: x.title,
      subject: x.subject,
      signedAt: x.signedAt,
      employee: x.employee ?? undefined,
      quoteId: x.quoteId ?? undefined,
      file: x.fileData ? { name: x.fileName ?? '', mediaType: x.fileType ?? '', data: x.fileData } : undefined,
    })),
    tasks: tk.map((x) => ({ id: x.id, clientId: x.projectId, title: x.title, status: x.status as 'todo' | 'bezig' | 'klaar', assigneeId: x.assigneeId, deadline: x.deadline, ticketId: x.ticketId ?? undefined, note: x.note ?? undefined, customerId: x.customerId ?? undefined })),
    tickets: tc.map((x) => ({
      id: x.id,
      clientId: x.projectId,
      subject: x.subject,
      message: x.message,
      status: x.status as 'open' | 'bezig' | 'afgehandeld',
      createdAt: x.createdAt.toISOString(),
      attachment: x.attachmentData ? { name: x.attachmentName ?? '', mediaType: x.attachmentType ?? '', data: x.attachmentData } : undefined,
      assessment: (x.assessment as Assessment | null) ?? undefined,
      letters: lettersByTicket.get(x.id) ?? [],
      ...((x.extra as Partial<Ticket> | null) ?? {}),
      source: x.source,
      fromEmail: x.fromEmail ?? undefined,
      requestToken: x.requestToken ?? undefined,
      ratingToken: x.ratingToken ?? undefined,
    })),
    templates: tp.map((x) => ({
      id: x.id,
      name: x.name,
      instructions: x.instructions,
      kind: x.kind as TemplateKind,
      contractType: (x.contractType ?? undefined) as ContractType | undefined,
      texts: (x.texts as Partial<Record<CustomerLang, string>> | null) ?? undefined,
      ticketType: x.ticketType ?? undefined,
      body: x.body ?? undefined,
      fields: (x.fields as FieldDef[] | null) ?? undefined,
      version: x.version ?? undefined,
    })),
    docs: dc.map((x) => ({
      id: x.id,
      // oude contracten hebben geen space: die volgt uit het project
      spaceId: x.spaceId ?? p.find((pr) => pr.id === x.projectId)?.spaceId ?? s[0]?.id ?? '',
      clientId: x.projectId ?? undefined,
      customerId: x.customerId ?? undefined,
      ticketId: x.ticketId ?? undefined,
      kind: x.kind as TemplateKind,
      templateId: x.templateId,
      assessment: (x.assessment as Assessment | null) ?? undefined,
      extra: x.extra ?? undefined,
      templateVersion: x.templateVersion ?? undefined,
      finds: (x.finds as Record<string, FieldFind> | null) ?? undefined,
      attachment: x.attachmentData ? { name: x.attachmentName ?? '', mediaType: x.attachmentType ?? '', data: x.attachmentData } : undefined,
      fields: (x.fields as Record<string, string>) ?? {},
      content: x.content,
      status: x.status as 'concept' | 'goedgekeurd',
      createdAt: x.createdAt.toISOString(),
      createdBy: x.createdBy,
      approvedBy: x.approvedBy ?? undefined,
      warnings: (x.warnings as string[] | null) ?? undefined,
    })),
    log: a.map((x) => ({ at: x.at.toISOString(), userId: x.userId, text: x.text })),
  };
  // wat een medewerker niet mag zien, gaat niet naar de browser
  return restrictWorkspace(result, result.members.find((x) => x.id === me.id));
}

/** Mag deze gebruiker het BSN en het omzetbelastingnummer van klanten zien en wijzigen? */
export async function canSeeTaxIds(tenant: string, clerkUserId: string) {
  const [w] = await db.select({ open: workspaces.staffSeesTaxIds }).from(workspaces).where(eq(workspaces.id, tenant));
  if (w?.open) return true;
  const [m] = await db.select({ role: members.role }).from(members).where(and(eq(members.orgId, tenant), eq(members.clerkUserId, clerkUserId)));
  return m?.role === 'eigenaar';
}

export async function applyChanges(tenant: string, c: Changes, canSeeTax = true) {
  const stmts: Stmt[] = [];
  const org = { orgId: tenant };

  if (c.orgName) stmts.push(db.update(workspaces).set({ name: c.orgName }).where(eq(workspaces.id, tenant)));

  if (c.members) {
    if (c.members.delete.length) {
      stmts.push(db.delete(members).where(and(eq(members.orgId, tenant), inArray(members.id, c.members.delete))));
      stmts.push(db.delete(spaceMembers).where(and(eq(spaceMembers.orgId, tenant), inArray(spaceMembers.memberId, c.members.delete))));
    }
    if (c.members.upsert.length)
      stmts.push(upsert(members, c.members.upsert.map((x) => ({ ...org, id: x.id, name: x.name, email: x.email, role: x.role, status: x.status, schedule: x.schedule ?? null, exceptions: x.exceptions ?? null, reminder: x.reminder ?? null, limits: x.limits ?? null })), ['clerkUserId']));
  }

  if (c.spaces) {
    const del = c.spaces.delete;
    if (del.length) {
      stmts.push(db.delete(spaces).where(and(eq(spaces.orgId, tenant), inArray(spaces.id, del))));
      stmts.push(db.delete(spaceMembers).where(and(eq(spaceMembers.orgId, tenant), inArray(spaceMembers.spaceId, del))));
    }
    const up = c.spaces.upsert;
    if (up.length) {
      stmts.push(
        upsert(
          spaces,
          // volgorde van de tabbladen = volgorde van aanmaken (bij bijwerken blijft created_at staan)
          up.map(({ memberIds: _m, logo, terms, inactive, ...x }, i) => ({ ...org, ...x, extra: { logo, terms, inactive }, createdAt: new Date(Date.now() + i) })),
          ['createdAt'],
        ),
      );
      stmts.push(db.delete(spaceMembers).where(and(eq(spaceMembers.orgId, tenant), inArray(spaceMembers.spaceId, up.map((x) => x.id)))));
      const links = up.flatMap((x) => x.memberIds.map((memberId) => ({ ...org, spaceId: x.id, memberId })));
      if (links.length) stmts.push(db.insert(spaceMembers).values(links).onConflictDoNothing());
    }
  }

  if (c.clients) {
    if (c.clients.delete.length) stmts.push(db.delete(projects).where(and(eq(projects.orgId, tenant), inArray(projects.id, c.clients.delete))));
    if (c.clients.upsert.length) stmts.push(upsert(projects, c.clients.upsert.map((x) => ({ ...org, id: x.id, spaceId: x.spaceId, name: x.name, customerId: x.customerId ?? null }))));
  }

  if (c.customers) {
    if (c.customers.delete.length) {
      stmts.push(db.delete(customers).where(and(eq(customers.orgId, tenant), inArray(customers.id, c.customers.delete))));
      stmts.push(db.delete(agreements).where(and(eq(agreements.orgId, tenant), inArray(agreements.customerId, c.customers.delete))));
      stmts.push(db.update(postItems).set({ customerId: null }).where(and(eq(postItems.orgId, tenant), inArray(postItems.customerId, c.customers.delete))));
    }
    if (c.customers.upsert.length) {
      // wie de nummers niet ziet, laat ze ongemoeid: ze zijn voor hem leeg en mogen niet worden overschreven
      stmts.push(
        upsert(
          customers,
          c.customers.upsert.map(({ bsn, vatTaxNumber, mailingOptOut: _o, ...x }) => ({ ...org, ...x, ...(canSeeTax ? { bsn, vatTaxNumber: vatTaxNumber ?? '' } : {}), country: x.country ?? 'NL', portalToken: x.portalToken ?? null })),
          canSeeTax ? ['createdAt', 'mailingOptOut'] : ['createdAt', 'mailingOptOut', 'bsn', 'vatTaxNumber'],
        ),
      );
    }
  }

  if (c.timeEntries) {
    if (c.timeEntries.delete.length) stmts.push(db.delete(timeEntries).where(and(eq(timeEntries.orgId, tenant), inArray(timeEntries.id, c.timeEntries.delete))));
    if (c.timeEntries.upsert.length)
      stmts.push(
        upsert(
          timeEntries,
          c.timeEntries.upsert.map((x) => ({
            ...org,
            id: x.id,
            memberId: x.memberId,
            ticketId: x.ticketId ?? null,
            taskId: x.taskId ?? null,
            date: x.date,
            minutes: Math.max(0, Math.round(x.minutes)),
            note: x.note,
            running: Boolean(x.running),
            startedAt: x.startedAt ? new Date(x.startedAt) : null,
          })),
        ),
      );
  }

  if (c.quotes) {
    if (c.quotes.delete.length) stmts.push(db.delete(quotes).where(and(eq(quotes.orgId, tenant), inArray(quotes.id, c.quotes.delete))));
    if (c.quotes.upsert.length)
      stmts.push(
        db
          .insert(quotes)
          .values(c.quotes.upsert.map((x) => ({ ...org, id: x.id, spaceId: x.spaceId, customerId: x.customerId, status: x.status, token: x.token ?? null, data: x, createdAt: new Date(x.createdAt) })))
          .onConflictDoUpdate({
            target: [quotes.orgId, quotes.id],
            set: excludedSet(quotes, ['orgId', 'id', 'createdAt']) as never,
            // een door de klant geaccepteerde offerte blijft zoals hij is getekend
            setWhere: sql`${quotes.status} <> 'geaccepteerd'`,
          }),
      );
  }

  if (c.agreements) {
    if (c.agreements.delete.length) stmts.push(db.delete(agreements).where(and(eq(agreements.orgId, tenant), inArray(agreements.id, c.agreements.delete))));
    if (c.agreements.upsert.length)
      stmts.push(
        upsert(
          agreements,
          c.agreements.upsert.map(({ file, ...x }) => ({
            ...org,
            ...x,
            employee: x.employee ?? null,
            quoteId: x.quoteId ?? null,
            fileName: file?.name ?? null,
            fileType: file?.mediaType ?? null,
            fileData: file?.data ?? null,
          })),
        ),
      );
  }

  if (c.post) {
    if (c.post.delete.length) {
      const gone = await db.select({ p: postItems.blobPath }).from(postItems).where(and(eq(postItems.orgId, tenant), inArray(postItems.id, c.post.delete)));
      await removeFiles(tenant, gone.map((x) => x.p).filter((p): p is string => Boolean(p)));
      stmts.push(db.delete(postItems).where(and(eq(postItems.orgId, tenant), inArray(postItems.id, c.post.delete))));
    }
    if (c.post.upsert.length)
      stmts.push(
        upsert(
          postItems,
          c.post.upsert.map(({ file, ...x }) => ({ ...org, ...x, customerId: x.customerId ?? null, ticketId: x.ticketId ?? null, blobPath: x.blobPath ?? null, fileName: file.name, fileType: file.mediaType, fileData: file.data || null })),
        ),
      );
  }

  if (c.tasks) {
    if (c.tasks.delete.length) stmts.push(db.delete(tasks).where(and(eq(tasks.orgId, tenant), inArray(tasks.id, c.tasks.delete))));
    if (c.tasks.upsert.length)
      stmts.push(
        upsert(
          tasks,
          c.tasks.upsert.map((x) => ({ ...org, id: x.id, projectId: x.clientId, title: x.title, status: x.status, assigneeId: x.assigneeId, deadline: x.deadline, ticketId: x.ticketId ?? null, note: x.note ?? null, customerId: x.customerId ?? null })),
        ),
      );
  }

  if (c.tickets) {
    const del = c.tickets.delete;
    if (del.length) {
      stmts.push(db.delete(tickets).where(and(eq(tickets.orgId, tenant), inArray(tickets.id, del))));
      stmts.push(db.delete(letters).where(and(eq(letters.orgId, tenant), inArray(letters.ticketId, del))));
    }
    const up = c.tickets.upsert;
    if (up.length) {
      stmts.push(
        upsert(
          tickets,
          up.map((x) => ({
            ...org,
            id: x.id,
            projectId: x.clientId,
            subject: x.subject,
            message: x.message,
            status: x.status,
            createdAt: new Date(x.createdAt),
            assessment: x.assessment ?? null,
            attachmentName: x.attachment?.name ?? null,
            attachmentType: x.attachment?.mediaType ?? null,
            attachmentData: x.attachment?.data ?? null,
            requestToken: x.requestToken ?? null,
            ratingToken: x.ratingToken ?? null,
            extra: {
              customerId: x.customerId,
              priority: x.priority,
              dueDate: x.dueDate,
              seenAt: x.seenAt,
              assigneeId: x.assigneeId,
              type: x.type,
              done: x.done,
              nextStep: x.nextStep,
              parentId: x.parentId,
              followUpDate: x.followUpDate,
              docId: x.docId,
              closedAt: x.closedAt,
              closingMessage: x.closingMessage,
              checklist: x.checklist,
              requestSentAt: x.requestSentAt,
              files: x.files,
              newCustomer: x.newCustomer,
              emailIds: x.emailIds,
              messageIds: x.messageIds,
              postIds: x.postIds,
              ratingRequested: x.ratingRequested,
              rating: x.rating,
              attention: x.attention,
            },
          })),
          ['source', 'fromEmail'],
        ),
      );
      // brieven van deze tickets vervangen door de actuele lijst
      stmts.push(db.delete(letters).where(and(eq(letters.orgId, tenant), inArray(letters.ticketId, up.map((x) => x.id)))));
      const ls = up.flatMap((x) =>
        x.letters.map((l) => ({
          ...org,
          id: l.id,
          ticketId: x.id,
          templateId: l.templateId,
          content: l.content,
          status: l.status,
          warnings: l.warnings ?? null,
          createdAt: new Date(l.createdAt),
          createdBy: l.createdBy,
          approvedBy: l.approvedBy ?? null,
        })),
      );
      if (ls.length) stmts.push(db.insert(letters).values(ls));
    }
  }

  if (c.templates) {
    if (c.templates.delete.length) stmts.push(db.delete(templates).where(and(eq(templates.orgId, tenant), inArray(templates.id, c.templates.delete))));
    if (c.templates.upsert.length)
      stmts.push(
        upsert(
          templates,
          c.templates.upsert.map((x) => ({ ...org, id: x.id, name: x.name, instructions: x.instructions, kind: x.kind ?? 'brief', contractType: x.contractType ?? null, texts: x.texts ?? null, ticketType: x.ticketType ?? null, body: x.body ?? null, fields: x.fields ?? null, version: x.version ?? null })),
        ),
      );
  }

  if (c.docs) {
    if (c.docs.delete.length) stmts.push(db.delete(documents).where(and(eq(documents.orgId, tenant), inArray(documents.id, c.docs.delete))));
    if (c.docs.upsert.length)
      stmts.push(
        upsert(
          documents,
          c.docs.upsert.map((x) => ({
            ...org,
            id: x.id,
            spaceId: x.spaceId,
            projectId: x.clientId ?? null,
            customerId: x.customerId ?? null,
            ticketId: x.ticketId ?? null,
            kind: x.kind,
            templateId: x.templateId,
            fields: x.fields,
            assessment: x.assessment ?? null,
            extra: x.extra ?? null,
            templateVersion: x.templateVersion ?? null,
            finds: x.finds ?? null,
            attachmentName: x.attachment?.name ?? null,
            attachmentType: x.attachment?.mediaType ?? null,
            attachmentData: x.attachment?.data ?? null,
            content: x.content,
            status: x.status,
            warnings: x.warnings ?? null,
            createdAt: new Date(x.createdAt),
            createdBy: x.createdBy,
            approvedBy: x.approvedBy ?? null,
          })),
        ),
      );
  }

  if (c.log?.length) stmts.push(db.insert(activity).values(c.log.map((x) => ({ ...org, id: uid(), at: new Date(x.at), userId: x.userId, text: x.text }))));

  if (!stmts.length) return;
  // alles of niets: één transactie
  await db.batch(stmts as [Stmt, ...Stmt[]]);
}

/** Eerste keer inloggen: leeg kantoor met de ingelogde gebruiker als eigenaar (voorbeelddata alleen op verzoek). */
export async function initWorkspace(tenant: string, clerkUserId: string, name: string, email: string, orgName: string, demo = false, choice: { plan?: string; interval?: string } = {}) {
  const [exists] = await db.select({ id: workspaces.id }).from(workspaces).where(eq(workspaces.id, tenant));
  if (exists) return;
  let seed = createWorkspace(name, email, orgName);
  if (!demo) {
    // leeg beginnen: alleen jij als eigenaar, één lege space en de standaardsjablonen
    seed = { ...seed, spaces: [newSpace(uid(), orgName, seed.currentUserId)], clients: [], tasks: [], tickets: [] };
  }
  // proefperiode met het pakket dat op de homepage is gekozen (standaard Pro, per maand)
  const plan = PLANS.some((p) => p.id === choice.plan) ? choice.plan! : 'pro';
  const interval = choice.interval === 'year' ? 'year' : 'month';
  await db.insert(workspaces).values({ id: tenant, name: orgName, plan, interval, status: 'trial', trialEndsAt: new Date(Date.now() + TRIAL_DAYS * 86400000) });
  const all = <T extends { id: string }>(upsert: T[]) => ({ upsert, delete: [] as string[] });
  await applyChanges(tenant, {
    members: all(seed.members),
    spaces: all(seed.spaces),
    clients: all(seed.clients),
    tasks: all(seed.tasks),
    tickets: all(seed.tickets),
    templates: all(seed.templates),
  });
  await db
    .update(members)
    .set({ clerkUserId })
    .where(and(eq(members.orgId, tenant), eq(members.id, seed.currentUserId)));
}

/** "Alles wissen": alle gegevens van dit kantoor verwijderen. */
export async function wipeWorkspace(tenant: string) {
  await db.batch([
    db.delete(activity).where(eq(activity.orgId, tenant)),
    db.delete(letters).where(eq(letters.orgId, tenant)),
    db.delete(tickets).where(eq(tickets.orgId, tenant)),
    db.delete(tasks).where(eq(tasks.orgId, tenant)),
    db.delete(projects).where(eq(projects.orgId, tenant)),
    db.delete(spaceMembers).where(eq(spaceMembers.orgId, tenant)),
    db.delete(spaces).where(eq(spaces.orgId, tenant)),
    db.delete(templates).where(eq(templates.orgId, tenant)),
    db.delete(documents).where(eq(documents.orgId, tenant)),
    db.delete(customers).where(eq(customers.orgId, tenant)),
    db.delete(agreements).where(eq(agreements.orgId, tenant)),
    db.delete(postItems).where(eq(postItems.orgId, tenant)),
    db.delete(timeEntries).where(eq(timeEntries.orgId, tenant)),
    db.delete(quotes).where(eq(quotes.orgId, tenant)),
    db.delete(members).where(eq(members.orgId, tenant)),
    db.delete(workspaces).where(eq(workspaces.id, tenant)),
  ]);
}
