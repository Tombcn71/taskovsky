'use client';

import { useState } from 'react';
import type { Lang } from '../i18n';

/** "Zo werkt het": een levend stroomschema van de hele app. Donker thema en kleuren volgens het brandbook v1.1. */

type Route = 'tickets' | 'post' | 'letters' | 'quotes';
const ROUTES: Route[] = ['tickets', 'post', 'letters', 'quotes'];

const W = 218;
const H = 68;

const ICONS = {
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  mic: 'M12 4a3 3 0 00-3 3v4a3 3 0 006 0V7a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3',
  portal: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7L11.5 6.8M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1.5-1.5',
  upload: 'M12 16V4M7 9l5-5 5 5M5 20h14',
  file: 'M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9l-6-6zM14 3v6h6M8 13h8M8 17h5',
  quote: 'M9 12h6M9 16h6M9 8h2M5 3h10l4 4v14H5z',
  ticket: 'M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4V8z',
  inbox: 'M4 13h4l2 3h4l2-3h4M4 13l2-8h12l2 8v6H4z',
  user: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM4 21v-1a6 6 0 016-6h4a6 6 0 016 6v1',
  ai: 'M11 4l1.6 4.4L17 10l-4.4 1.6L11 16l-1.6-4.4L5 10l4.4-1.6zM18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 15a3 3 0 100-6 3 3 0 000 6z',
  send: 'M4 12l16-8-6 16-3-6-7-2z',
  archive: 'M4 7h16v13H4zM3 4h18v3H3zM10 11h4',
  star: 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.700l1.1-6.1L3.200 9.400l6.1-.8z',
  pen: 'M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16v4zM13.500 6.500l4 4',
};

interface Node {
  x: number;
  y: number;
  icon: keyof typeof ICONS;
  routes: Route[];
  hub?: boolean;
  done?: boolean;
}

const NODES = {
  mail: { x: 24, y: 56, icon: 'mail', routes: ['tickets'] },
  voice: { x: 24, y: 152, icon: 'mic', routes: ['tickets'] },
  portal: { x: 24, y: 248, icon: 'portal', routes: ['tickets'] },
  post: { x: 24, y: 374, icon: 'upload', routes: ['post'] },
  assessment: { x: 24, y: 500, icon: 'file', routes: ['letters'] },
  quote: { x: 24, y: 626, icon: 'quote', routes: ['quotes'] },
  ticket: { x: 336, y: 152, icon: 'ticket', routes: ['tickets', 'post'], hub: true },
  office: { x: 336, y: 374, icon: 'inbox', routes: ['post'], hub: true },
  customer: { x: 336, y: 626, icon: 'user', routes: ['post', 'quotes'], hub: true },
  ai: { x: 648, y: 264, icon: 'ai', routes: ['tickets', 'letters'], hub: true },
  check: { x: 648, y: 500, icon: 'eye', routes: ['tickets', 'letters'] },
  reply: { x: 958, y: 152, icon: 'send', routes: ['tickets'], done: true },
  rating: { x: 958, y: 264, icon: 'star', routes: ['tickets'] },
  archive: { x: 958, y: 374, icon: 'archive', routes: ['post'], done: true },
  letter: { x: 958, y: 500, icon: 'file', routes: ['letters'], done: true },
  signed: { x: 958, y: 626, icon: 'pen', routes: ['quotes'], done: true },
} satisfies Record<string, Node>;

type Id = keyof typeof NODES;

/** Lijnen: van, naar, en de routes die erover lopen. */
const EDGES: [Id, Id, Route[]][] = [
  ['mail', 'ticket', ['tickets']],
  ['voice', 'ticket', ['tickets']],
  ['portal', 'ticket', ['tickets']],
  ['ticket', 'ai', ['tickets']],
  ['ai', 'check', ['tickets', 'letters']],
  ['check', 'reply', ['tickets']],
  ['reply', 'rating', ['tickets']],
  ['post', 'office', ['post']],
  ['office', 'ticket', ['post']],
  ['office', 'archive', ['post']],
  ['office', 'customer', ['post']],
  ['assessment', 'ai', ['letters']],
  ['check', 'letter', ['letters']],
  ['quote', 'customer', ['quotes']],
  ['customer', 'signed', ['quotes']],
];

