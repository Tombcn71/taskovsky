/**
 * Database van taskovsky (Neon, via Drizzle).
 * Elke tabel heeft een org_id: het kantoor (Clerk-organisatie) waar de gegevens bij horen.
 * Elke query filtert op org_id, zodat kantoren elkaars gegevens nooit zien.
 * Ids zijn tekst (door de app gemaakt) en uniek per kantoor: de sleutel is (org_id, id).
 */
import { boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

const orgId = () => text('org_id').notNull();

/** Een kantoor (account); id = Clerk-organisatie. */
export const workspaces = pgTable('workspaces', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  // abonnement (Mollie)
  plan: text('plan').notNull().default('pro'), // basis | pro | kantoor
  interval: text('interval').notNull().default('month'), // month | year
  status: text('status').notNull().default('trial'), // trial | active | canceled | past_due
  trialEndsAt: timestamp('trial_ends_at', { withTimezone: true }),
  currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }),
  mollieCustomerId: text('mollie_customer_id'),
  mollieSubscriptionId: text('mollie_subscription_id'),
  // mogen medewerkers het BSN en het omzetbelastingnummer van klanten zien? De eigenaar altijd.
  staffSeesTaxIds: boolean('staff_sees_tax_ids').notNull().default(false),
  pendingPaymentId: text('pending_payment_id'),
});

export const members = pgTable(
  'members',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    clerkUserId: text('clerk_user_id'),
    name: text('name').notNull(),
    email: text('email').notNull(),
    role: text('role').notNull().default('medewerker'), // eigenaar | medewerker
    status: text('status').notNull().default('actief'), // actief | uitgenodigd
    schedule: jsonb('schedule'),
    exceptions: jsonb('exceptions'),
    reminder: jsonb('reminder'),
    // per space de klanten die deze medewerker mag zien (leeg = alle)
    limits: jsonb('limits'),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('members_org_idx').on(t.orgId)],
);

/** Space = bedrijf met bedrijfsgegevens die op de brieven komen. */
export const spaces = pgTable(
  'spaces',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    name: text('name').notNull(),
    kind: text('kind').notNull().default('bedrijf'),
    contact: text('contact').notNull().default(''),
    email: text('email').notNull().default(''),
    phone: text('phone').notNull().default(''),
    address: text('address').notNull().default(''),
    postcode: text('postcode').notNull().default(''),
    city: text('city').notNull().default(''),
    bsn: text('bsn').notNull().default(''),
    kvk: text('kvk').notNull().default(''),
    btw: text('btw').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    extra: jsonb('extra'), // logo, algemene voorwaarden
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('spaces_org_idx').on(t.orgId)],
);

/** Welke medewerkers een space mogen zien. */
export const spaceMembers = pgTable(
  'space_members',
  {
    spaceId: text('space_id').notNull(),
    memberId: text('member_id').notNull(),
    orgId: orgId(),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.spaceId, t.memberId] }), index('space_members_org_idx').on(t.orgId)],
);

export const projects = pgTable(
  'projects',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    spaceId: text('space_id').notNull(),
    name: text('name').notNull(),
    customerId: text('customer_id'),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('projects_org_idx').on(t.orgId), index('projects_space_idx').on(t.spaceId)],
);

/** Klantkaart: klanten van het kantoor. */
export const customers = pgTable(
  'customers',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    spaceId: text('space_id').notNull(),
    name: text('name').notNull(),
    kind: text('kind').notNull().default('bedrijf'),
    contact: text('contact').notNull().default(''),
    email: text('email').notNull().default(''),
    phone: text('phone').notNull().default(''),
    address: text('address').notNull().default(''),
    postcode: text('postcode').notNull().default(''),
    city: text('city').notNull().default(''),
    kvk: text('kvk').notNull().default(''),
    bsn: text('bsn').notNull().default(''),
    btw: text('btw').notNull().default(''), // oud: vervangen door vatIdentificationNumber, wordt niet meer gebruikt
    // btw-identificatienummer (facturen en klanten/leveranciers)
    vatIdentificationNumber: text('vat_identification_number').notNull().default(''),
    // omzetbelastingnummer (bij een eenmanszaak staat daar het BSN in) en land voor de controle van de nummers
    vatTaxNumber: text('vat_tax_number').notNull().default(''),
    iban: text('iban').notNull().default(''),
    // afgemeld voor mailings: wordt alleen op de server gezet (via de afmeldlink)
    mailingOptOut: boolean('mailing_opt_out').notNull().default(false),
    country: text('country').notNull().default('NL'),
    language: text('language').notNull().default('pl'),
    notes: text('notes').notNull().default(''),
    portalToken: text('portal_token'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('customers_org_idx').on(t.orgId)],
);

/** Offertes (punt 7 en 8). */
export const quotes = pgTable(
  'quotes',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    spaceId: text('space_id').notNull(),
    customerId: text('customer_id').notNull(),
    status: text('status').notNull().default('concept'),
    token: text('token'),
    data: jsonb('data').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('quotes_org_idx').on(t.orgId), index('quotes_token_idx').on(t.token)],
);

/** Overeenkomsten op de klantkaart. */
export const agreements = pgTable(
  'agreements',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    customerId: text('customer_id').notNull(),
    group: text('group').notNull().default('kantoor'), // kantoor | overig
    type: text('type').notNull().default('overig'),
    title: text('title').notNull().default(''),
    subject: text('subject').notNull().default(''),
    signedAt: text('signed_at').notNull().default(''),
    employee: text('employee'),
    quoteId: text('quote_id'),
    fileName: text('file_name'),
    fileType: text('file_type'),
    fileData: text('file_data'),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('agreements_org_idx').on(t.orgId), index('agreements_customer_idx').on(t.customerId)],
);

