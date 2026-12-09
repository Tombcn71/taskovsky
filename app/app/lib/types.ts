export type Role = 'eigenaar' | 'medewerker';

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: 'actief' | 'uitgenodigd';
  /** Per space: alleen deze klanten (geen sleutel voor een space = alle klanten daarin). */
  limits?: Record<string, string[]>;
  /** Weekrooster: per weekdag (0 = zondag … 6 = zaterdag) van/tot en pauze in minuten. */
  schedule?: WeekSchedule;
  /** Afwijkingen op datum (vrije dag of andere tijden). */
  exceptions?: ScheduleException[];
  reminder?: ReminderSettings;
}

export interface DaySchedule {
  from: string;
  to: string;
  pause: number;
}
export type WeekSchedule = Partial<Record<string, DaySchedule>>;
export interface ScheduleException {
  date: string;
  off?: boolean;
  from?: string;
  to?: string;
  pause?: number;
}
export interface ReminderSettings {
  enabled: boolean;
  /** Minuten vóór het einde van de werkdag. */
  minutesBefore: number;
  humor: boolean;
}

/** Tijdboeking op één ticket of één taak (punt 3). */
export interface TimeEntry {
  id: string;
  memberId: string;
  ticketId?: string;
  taskId?: string;
  date: string;
  minutes: number;
  note: string;
  /** Loopt de timer nog? Dan telt startedAt. */
  running?: boolean;
  startedAt?: string;
}

/** Gegevens van de aanvrager zoals ze op een brief komen. */
export interface Applicant {
  name: string;
  kind: 'bedrijf' | 'particulier';
  contact: string;
  email: string;
  phone: string;
  address: string;
  postcode: string;
  city: string;
  bsn: string;
  kvk: string;
}

/** Space = bedrijf (tabblad), met bedrijfsgegevens voor de brieven. */
export interface Space extends Applicant {
  id: string;
  btw: string;
  /** Logo voor het voorblad van offertes en de algemene voorwaarden (pdf). */
  logo?: Attachment;
  terms?: Attachment;
  /** Medewerkers met toegang; de eigenaar ziet altijd alles. */
  memberIds: string[];
  /** Inactief: niet meer zichtbaar in de tabbladen, maar bewaard en terug te zetten. */
  inactive?: boolean;
}

/** Project binnen een space: alleen een naam, met taken en tickets eronder. */
export interface Client {
  id: string;
  spaceId: string;
  name: string;
  /** Klant waarvoor dit project is (leeg = intern project). */
  customerId?: string;
}

/** Talen voor berichten aan klanten (punt 4 van het ontwerp). */
export type CustomerLang = 'pl' | 'en' | 'nl' | 'sk' | 'uk' | 'ro' | 'es' | 'ru';

/** Klantkaart: een klant van het kantoor. */
export interface Customer {
  id: string;
  spaceId: string;
  name: string;
  kind: 'bedrijf' | 'particulier';
  contact: string;
  email: string;
  phone: string;
  address: string;
  postcode: string;
  city: string;
  kvk: string;
  bsn: string;
  /** Btw-identificatienummer (facturen en klanten/leveranciers). */
  vatIdentificationNumber: string;
  /** Omzetbelastingnummer (btw-aangifte); bij een eenmanszaak staat daar het BSN in. */
  vatTaxNumber?: string;
  iban?: string;
  /** Afgemeld voor mailings (via de afmeldlink in de mail). */
  mailingOptOut?: boolean;
  /** Land voor de controle van de nummers (leeg = Nederland). */
  country?: 'NL' | 'PL';
  language: CustomerLang;
  notes: string;
  /** Vaste link naar het klantportaal. */
  portalToken?: string;
}

/** Offerte (punt 7 en 8). */
export interface QuoteRate {
  service: string;
  /** per eenheid | per uur | op aanvraag */
  unit: 'eenheid' | 'uur' | 'aanvraag';
  price: string;
  /** Bijv. "per begonnen groep van 10 extra boekingen" */
  unitLabel: string;
}

export interface QuoteSignature {
  name: string;
  email: string;
  /** Getekend (png als data-URL) of getypt in een handschriftletter. */
  image?: string;
  typed?: string;
  at: string;
  timezone: string;
  /** IP-adres van de klant bij het accepteren (bewijs). */
  ip?: string;
}

export interface Quote {
  id: string;
  spaceId: string;
  customerId: string;
  kind: 'abonnement' | 'eenmalig';
  number: string;
  title: string;
  status: 'concept' | 'verzonden' | 'geaccepteerd';
  createdAt: string;
  validUntil: string;
  intro: string;
  /** Abonnement */
  monthlyPrice: string;
  included: string[];
  bookingLimit: string;
  adviceHours: string;
  advicePeriod: 'maand' | 'jaar';
  rates: QuoteRate[];
  /** Eenmalige dienst */
  scope: string;
  price: string;
  executionDate: string;
  /** Verzonden: link en de meegestuurde versie. */
  token?: string;
  sentAt?: string;
  sent?: Omit<Quote, 'sent' | 'signature' | 'token' | 'status'> & { termsName?: string; terms?: Attachment; customerSnapshot?: Customer; org?: { name: string; address: string; postcode: string; city: string; kvk: string; email: string; phone: string; logo?: Attachment } };
  signature?: QuoteSignature;
  acceptedAt?: string;
}

