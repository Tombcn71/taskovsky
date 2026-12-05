import type { Client, Space, Task, Template, Ticket, Workspace } from './types';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

import { EXAMPLE_BODY, EXAMPLE_FIELDS } from './fields';

/** Voorbeeld van een sjabloon met velden (punt 10). */
export const DEFAULT_SJABLONEN: Template[] = [
  { id: 'tpl-veld-reactie', kind: 'sjabloon', name: 'Reactie op brief Belastingdienst', instructions: '', body: EXAMPLE_BODY, fields: EXAMPLE_FIELDS, version: 1 },
];

/** Standaard afsluitberichten aan de klant, per taal (punt 4 en 5). Velden: [klantnaam], [verzenddatum], [controledatum]. */
export const DEFAULT_MESSAGES: Template[] = [
  {
    id: 'tpl-msg-regeling',
    kind: 'bericht',
    ticketType: 'betalingsregeling',
    name: 'Betalingsregeling aangevraagd',
    instructions: '',
    texts: {
      nl: 'Beste [klantnaam],\n\nOp [verzenddatum] hebben wij namens jou een betalingsregeling aangevraagd bij de Belastingdienst. We houden de voortgang in de gaten en controleren de status opnieuw op [controledatum]. Zodra wij een reactie ontvangen, laten we weten wat de volgende stap is.\n\nMet vriendelijke groet,',
      pl: 'Dzień dobry [klantnaam],\n\n[verzenddatum] złożyliśmy w Twoim imieniu wniosek o rozłożenie płatności na raty w Belastingdienst. Śledzimy postęp i ponownie sprawdzimy status [controledatum]. Gdy tylko otrzymamy odpowiedź, poinformujemy Cię o kolejnym kroku.\n\nZ poważaniem,',
      en: 'Dear [klantnaam],\n\nOn [verzenddatum] we applied for a payment arrangement with the Dutch Tax Administration on your behalf. We are following up and will check the status again on [controledatum]. As soon as we receive a reply, we will let you know the next step.\n\nKind regards,',
    },
  },
  {
    id: 'tpl-msg-algemeen',
    kind: 'bericht',
    name: 'Afgerond',
    instructions: '',
    texts: {
      nl: 'Beste [klantnaam],\n\nWe hebben je vraag afgerond. Heb je nog vragen, laat het ons gerust weten.\n\nMet vriendelijke groet,',
      pl: 'Dzień dobry [klantnaam],\n\nZakończyliśmy obsługę Twojej sprawy. Jeśli masz pytania, daj nam znać.\n\nZ poważaniem,',
      en: 'Dear [klantnaam],\n\nWe have completed your request. If you have any questions, just let us know.\n\nKind regards,',
    },
  },
];

/** Standaard contractsjablonen (naast de brieven). */
export const DEFAULT_CONTRACTS: Template[] = [
  {
    id: 'tpl-partner',
    kind: 'contract',
    contractType: 'partner',
    name: 'Meewerkende-partnerovereenkomst',
    instructions:
      'Overeenkomst tussen de ondernemer en de meewerkende partner. Leg vast: de werkzaamheden, het aantal uren per week, de ingangsdatum, de vergoeding (arbeidsbeloning) per jaar en per maand en de wijze van betaling. Neem op dat de vergoeding zakelijk is en daadwerkelijk wordt betaald, en een bepaling over wijziging en beëindiging. Sluit af met plaats, datum en handtekeningen van beide partijen.',
  },
  {
    id: 'tpl-rc',
    kind: 'contract',
    contractType: 'rc',
    name: 'Rekening-courantovereenkomst',
    instructions:
      'Rekening-courantovereenkomst tussen de vennootschap en de andere partij (bijv. de directeur-grootaandeelhouder). Leg vast: het doel, het maximale saldo, de rente per jaar en de wijze van berekening en bijschrijving, de ingangsdatum, de opzegging en de afwikkeling van het saldo bij beëindiging, en eventuele zekerheden. Neem op dat partijen periodiek een overzicht van het saldo opstellen. Sluit af met plaats, datum en handtekeningen.',
  },
  {
    id: 'tpl-lening',
    kind: 'contract',
    contractType: 'lening',
    name: 'Leningovereenkomst',
    instructions:
      'Leningovereenkomst tussen geldgever en geldnemer. Leg vast: de hoofdsom, de ingangsdatum, de looptijd, de rente per jaar, de aflossingsvorm en het (berekende) maandbedrag, vervroegde aflossing, verzuim en opeisbaarheid, en eventuele zekerheden. Neem de berekende bedragen letterlijk over. Sluit af met plaats, datum en handtekeningen.',
  },
];

