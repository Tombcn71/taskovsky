import type { CustomerLang, Template, Ticket, TicketType } from './types';

/** Soorten tickets met hun standaardinstellingen (punt 5 en 6). */
export const TICKET_TYPES: TicketType[] = [
  { id: 'betalingsregeling', name: 'Betalingsregeling aanvragen', askRating: true, ratingQuestion: 'Hoe beoordeel je de voorbereiding en verzending van je aanvraag?', followUp: 'Reactie Belastingdienst volgen' },
  { id: 'uitstel', name: 'Uitstel van betaling aanvragen', askRating: true, ratingQuestion: 'Hoe beoordeel je de voorbereiding en verzending van je aanvraag?', followUp: 'Reactie Belastingdienst volgen' },
  { id: 'bezwaar', name: 'Bezwaar maken', askRating: true, ratingQuestion: 'Hoe beoordeel je de voorbereiding van je bezwaar?', followUp: 'Reactie op bezwaar volgen' },
  { id: 'reactie-volgen', name: 'Reactie instantie volgen', askRating: false, ratingQuestion: 'Hoe beoordeel je onze opvolging?' },
  { id: 'toelichting', name: 'Beslissing toelichten', askRating: false, ratingQuestion: 'Hoe beoordeel je de uitleg die je hebt gekregen?' },
  { id: 'overig', name: 'Overige vraag', askRating: false, ratingQuestion: 'Hoe beoordeel je de afhandeling van je vraag?' },
];

export const ticketType = (id?: string) => TICKET_TYPES.find((x) => x.id === id) ?? TICKET_TYPES[TICKET_TYPES.length - 1];

const LOCALE: Record<CustomerLang, string> = { pl: 'pl-PL', en: 'en-GB', nl: 'nl-NL', sk: 'sk-SK', uk: 'uk-UA', ro: 'ro-RO', es: 'es-ES', ru: 'ru-RU' };
export const fmtDateIn = (iso: string | undefined, lang: CustomerLang) =>
  iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString(LOCALE[lang] ?? 'nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

/** Velden in een bericht invullen: [klantnaam], [verzenddatum], [controledatum]. */
export function fillMessage(text: string, v: { klantnaam: string; verzenddatum: string; controledatum: string }) {
  return text.replaceAll('[klantnaam]', v.klantnaam).replaceAll('[verzenddatum]', v.verzenddatum).replaceAll('[controledatum]', v.controledatum || '—');
}

/** Voorgesteld berichtsjabloon voor dit soort ticket, anders het algemene. */
export const suggestMessage = (templates: Template[], type?: string) =>
  templates.find((x) => x.kind === 'bericht' && x.ticketType === type) ?? templates.find((x) => x.kind === 'bericht' && !x.ticketType) ?? templates.find((x) => x.kind === 'bericht');

/** Willekeurige, lastig te raden code voor klantlinks. */
export const token = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 28);

export const isClosed = (t: Ticket) => t.status === 'afgehandeld';