export type AgreementGroup = 'kantoor' | 'overig';

/** Overeenkomst op de klantkaart (met het kantoor, of overig zoals lease of verzekering). */
export interface Agreement {
  id: string;
  customerId: string;
  group: AgreementGroup;
  /** abonnement | opdracht | aanvulling | lease | krediet | verzekering | arbeid | overig */
  type: string;
  title: string;
  /** "Betreft", bijv. VW Transporter */
  subject: string;
  signedAt: string;
  file?: Attachment;
  /** Bij arbeidsovereenkomsten: naam van het personeelslid. */
  employee?: string;
  /** Uit een geaccepteerde offerte. */
  quoteId?: string;
}

/** Binnengekomen brief (post): bewaard in het klantarchief, met of zonder ticket. */
export interface PostItem {
  id: string;
  spaceId: string;
  /** nieuw = in de postinbox, wacht op beoordeling */
  status: 'nieuw' | 'gearchiveerd' | 'ticket';
  /** Het originele bestand (scan, foto of pdf). Met blobPath is data leeg en staat het bestand in Vercel Blob. */
  file: Attachment;
  blobPath?: string;
  sender: string;
  /** Briefdatum, JJJJ-MM-DD. */
  letterDate: string;
  reference: string;
  /** "Betreft". */
  subject: string;
  /** Reactie- of bezwaartermijn, JJJJ-MM-DD (leeg = geen). */
  deadline: string;
  /** Uitgelezen tekst (OCR), doorzoekbaar. */
  text: string;
  customerId?: string;
  /** Korte notitie: waar gaat de brief over en waarvoor bewaren of volgen we hem. */
  note: string;
  ticketId?: string;
  createdAt: string;
  createdBy: string;
}

export type TaskStatus = 'todo' | 'bezig' | 'klaar';

export interface Task {
  id: string;
  clientId: string;
  title: string;
  status: TaskStatus;
  assigneeId: string;
  deadline: string;
  /** Klant (ook zonder project). */
  customerId?: string;
  /** Interne taak bij een ticket (optioneel). */
  ticketId?: string;
  note?: string;
}

export type TicketStatus = 'open' | 'bezig' | 'wachten' | 'afgehandeld';

/** Gegevens die de AI uit een aanslag van de Belastingdienst haalt. */
export interface Assessment {
  aanslagnummer: string;
  belastingsoort: string;
  belastingjaar: string;
  bedrag: string;
  dagtekening: string;
  uiterste_betaaldatum: string;
  naam_op_aanslag: string;
  adres_op_aanslag: string;
  postcode_plaats_op_aanslag: string;
  /** Antwoordadres van de Belastingdienst, bijv. "Belastingdienst/Kantoor Emmen, Postbus 419, 9700 AX Groningen". */
  antwoordadres: string;
  uiterste_bezwaardatum: string;
  /** Door de medewerker in te vullen (betalingsregeling). */
  termijnen?: string;
  eerste_termijn?: string;
}

export interface Attachment {
  name: string;
  mediaType: string;
  /** base64 zonder data:-prefix */
  data: string;
}

export interface Letter {
  id: string;
  templateId: string;
  content: string;
  status: 'concept' | 'goedgekeurd';
  createdAt: string;
  createdBy: string;
  approvedBy?: string;
  /** Controle in code: ontbrekende of onbekende bedragen/nummers. */
  warnings?: string[];
}

export interface Ticket {
  id: string;
  /** Project (optioneel; leeg = nog geen project). */
  clientId: string;
  /** Klant van het ticket (ook zonder project). */
  customerId?: string;
  priority?: 'hoog' | 'normaal' | 'laag';
  /** Termijn, bijv. bezwaartermijn of uiterste betaaldatum (JJJJ-MM-DD). */
  dueDate?: string;
  /** Wanneer het ticket voor het eerst is geopend (leeg = nieuw). */
  seenAt?: string;
  subject: string;
  message: string;
  status: TicketStatus;
  createdAt: string;
  attachment?: Attachment;
  assessment?: Assessment;
  letters: Letter[];
  /** Verantwoordelijke medewerker. */
  assigneeId?: string;
  /** Soort ticket, bepaalt sjablonen en of om een beoordeling wordt gevraagd. */
  type?: string;
  /** "Afgerond": wat al gedaan is (handmatig toegevoegd). */
  done?: string[];
  /** "Volgende stap". */
  nextStep?: string;
  /** Vervolgticket: het ticket waar dit uit voortkomt, en de controledatum. */
  parentId?: string;
  followUpDate?: string;
  /** Verwijzing naar het verzonden document. */
  docId?: string;
  closedAt?: string;
  closingMessage?: string;
  /** Documenten opvragen (punt 2). */
  checklist?: ChecklistItem[];
  requestToken?: string;
  requestSentAt?: string;
  /** Klantbeoordeling (punt 6). */
  ratingRequested?: boolean;
  ratingToken?: string;
  rating?: Rating;
  /** Lage beoordeling: aandacht nodig. */
  attention?: boolean;
  /** Uit een e-mail: verdere bijlagen, afzender en of de klant automatisch is aangemaakt. */
  files?: Attachment[];
  fromEmail?: string;
  source?: string;
  newCustomer?: boolean;
  emailIds?: string[];
  messageIds?: string[];
  /** Binnengekomen brieven (uit het Secretariaat) die bij dit ticket horen. */
  postIds?: string[];
}

