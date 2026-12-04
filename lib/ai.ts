/**
 * AI-laag van Taskovsky. Alle AI-aanroepen lopen via dit bestand.
 * Overstappen naar een andere aanbieder (bijv. OpenAI) = alleen dit bestand vervangen;
 * de functies extractAssessment() en draftLetter() houden dezelfde in- en uitvoer.
 *
 * Zonder ANTHROPIC_API_KEY draait alles in demo-modus met voorbeelddata.
 */
import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { eur, plan, toCents } from './termijnen';
import { CONTRACT_FIELDS, contractCalc, type ContractType } from './contracts';
import type { Applicant, Assessment } from '@/app/app/lib/types';

// Goedkoopste model: ruim voldoende voor uitlezen en een standaardbrief.
const MODEL = 'claude-haiku-5-5';

const AssessmentSchema = z.object({
  aanslagnummer: z.string(),
  belastingsoort: z.string(),
  belastingjaar: z.string(),
  bedrag: z.string(),
  dagtekening: z.string(),
  uiterste_betaaldatum: z.string(),
  naam_op_aanslag: z.string(),
  adres_op_aanslag: z.string(),
  postcode_plaats_op_aanslag: z.string(),
  antwoordadres: z.string(),
  uiterste_bezwaardatum: z.string(),
});

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

const client = () => new Anthropic();

export interface DocumentInput {
  mediaType: string;
  data: string; // base64
}

export async function extractAssessment(doc: DocumentInput): Promise<Assessment> {
  if (!aiEnabled()) return DEMO_ASSESSMENT;

  const fileBlock: Anthropic.ContentBlockParam =
    doc.mediaType === 'application/pdf'
      ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: doc.data } }
      : {
          type: 'image',
          source: { type: 'base64', media_type: doc.mediaType as 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif', data: doc.data },
        };

  const response = await client().messages.parse({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: 'low', format: zodOutputFormat(AssessmentSchema) },
    messages: [
      {
        role: 'user',
        content: [
          fileBlock,
          {
            type: 'text',
            text:
              'Dit is een document van de Nederlandse Belastingdienst (meestal een aanslag). Haal de gegevens eruit. ' +
              'Bedrag als "€ 1.234,56" (het te betalen of te ontvangen eindbedrag). Datums als DD-MM-JJJJ. ' +
              'naam/adres/postcode_plaats_op_aanslag: de geadresseerde bovenaan de brief. ' +
              'antwoordadres: het adres van het belastingkantoor waar je naartoe schrijft (bijv. onder "Uw belastingkantoor"), op één regel. ' +
              'uiterste_bezwaardatum: de datum waarvoor bezwaar gemaakt moet zijn. ' +
              'Laat een veld leeg ("") als het niet in het document staat; verzin niets.',
          },
        ],
      },
    ],
  });

  if (!response.parsed_output) throw new Error('Kon de gegevens niet uit het document halen.');
  return response.parsed_output;
}

export interface LetterInput {
  templateName: string;
  templateInstructions: string;
  client: Applicant;
  assessment?: Assessment;
  extra: string;
  officeName: string;
  employeeName: string;
}

/** Controleert in code of de AI alle gegevens exact heeft overgenomen en geen bedragen heeft verzonnen. */
function checkLetter(text: string, a: Assessment | undefined, termijnen: number[]): string[] {
  const warnings: string[] = [];
  const flat = text.replace(/\s+/g, ' ');
  if (a?.aanslagnummer && !flat.includes(a.aanslagnummer)) warnings.push(`Aanslagnummer ${a.aanslagnummer} staat niet in de brief.`);

  const allowed = new Set<number>(termijnen);
  if (a?.bedrag) allowed.add(toCents(a.bedrag));
  const found = [...flat.matchAll(/€\s?([\d.]+,\d{2})/g)].map((m) => toCents(m[1]));
  const foundSet = new Set(found);

  for (const c of allowed) if (c && !foundSet.has(c)) warnings.push(`Bedrag ${eur(c)} staat niet in de brief.`);
  for (const c of foundSet) if (!allowed.has(c)) warnings.push(`Onbekend bedrag ${eur(c)} in de brief: controleer dit.`);
  return warnings;
}