export const DEFAULT_TEMPLATES: Template[] = [
  {
    id: 'tpl-regeling',
    name: 'Verzoek betalingsregeling',
    instructions:
      'Verzoek aan de Belastingdienst om de aanslag in maandelijkse termijnen te mogen betalen. Noem het aanslagnummer, het bedrag en de uiterste betaaldatum. Stel het gevraagde aantal maandelijkse termijnen voor met het bedrag per termijn en de datum van de eerste en de laatste termijn; neem de berekende bedragen en datums letterlijk over. Geef een korte, zakelijke toelichting op de reden (liquiditeit). Verzoek om schriftelijke bevestiging.',
  },
  {
    id: 'tpl-uitstel',
    name: 'Verzoek uitstel van betaling',
    instructions:
      'Verzoek aan de Belastingdienst om uitstel van betaling van de aanslag. Noem het aanslagnummer, het bedrag en de uiterste betaaldatum. Geef de reden voor het uitstel en de gewenste nieuwe betaaldatum. Vermeld dat de aanvrager bereid is aanvullende informatie te verstrekken.',
  },
  {
    id: 'tpl-bezwaar',
    name: 'Bezwaarschrift',
    instructions:
      'Bezwaarschrift tegen de aanslag. Noem het aanslagnummer, belastingsoort, belastingjaar en dagtekening. Vermeld duidelijk "Bezwaarschrift" en dat bezwaar wordt gemaakt binnen de termijn van zes weken. Neem de opgegeven gronden op; ontbreken die, verzoek dan om een pro-forma bezwaar met aanvulling van de gronden binnen een redelijke termijn. Verzoek tevens om uitstel van betaling zolang het bezwaar loopt.',
  },
];

const ADDRESS = { address: 'Bruijnings Ingenhoeslaan 154', postcode: '2273 KV', city: 'Voorburg' };

export const ticketAddress = (name: string) => `${name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '')}@tickets.taskovsky.com`;

/** Nieuwe, lege space; de maker krijgt toegang. */
export const newSpace = (id: string, name: string, memberId: string): Space => ({
  id,
  name,
  kind: 'bedrijf',
  contact: '',
  email: '',
  phone: '',
  address: '',
  postcode: '',
  city: '',
  bsn: '',
  kvk: '',
  btw: '',
  memberIds: [memberId],
});