export interface ChecklistItem {
  id: string;
  label: string;
  file?: Attachment;
  uploadedAt?: string;
}

export interface Rating {
  score: number;
  speed?: number;
  quality?: number;
  communication?: number;
  comment?: string;
  at: string;
}

/** Soorten tickets met hun standaardinstellingen (punt 5 en 6). */
export interface TicketType {
  id: string;
  name: string;
  /** Standaard om een beoordeling vragen? */
  askRating: boolean;
  ratingQuestion: string;
  /** Voorgesteld vervolgticket (leeg = geen). */
  followUp?: string;
}

export type TemplateKind = 'brief' | 'contract' | 'bericht' | 'sjabloon';

/** Veld in een sjabloon met velden (punt 10). */
export interface FieldDef {
  /** Stabiele id, gebruikt in de tekst als {{id}}. */
  id: string;
  name: string;
  type: 'tekst' | 'datum' | 'getal' | 'bedrag';
  /** Waar de waarde vandaan komt. */
  source: 'klant' | 'formulier' | 'bijlage';
  /** Bij bron klant: welk veld van de klantkaart. */
  key?: string;
  /** Bij bron bijlage: wat de AI moet zoeken, bijv. "de waarde naast 'Kenmerk'". */
  instruction?: string;
  required: boolean;
}

/** Door de AI gevonden waarde, met bron. */
export interface FieldFind {
  value: string;
  page?: number;
  snippet?: string;
  confirmed?: boolean;
}
export type ContractType = 'partner' | 'rc' | 'lening';

export interface Template {
  id: string;
  name: string;
  instructions: string;
  /** Brief aan de Belastingdienst (standaard) of contract. */
  kind?: TemplateKind;
  /** Bij contracten: welk formulier en welke berekeningen horen erbij. */
  contractType?: ContractType;
  /** Bij berichten: tekst per taal en voor welk soort ticket. */
  texts?: Partial<Record<CustomerLang, string>>;
  ticketType?: string;
  /** Sjabloon met velden: vaste tekst met {{id}}, de velden en een versienummer. */
  body?: string;
  fields?: FieldDef[];
  version?: number;
}

/** Document (brief of contract), op space-niveau; een project is optioneel. */
export interface Doc {
  id: string;
  spaceId: string;
  /** Project (optioneel). */
  clientId?: string;
  /** Klant (ook zonder project). */
  customerId?: string;
  /** Ticket waarvoor het document is gemaakt (optioneel). */
  ticketId?: string;
  kind: TemplateKind;
  templateId: string;
  /** Brief: gegevens uit de aanslag en het geüploade origineel. */
  assessment?: Assessment;
  attachment?: Attachment;
  /** Brief: aanvulling van de medewerker. */
  extra?: string;
  /** Sjabloon met velden: versie van het sjabloon en wat de AI vond. */
  templateVersion?: number;
  finds?: Record<string, FieldFind>;
  /** Ingevulde formuliervelden. */
  fields: Record<string, string>;
  content: string;
  status: 'concept' | 'goedgekeurd';
  createdAt: string;
  createdBy: string;
  approvedBy?: string;
  warnings?: string[];
}

export interface LogEntry {
  at: string;
  userId: string;
  text: string;
}

export interface Workspace {
  orgName: string;
  /** Mag de ingelogde gebruiker het BSN en het omzetbelastingnummer zien? (leeg = ja) */
  taxIdsVisible?: boolean;
  /** Instelling van de eigenaar: ook medewerkers mogen ze zien. */
  staffSeesTaxIds?: boolean;
  currentUserId: string;
  spaces: Space[];
  currentSpaceId: string;
  members: Member[];
  clients: Client[];
  tasks: Task[];
  tickets: Ticket[];
  templates: Template[];
  docs: Doc[];
  customers: Customer[];
  agreements: Agreement[];
  timeEntries: TimeEntry[];
  quotes: Quote[];
  /** Post van het Secretariaat (leeg bij oudere kantoren). */
  post?: PostItem[];
  log: LogEntry[];
}