export interface DraftResult {
  content: string;
  /** Leeg = alle bedragen en het aanslagnummer kloppen. */
  warnings: string[];
}

export async function draftLetter(input: LetterInput): Promise<DraftResult> {
  const { client: c, assessment: a } = input;
  const regeling = plan(a?.bedrag, a?.termijnen || input.extra.match(/(\d+)\s*termijn/i)?.[1], a?.eerste_termijn);
  if (!aiEnabled()) {
    const content = demoLetter(input);
    return { content, warnings: checkLetter(content, a, regeling?.amounts ?? []) };
  }

  const facts = [
    // de klant is de afzender en ondertekent; het kantoor staat niet op de brief
    a?.naam_op_aanslag
      ? `Afzender (belastingplichtige): ${a.naam_op_aanslag}, ${a.adres_op_aanslag}, ${a.postcode_plaats_op_aanslag}`
      : `Afzender: ${c.name}${c.kind === 'bedrijf' && c.contact ? ` (contactpersoon ${c.contact})` : ''}, ${c.address}, ${c.postcode} ${c.city}`,
    c.bsn && `BSN: ${c.bsn}`,
    c.kvk && `KvK-nummer: ${c.kvk}`,
    a?.antwoordadres && `Geadresseerde (antwoordadres Belastingdienst): ${a.antwoordadres}`,
    a?.uiterste_bezwaardatum && `Uiterste datum bezwaar: ${a.uiterste_bezwaardatum}`,
    a && `Aanslagnummer: ${a.aanslagnummer}`,
    a && `Belastingsoort: ${a.belastingsoort} ${a.belastingjaar}`,
    a && `Bedrag: ${a.bedrag}`,
    a && `Dagtekening: ${a.dagtekening}`,
    a && `Uiterste betaaldatum: ${a.uiterste_betaaldatum}`,
    input.extra && `Aanvullende informatie van de medewerker: ${input.extra}`,
    regeling?.text,
    `Ondertekening: door de afzender zelf (${a?.naam_op_aanslag || (c.kind === 'bedrijf' && c.contact ? `${c.contact}, ${c.name}` : c.name)})`,
  ]
    .filter(Boolean)
    .join('\n');

  const response = await client().messages.create({
    model: MODEL,
    max_tokens: 8000,
    output_config: { effort: 'low' },
    system:
      'Je bent een ervaren medewerker van een Nederlands administratiekantoor en stelt formele brieven aan de Belastingdienst op voor klanten. ' +
      'De brief staat volledig op naam van de klant: de klant is de afzender, schrijft in de ik-vorm (of wij-vorm bij een bedrijf) en ondertekent zelf. Noem het administratiekantoor niet. ' +
      'Schrijf in correct, zakelijk Nederlands. Neem geen geslacht aan. Gebruik uitsluitend de aangeleverde gegevens; verzin geen bedragen, nummers of datums en reken zelf niets uit: neem berekende bedragen letterlijk over. ' +
      'Ontbreekt een gegeven dat nodig is, zet dan een duidelijke plaatshouder tussen vierkante haken, bijv. [aanslagnummer]. ' +
      'Geef alleen de brief terug als platte tekst: afzender, datum (plaatshouder [datum]), geadresseerde (het antwoordadres van de Belastingdienst als dat is gegeven), betreft-regel, aanhef, inhoud, afsluiting en ondertekening. Geen uitleg vooraf of achteraf.',
    messages: [
      {
        role: 'user',
        content: `Soort brief: ${input.templateName}\n\nInstructies van het kantoor voor dit sjabloon:\n${input.templateInstructions}\n\nGegevens:\n${facts}`,
      },
    ],
  });

  if (response.stop_reason === 'refusal') throw new Error('De AI kon deze brief niet opstellen.');
  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim();
  if (!text) throw new Error('Lege brief ontvangen.');
  return { content: text, warnings: checkLetter(text, a, regeling?.amounts ?? []) };
}