/** Vloeiende lijn tussen twee blokken: onder elkaar verticaal, anders van zijkant naar zijkant. */
function path(a: Node, b: Node) {
  if (Math.abs(a.x - b.x) < 10) {
    const down = b.y > a.y;
    const x = a.x + W / 2;
    return `M ${x} ${down ? a.y + H : a.y} L ${x} ${down ? b.y : b.y + H}`;
  }
  const right = b.x > a.x;
  const x1 = right ? a.x + W : a.x;
  const x2 = right ? b.x : b.x + W;
  const y1 = a.y + H / 2;
  const y2 = b.y + H / 2;
  const bend = (x2 - x1) / 2;
  return `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`;
}

/** Telefoon: elke route staat los en loopt van boven naar beneden. Smalle blokken (naast elkaar) tonen alleen de naam. */
const PW = 260;
const CW = 118;
const CH = 88;
type Spot = [Id, number, number, boolean?];
const PHONE: Record<Route, { h: number; nodes: Spot[]; edges: [Id, Id][] }> = {
  tickets: {
    h: 680,
    nodes: [['mail', 6, 12, true], ['voice', 136, 12, true], ['portal', 266, 12, true], ['ticket', 65, 160], ['ai', 65, 272], ['check', 65, 384], ['reply', 65, 496], ['rating', 65, 600]],
    edges: [['mail', 'ticket'], ['voice', 'ticket'], ['portal', 'ticket'], ['ticket', 'ai'], ['ai', 'check'], ['check', 'reply'], ['reply', 'rating']],
  },
  post: {
    h: 360,
    nodes: [['post', 65, 12], ['office', 65, 124], ['ticket', 6, 256, true], ['archive', 136, 256, true], ['customer', 266, 256, true]],
    edges: [['post', 'office'], ['office', 'ticket'], ['office', 'archive'], ['office', 'customer']],
  },
  letters: {
    h: 430,
    nodes: [['assessment', 65, 12], ['ai', 65, 124], ['check', 65, 236], ['letter', 65, 348]],
    edges: [['assessment', 'ai'], ['ai', 'check'], ['check', 'letter']],
  },
  quotes: {
    h: 320,
    nodes: [['quote', 65, 12], ['customer', 65, 124], ['signed', 65, 236]],
    edges: [['quote', 'customer'], ['customer', 'signed']],
  },
};

function phonePath(a: Spot, b: Spot) {
  const x1 = a[1] + (a[3] ? CW : PW) / 2;
  const y1 = a[2] + (a[3] ? CH : H);
  const x2 = b[1] + (b[3] ? CW : PW) / 2;
  const y2 = b[2];
  const mid = (y1 + y2) / 2;
  return `M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`;
}

function Edge({ id, d, className }: { id: string; d: string; className: string }) {
  return (
    <g className={`hm-map-edge ${className}`}>
      <path id={id} d={d} className="m-glow" />
      <path d={d} className="m-line" />
      {[0, 1, 2].map((i) => (
        <circle key={i} r={i === 0 ? 5 : 3.5} className="m-dot">
          <animateMotion dur="3s" begin={`-${i}s`} repeatCount="indefinite">
            <mpath href={`#${id}`} />
          </animateMotion>
        </circle>
      ))}
    </g>
  );
}

function Box({ id, x, y, text, className, compact = false, width = W }: { id: Id; x: number; y: number; text: [string, string]; className: string; compact?: boolean; width?: number }) {
  const n: Node = NODES[id];
  const w = compact ? CW : width;
  const h = compact ? CH : H;
  return (
    <g transform={`translate(${x} ${y})`} className={`hm-map-node ${className}${n.hub ? ' hub' : ''}`}>
      <rect width={w} height={h} rx="12" className="m-box" />
      <rect x={compact ? w / 2 - 20 : 12} y={compact ? 10 : 14} width="40" height="40" rx="8" className="m-ico" />
      <g transform={`translate(${compact ? w / 2 - 12 : 20} ${compact ? 18 : 22})`}>
        <path d={ICONS[n.icon]} className="m-glyph" />
      </g>
      {compact ? (
        <text x={w / 2} y="72" textAnchor="middle" className="m-name small">{text[0]}</text>
      ) : (
        <>
          <text x="62" y="30" className="m-name">{text[0]}</text>
          <text x="62" y="50" className="m-sub">{text[1]}</text>
        </>
      )}
      {n.done && (
        <g transform={`translate(${w - 4} 4)`}>
          <circle r="10" className="m-done" />
          <path d="M-4.5 0.5l3 3 6-6.5" className="m-tick" />
        </g>
      )}
    </g>
  );
}

interface Text {
  title: string;
  lead: string;
  all: string;
  routes: Record<Route, string>;
  zones: [string, string, string];
  nodes: Record<Id, [string, string]>;
  more: string[];
  note: string;
  light: string;
}