/** Elke AI-aanroep, zodat de eigenaar ziet wat er wordt gebruikt. We meten, we begrenzen niet. */
export const aiUsage = pgTable(
  'ai_usage',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    memberId: text('member_id'),
    kind: text('kind').notNull(), // aanslag | brief | contract | velden | antwoord | ticket | post
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('ai_usage_org_at_idx').on(t.orgId, t.at)],
);

/** Post van het Secretariaat: binnengekomen brieven met uitgelezen gegevens en tekst. */
export const postItems = pgTable(
  'post_items',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    spaceId: text('space_id').notNull(),
    status: text('status').notNull().default('nieuw'), // nieuw | gearchiveerd | ticket
    fileName: text('file_name'),
    fileType: text('file_type'),
    fileData: text('file_data'),
    // pad in Vercel Blob (leeg = het bestand staat nog in fileData)
    blobPath: text('blob_path'),
    sender: text('sender').notNull().default(''),
    letterDate: text('letter_date').notNull().default(''),
    reference: text('reference').notNull().default(''),
    subject: text('subject').notNull().default(''),
    deadline: text('deadline').notNull().default(''),
    text: text('text').notNull().default(''),
    customerId: text('customer_id'),
    note: text('note').notNull().default(''),
    ticketId: text('ticket_id'),
    createdAt: text('created_at').notNull(),
    createdBy: text('created_by').notNull().default(''),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('post_org_idx').on(t.orgId), index('post_customer_idx').on(t.customerId)],
);

export const tasks = pgTable(
  'tasks',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    projectId: text('project_id').notNull(),
    title: text('title').notNull(),
    status: text('status').notNull().default('todo'), // todo | bezig | klaar
    assigneeId: text('assignee_id').notNull().default(''),
    deadline: text('deadline').notNull().default(''),
    ticketId: text('ticket_id'),
    note: text('note'),
    customerId: text('customer_id'),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('tasks_org_idx').on(t.orgId), index('tasks_project_idx').on(t.projectId)],
);

export const tickets = pgTable(
  'tickets',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    projectId: text('project_id').notNull(),
    subject: text('subject').notNull(),
    message: text('message').notNull().default(''),
    status: text('status').notNull().default('open'), // open | bezig | afgehandeld
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    source: text('source').notNull().default('app'), // app | email
    fromEmail: text('from_email'),
    assessment: jsonb('assessment'),
    // bijlage: voorlopig als tekst (base64); later naar bestandsopslag
    attachmentName: text('attachment_name'),
    attachmentType: text('attachment_type'),
    attachmentData: text('attachment_data'),
    extra: jsonb('extra'), // verantwoordelijke, soort, afgerond, volgende stap, vervolg, checklist, beoordeling
    requestToken: text('request_token'),
    ratingToken: text('rating_token'),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('tickets_org_idx').on(t.orgId), index('tickets_project_idx').on(t.projectId)],
);

export const letters = pgTable(
  'letters',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    ticketId: text('ticket_id').notNull(),
    templateId: text('template_id').notNull(),
    content: text('content').notNull().default(''),
    status: text('status').notNull().default('concept'), // concept | goedgekeurd
    warnings: jsonb('warnings'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    createdBy: text('created_by').notNull().default(''),
    approvedBy: text('approved_by'),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('letters_org_idx').on(t.orgId), index('letters_ticket_idx').on(t.ticketId)],
);

export const templates = pgTable(
  'templates',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    name: text('name').notNull(),
    instructions: text('instructions').notNull().default(''),
    kind: text('kind').notNull().default('brief'), // brief | contract | bericht
    contractType: text('contract_type'), // partner | rc | lening
    texts: jsonb('texts'),
    ticketType: text('ticket_type'),
    body: text('body'),
    fields: jsonb('fields'),
    version: integer('version'),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('templates_org_idx').on(t.orgId)],
);

/** Contracten die binnen een project zijn opgesteld. */
export const documents = pgTable(
  'documents',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    spaceId: text('space_id'),
    projectId: text('project_id'),
    customerId: text('customer_id'),
    ticketId: text('ticket_id'),
    kind: text('kind').notNull().default('contract'), // brief | contract
    templateId: text('template_id').notNull(),
    fields: jsonb('fields').notNull().default({}),
    assessment: jsonb('assessment'),
    extra: text('extra'),
    templateVersion: integer('template_version'),
    finds: jsonb('finds'),
    attachmentName: text('attachment_name'),
    attachmentType: text('attachment_type'),
    attachmentData: text('attachment_data'),
    content: text('content').notNull().default(''),
    status: text('status').notNull().default('concept'), // concept | goedgekeurd
    warnings: jsonb('warnings'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    createdBy: text('created_by').notNull().default(''),
    approvedBy: text('approved_by'),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('documents_org_idx').on(t.orgId), index('documents_project_idx').on(t.projectId)],
);

/** Tijdboekingen (punt 3). */
export const timeEntries = pgTable(
  'time_entries',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    memberId: text('member_id').notNull(),
    ticketId: text('ticket_id'),
    taskId: text('task_id'),
    date: text('date').notNull(),
    minutes: integer('minutes').notNull().default(0),
    note: text('note').notNull().default(''),
    running: boolean('running').notNull().default(false),
    startedAt: timestamp('started_at', { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('time_entries_org_idx').on(t.orgId), index('time_entries_member_idx').on(t.memberId)],
);

export const activity = pgTable(
  'activity',
  {
    id: text('id').notNull(),
    orgId: orgId(),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
    userId: text('user_id').notNull().default(''),
    text: text('text').notNull(),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.id] }), index('activity_org_idx').on(t.orgId)],
);