/* ---------- demo-modus ---------- */

const DEMO_ASSESSMENT: Assessment = {
  aanslagnummer: '1234.56.789.H.01',
  belastingsoort: 'Inkomstenbelasting',
  belastingjaar: '2025',
  bedrag: '€ 4.850,00',
  dagtekening: '15-11-2026',
  uiterste_betaaldatum: '31-12-2026',
  naam_op_aanslag: 'M. Jansen',
  adres_op_aanslag: 'Voorbeeldstraat 1',
  postcode_plaats_op_aanslag: '1234 AB Voorbeeld',
  antwoordadres: 'Belastingdienst, Postbus 100, 6400 AC Heerlen',
  uiterste_bezwaardatum: '27-12-2026',
};

function demoLetter({ client: c, assessment: a, templateName }: LetterInput) {
  return `${c.name}
${c.address}
${c.postcode} ${c.city}

${a?.antwoordadres || 'Belastingdienst, Postbus 100, 6400 AC Heerlen'}

[datum]

Betreft: ${templateName}
Aanslagnummer: ${a?.aanslagnummer ?? '[aanslagnummer]'}

Geachte heer/mevrouw,

Hierbij verzoek ik u om een ${templateName.toLowerCase().replace('verzoek ', '')} voor de aanslag ${a?.belastingsoort ?? '[belastingsoort]'} ${a?.belastingjaar ?? ''} van ${a?.bedrag ?? '[bedrag]'}, met als uiterste betaaldatum ${a?.uiterste_betaaldatum ?? '[datum]'}.

[Toelichting op de financiële situatie]

Ik verzoek u vriendelijk dit verzoek in behandeling te nemen en mij schriftelijk te informeren over uw besluit.

Met vriendelijke groet,

${c.name}

(Demo-modus: er is geen AI-key ingesteld.)`;
}

/* ---------- contracten ---------- */

export interface ContractInput {
  templateName: string;
  templateInstructions: string;
  contractType: ContractType;
  company: Applicant;
  fields: Record<string, string>;
  officeName: string;
  employeeName: string;
}

/** Controle in code: elk bedrag in het contract moet uit het formulier of de berekening komen. */
function checkAmounts(text: string, allowed: number[]): string[] {
  const warnings: string[] = [];
  const flat = text.replace(/\s+/g, ' ');
  const found = new Set([...flat.matchAll(/€\s?([\d.]+,\d{2})/g)].map((m) => toCents(m[1])));
  for (const c of new Set(allowed)) if (c && !found.has(c)) warnings.push(`Bedrag ${eur(c)} staat niet in het contract.`);
  for (const c of found) if (!allowed.includes(c)) warnings.push(`Onbekend bedrag ${eur(c)} in het contract: controleer dit.`);
  return warnings;
}