const TEXT: Record<Lang, Text> = {
  nl: {
    title: 'Je werkstroom',
    lead: 'Alles wat binnenkomt, loopt door één systeem. Kies een route en volg de punt.',
    all: 'Alles',
    routes: { tickets: 'Mail en tickets', post: 'Post', letters: 'Brieven', quotes: 'Offertes' },
    zones: ['Komt binnen', 'Taskovsky', 'Afgerond'],
    nodes: {
      mail: ['Mail van klant', 'wordt vanzelf een ticket'],
      voice: ['Inspreken', 'ticket met je stem'],
      portal: ['Klantportaal', 'klant levert documenten'],
      post: ['Brief of bestand', 'sleep het erin'],
      assessment: ['Aanslag', 'van de Belastingdienst'],
      quote: ['Offerte', 'maak en verstuur'],
      ticket: ['Ticket', 'wie, wat en wanneer'],
      office: ['Secretariaat', 'AI leest de post'],
      customer: ['Klantkaart', 'alles per klant'],
      ai: ['AI maakt concept', 'antwoord of brief'],
      check: ['Jij controleert', 'aanpassen en goedkeuren'],
      reply: ['Antwoord verstuurd', 'per e-mail'],
      rating: ['Beoordeling', 'de klant geeft sterren'],
      archive: ['Klantarchief', 'altijd terug te vinden'],
      letter: ['Brief klaar', 'goedgekeurd'],
      signed: ['Getekend', 'online door de klant'],
    },
    more: ['Dashboard', 'Taken en projecten', 'Tijd boeken', 'Contracten', 'Team en rechten', 'Pools en Nederlands'],
    note: 'AI maakt een concept. Een mens keurt het goed.',
    light: 'Licht',
  },
  pl: {
    title: 'Twój przebieg pracy',
    lead: 'Wszystko, co wpływa, przechodzi przez jeden system. Wybierz ścieżkę i śledź kropkę.',
    all: 'Wszystko',
    routes: { tickets: 'E-mail i zgłoszenia', post: 'Poczta', letters: 'Pisma', quotes: 'Oferty' },
    zones: ['Wpływa', 'Taskovsky', 'Zakończone'],
    nodes: {
      mail: ['E-mail od klienta', 'sam staje się zgłoszeniem'],
      voice: ['Dyktowanie', 'zgłoszenie głosem'],
      portal: ['Portal klienta', 'klient dosyła dokumenty'],
      post: ['Pismo lub plik', 'przeciągnij tutaj'],
      assessment: ['Decyzja', 'z urzędu skarbowego'],
      quote: ['Oferta', 'utwórz i wyślij'],
      ticket: ['Zgłoszenie', 'kto, co i kiedy'],
      office: ['Sekretariat', 'AI czyta pocztę'],
      customer: ['Karta klienta', 'wszystko o kliencie'],
      ai: ['AI tworzy projekt', 'odpowiedź lub pismo'],
      check: ['Sprawdzasz', 'poprawiasz i zatwierdzasz'],
      reply: ['Odpowiedź wysłana', 'e-mailem'],
      rating: ['Ocena', 'klient daje gwiazdki'],
      archive: ['Archiwum klienta', 'zawsze do znalezienia'],
      letter: ['Pismo gotowe', 'zatwierdzone'],
      signed: ['Podpisana', 'online przez klienta'],
    },
    more: ['Pulpit', 'Zadania i projekty', 'Rejestracja czasu', 'Umowy', 'Zespół i uprawnienia', 'Polski i niderlandzki'],
    note: 'AI tworzy projekt. Człowiek go zatwierdza.',
    light: 'Jasny',
  },
  en: {
    title: 'Your workflow',
    lead: 'Everything that comes in flows through one system. Pick a route and follow the dot.',
    all: 'All',
    routes: { tickets: 'Email and tickets', post: 'Post', letters: 'Letters', quotes: 'Quotes' },
    zones: ['Comes in', 'Taskovsky', 'Done'],
    nodes: {
      mail: ['Client email', 'becomes a ticket'],
      voice: ['Dictate', 'a ticket by voice'],
      portal: ['Client portal', 'client uploads documents'],
      post: ['Letter or file', 'drop it in'],
      assessment: ['Assessment', 'from the tax office'],
      quote: ['Quote', 'create and send'],
      ticket: ['Ticket', 'who, what and when'],
      office: ['Front office', 'AI reads the post'],
      customer: ['Client card', 'everything per client'],
      ai: ['AI drafts', 'reply or letter'],
      check: ['You check', 'edit and approve'],
      reply: ['Reply sent', 'by email'],
      rating: ['Rating', 'the client gives stars'],
      archive: ['Client archive', 'always findable'],
      letter: ['Letter ready', 'approved'],
      signed: ['Signed', 'online by the client'],
    },
    more: ['Dashboard', 'Tasks and projects', 'Time tracking', 'Contracts', 'Team and permissions', 'Polish and Dutch'],
    note: 'AI drafts. A person approves.',
    light: 'Light',
  },
};