export function createWorkspace(name: string, email: string, orgName: string): Workspace {
  const me = uid();
  const now = new Date().toISOString();
  const S = { kurek: uid(), podatnik: uid(), kropka: uid() };

  const space = (id: string, sname: string, kvk: string, btw: string): Space => ({
    id,
    name: sname,
    kind: 'bedrijf',
    contact: 'Medewerker',
    email: `info@${sname.toLowerCase()}.nl`,
    phone: '',
    ...ADDRESS,
    bsn: '',
    kvk,
    btw,
    memberIds: [me],
  });
  const clients: Client[] = [];
  const project = (space: keyof typeof S, pname: string) => {
    const id = uid();
    clients.push({ id, spaceId: S[space], name: pname });
    return id;
  };
  const task = (clientId: string, title: string, status: Task['status'], days: number): Task => ({
    id: uid(),
    clientId,
    title,
    status,
    assigneeId: me,
    deadline: inDays(days),
  });
  const ticket = (clientId: string, subject: string, message: string, status: Ticket['status'] = 'open'): Ticket => ({
    id: uid(),
    clientId,
    subject,
    message,
    status,
    createdAt: now,
    letters: [],
  });

  // Kurek – boekhoudbedrijf
  const kBoek = project('kurek', 'Boekhouding');
  const kLoon = project('kurek', 'Loonadministratie');
  const kJaar = project('kurek', 'Jaarafsluiting 2026');
  // Podatnik – belastingaangifte particulieren
  const pAang = project('podatnik', 'Aangiftes 2025');
  const pToes = project('podatnik', 'Toeslagen en voorlopige aanslagen');
  // Kropka – community website Poolse gemeenschap
  const cWeb = project('kropka', 'Website');
  const cEvt = project('kropka', 'Evenementen');
  const cFin = project('kropka', 'Financiën');

  return {
    orgName,
    currentUserId: me,
    spaces: [
      space(S.kurek, 'Kurek', '81234567', 'NL862345678B01'),
      space(S.podatnik, 'Podatnik', '82345678', 'NL863456789B01'),
      space(S.kropka, 'Kropka', '83456789', 'NL864567890B01'),
    ],
    currentSpaceId: S.kurek,
    members: [{ id: me, name, email, role: 'eigenaar', status: 'actief' }],
    clients,
    tasks: [
      task(kBoek, 'Btw-aangifte Q4 klanten indienen', 'todo', 21),
      task(kBoek, 'Bankmutaties november verwerken', 'bezig', 5),
      task(kBoek, 'Facturen oktober inboeken', 'klaar', -4),
      task(kLoon, 'Loonstroken december controleren', 'todo', 12),
      task(kJaar, 'Jaarafsluiting 2026 voorbereiden', 'todo', 45),
      task(pAang, 'Aangiftes inkomstenbelasting 2025 nalopen', 'bezig', 10),
      task(pAang, 'Machtigingen Belastingdienst vernieuwen', 'klaar', -2),
      task(pToes, 'Toeslagen 2027 aanvragen voor nieuwe klanten', 'todo', 30),
      task(pToes, 'Voorlopige aanslagen 2027 controleren', 'todo', 40),
      task(cEvt, 'Agenda Mikołajki-evenement online zetten', 'bezig', 4),
      task(cWeb, 'Nieuwsbrief december versturen', 'todo', 9),
      task(cWeb, 'Hostingcontract verlengen', 'todo', 25),
      task(cFin, 'Advertentiefacturen Q4 opstellen', 'todo', 14),
      task(cFin, 'Vrijwilligersvergoedingen uitbetalen', 'klaar', -6),
    ],
    tickets: [
      ticket(
        pAang,
        'Aanslag ontvangen – kan ik in termijnen betalen?',
        'Klant van Podatnik heeft een aanslag inkomstenbelasting ontvangen van € 4.850 en kan dit niet in één keer betalen. Graag een betalingsregeling aanvragen.',
      ),
      ticket(
        pToes,
        'Uitstel van betaling voor voorlopige aanslag',
        'Een klant is net zelfstandig begonnen en vraagt uitstel voor de voorlopige aanslag tot de eerste opdrachten betaald zijn.',
      ),
      ticket(
        kBoek,
        'Naheffing btw ontvangen – bezwaar maken?',
        'Er is een naheffingsaanslag btw binnengekomen voor Q2. Volgens ons is de btw wel op tijd betaald. Kunnen jullie bezwaar maken?',
        'bezig',
      ),
      ticket(
        cFin,
        'Vraag: btw over advertentie-inkomsten?',
        'We krijgen steeds meer advertenties van Poolse winkels op de website. Moeten we daar btw over rekenen en moeten we ons dan aanmelden?',
      ),
    ],
    templates: [...DEFAULT_TEMPLATES, ...DEFAULT_CONTRACTS, ...DEFAULT_MESSAGES, ...DEFAULT_SJABLONEN],
    docs: [],
    customers: [],
    agreements: [],
    timeEntries: [],
    quotes: [],
    post: [],
    log: [],
  };
}