export async function draftContract(input: ContractInput): Promise<DraftResult> {
  const { company: c, fields: f, contractType } = input;
  const calc = contractCalc(contractType, f);
  const labels = Object.fromEntries(CONTRACT_FIELDS[contractType].map((x) => [x.key, x.label]));
  const facts = [
    `Partij 1 (het bedrijf): ${c.name}${c.kvk ? `, KvK ${c.kvk}` : ''}, ${c.address}, ${c.postcode} ${c.city}${c.contact ? `, vertegenwoordigd door ${c.contact}` : ''}`,
    ...Object.entries(f)
      .filter(([, v]) => v)
      .map(([k, v]) => `${labels[k] ?? k}: ${v}`),
    ...calc.lines,
    `Opgesteld door: ${input.employeeName}, ${input.officeName}`,
  ].join('\n');

  if (!aiEnabled()) {
    const content = `${input.templateName.toUpperCase()}\n\nDe ondergetekenden:\n\n1. ${c.name}, ${c.address}, ${c.postcode} ${c.city};\n2. ${f.party_name || '[naam andere partij]'}, ${f.party_address || '[adres]'}, ${f.party_postcode_city || '[postcode en plaats]'};\n\nkomen het volgende overeen:\n\n${calc.lines.join('\n') || '[afspraken]'}\n\nAldus overeengekomen en getekend te [plaats] op [datum].\n\n(Demo-modus: er is geen AI-key ingesteld.)`;
    return { content, warnings: checkAmounts(content, calc.amounts) };
  }

  const response = await client().messages.create({
    model: MODEL,
    max_tokens: 8000,
    output_config: { effort: 'low' },
    system:
      'Je bent een ervaren medewerker van een Nederlands administratiekantoor en stelt zakelijke overeenkomsten op in correct, helder Nederlands. ' +
      'Gebruik uitsluitend de aangeleverde gegevens; verzin geen namen, bedragen, percentages of datums en reken zelf niets uit: neem berekende bedragen letterlijk over. Neem geen geslacht aan. ' +
      'Ontbreekt een gegeven, zet dan een plaatshouder tussen vierkante haken, bijv. [geboortedatum]. ' +
      'Opbouw: titel, de partijen ("De ondergetekenden"), overwegingen, genummerde artikelen met kopjes, en een ondertekeningsblok voor beide partijen met plaats en datum als plaatshouder. ' +
      'Geef alleen de tekst van de overeenkomst terug als platte tekst, zonder uitleg vooraf of achteraf.',
    messages: [
      {
        role: 'user',
        content: `Soort overeenkomst: ${input.templateName}\n\nInstructies van het kantoor:\n${input.templateInstructions}\n\nGegevens:\n${facts}`,
      },
    ],
  });

  if (response.stop_reason === 'refusal') throw new Error('De AI kon dit contract niet opstellen.');
  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim();
  if (!text) throw new Error('Leeg contract ontvangen.');
  return { content: text, warnings: checkAmounts(text, calc.amounts) };
}

/* ---------- velden uit een scan halen (sjablonen met velden, punt 10) ---------- */

export interface FieldQuery {
  id: string;
  name: string;
  type: string;
  instruction?: string;
}

const FieldsSchema = z.object({
  fields: z.array(
    z.object({
      id: z.string(),
      value: z.string(),
      page: z.number(),
      snippet: z.string(),
    }),
  ),
});

/** Per veld: de voorgestelde waarde, het paginanummer en het bronfragment. Leeg als het er niet staat. */
export async function extractFields(doc: DocumentInput, fields: FieldQuery[]) {
  if (!aiEnabled()) return fields.map((f) => ({ id: f.id, value: '', page: 0, snippet: '' }));
  const fileBlock: Anthropic.ContentBlockParam =
    doc.mediaType === 'application/pdf'
      ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: doc.data } }
      : { type: 'image', source: { type: 'base64', media_type: doc.mediaType as 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif', data: doc.data } };
  const list = fields.map((f) => `- id "${f.id}" (${f.name}, type ${f.type}): ${f.instruction || f.name}`).join('\n');
  const response = await client().messages.parse({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: 'low', format: zodOutputFormat(FieldsSchema) },
    messages: [
      {
        role: 'user',
        content: [
          fileBlock,
          {
            type: 'text',
            text:
              `Zoek in dit document de volgende velden:\n${list}\n\n` +
              'Geef per veld de waarde precies zoals die in het document staat (referenties zoals kenmerken en KvK-nummers letterlijk, inclusief voorloopnullen). ' +
              'Datums als DD-MM-JJJJ, bedragen als "€ 1.234,56". page = paginanummer (1 = eerste pagina), snippet = het korte stukje tekst waar de waarde staat. ' +
              'Staat een veld er niet of is het onleesbaar: value "" en snippet "". Verzin niets.',
          },
        ],
      },
    ],
  });
  if (!response.parsed_output) throw new Error('Kon de velden niet uit het document halen.');
  return response.parsed_output.fields;
}