export default function HowItWorks({ lang }: { lang: Lang }) {
  const [only, setOnly] = useState<Route | 'all'>('all');
  const [light, setLight] = useState(true);
  const s = TEXT[lang];
  const on = (routes: Route[]) => only === 'all' || routes.includes(only);
  const tone = (routes: Route[]) => `r-${only !== 'all' && routes.includes(only) ? only : routes[0]}`;

  return (
    <section className="hm-wrap hm-section hm-how" id="werkstroom">
      <div className="hm-head">
        <h2>{s.title}</h2>
        <p>{s.lead}</p>
      </div>

      <div className={light ? 'hm-map light' : 'hm-map'}>
        <div className="hm-map-filter">
          <button type="button" className={only === 'all' ? 'active' : ''} aria-pressed={only === 'all'} onClick={() => setOnly('all')}>
            {s.all}
          </button>
          {ROUTES.map((r) => (
            <button key={r} type="button" className={`r-${r}${only === r ? ' active' : ''}`} aria-pressed={only === r} onClick={() => setOnly(only === r ? 'all' : r)}>
              <i aria-hidden="true" />
              {s.routes[r]}
            </button>
          ))}
          <button type="button" role="switch" aria-checked={light} className="hm-map-theme" onClick={() => setLight(!light)}>
            <span className="hm-map-switch" aria-hidden="true" />
            {s.light}
          </button>
        </div>

        <div className="hm-map-wide">
          <svg viewBox="0 0 1200 724" role="img" aria-label={s.lead}>
            <defs>
              <pattern id="hm-grid-dots" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" className="hm-map-griddot" />
              </pattern>
            </defs>
            <rect width="1200" height="724" fill="url(#hm-grid-dots)" />

            <rect x="312" y="30" width="578" height="682" rx="16" className="hm-map-zone" />
            <text x="24" y="28" className="hm-map-zonelabel">{s.zones[0]}</text>
            <text x="332" y="62" className="hm-map-zonelabel brand">{s.zones[1]}</text>
            <text x="958" y="128" className="hm-map-zonelabel">{s.zones[2]}</text>

            {EDGES.map(([from, to, routes]) => (
              <Edge key={`${from}-${to}`} id={`hm-e-${from}-${to}`} d={path(NODES[from], NODES[to])} className={`${tone(routes)}${on(routes) ? '' : ' off'}`} />
            ))}

            {(Object.keys(NODES) as Id[]).map((id) => {
              const n: Node = NODES[id];
              return <Box key={id} id={id} x={n.x} y={n.y} text={s.nodes[id]} className={`${tone(n.routes)}${on(n.routes) ? '' : ' off'}`} />;
            })}
          </svg>
        </div>

        <div className="hm-map-phone">
          {ROUTES.filter((r) => only === 'all' || only === r).map((r) => {
            const f = PHONE[r];
            const spot = (id: Id) => f.nodes.find((x) => x[0] === id)!;
            return (
              <figure key={r} className={`r-${r}`}>
                <figcaption>{s.routes[r]}</figcaption>
                <svg viewBox={`0 0 390 ${f.h}`} role="img" aria-label={s.routes[r]}>
                  {f.edges.map(([from, to]) => (
                    <Edge key={`${from}-${to}`} id={`hm-p-${r}-${from}-${to}`} d={phonePath(spot(from), spot(to))} className={`r-${r}`} />
                  ))}
                  {f.nodes.map(([id, x, y, compact]) => (
                    <Box key={id} id={id} x={x} y={y} text={s.nodes[id]} compact={compact} width={PW} className={`r-${r}`} />
                  ))}
                </svg>
              </figure>
            );
          })}
        </div>

        <ul className="hm-map-more">
          {s.more.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </div>

      <p className="hm-note hm-how-note">
        <span className="hm-check" aria-hidden="true" />
        {s.note}
      </p>
    </section>
  );
}
