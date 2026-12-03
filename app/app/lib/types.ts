export type Role = 'eigenaar' | 'medewerker';

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: 'actief' | 'uitgenodigd';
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
  /** Medewerkers met toegang; de eigenaar ziet altijd alles. */
  memberIds: string[];
}

/** Project binnen een space: alleen een naam, met taken en tickets eronder. */
export interface Client {
  id: string;
  spaceId: string;
  name: string;
}

export type TaskStatus = 'todo' | 'bezig' | 'klaar';

export interface Task {
  id: string;
  clientId: string;
  title: string;
  status: TaskStatus;
  assigneeId: string;
  deadline: string;
}

export type TicketStatus = 'open' | 'bezig' | 'afgehandeld';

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
  clientId: string;
  subject: string;
  message: string;
  status: TicketStatus;
  createdAt: string;
  attachment?: Attachment;
  assessment?: Assessment;
  letters: Letter[];
}

export type TemplateKind = 'brief' | 'contract';
export type ContractType = 'partner' | 'rc' | 'lening';

export interface Template {
  id: string;
  name: string;
  instructions: string;
  /** Brief aan de Belastingdienst (standaard) of contract. */
  kind?: TemplateKind;
  /** Bij contracten: welk formulier en welke berekeningen horen erbij. */
  contractType?: ContractType;
}

/** Document (brief of contract), op space-niveau; een project is optioneel. */
export interface Doc {
  id: string;
  spaceId: string;
  /** Project (optioneel). */
  clientId?: string;
  /** Ticket waarvoor het document is gemaakt (optioneel). */
  ticketId?: string;
  kind: TemplateKind;
  templateId: string;
  /** Brief: gegevens uit de aanslag en het geüploade origineel. */
  assessment?: Assessment;
  attachment?: Attachment;
  /** Brief: aanvulling van de medewerker. */
  extra?: string;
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
  currentUserId: string;
  spaces: Space[];
  currentSpaceId: string;
  members: Member[];
  clients: Client[];
  tasks: Task[];
  tickets: Ticket[];
  templates: Template[];
  docs: Doc[];
  log: LogEntry[];
}
