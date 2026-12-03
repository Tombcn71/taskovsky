import type { Lang } from './i18n';

/** Teksten van de homepage. Taal- en merkteksten volgen het brandbook v1.1. */
export interface HomeStrings {
  badge: string;
  login: string;
  register: string;
  dashboard: string;
  titleA: string;
  titleB: string;
  lead: string;
  placeholder: string;
  cta: string;
  sending: string;
  success: string;
  error: string;
  invalid: string;
  perks: string[];
  mock: { title: string; tasks: string; tickets: string; projects: string; progress: string; nav: string[]; yourSpaces: string };
  flowTitle: string;
  flowLead: string;
  flow: { name: string; text: string }[];
  aiTitle: string;
  aiLead: string;
  steps: { name: string; text: string }[];
  aiNote: string;
  pricing: {
    title: string;
    lead: string;
    monthly: string;
    yearly: string;
    yearlyNote: string;
    perMonth: string;
    perYear: string;
    vat: string;
    popular: string;
    cta: string;
    spaces: (n: number) => string;
    docs: (n: number) => string;
    common: string[];
    names: string[];
  };
  promiseTitle: string;
  promiseLead: string;
  closing: string;
  closingLead: string;
  footer: string;
}

export const home: Record<Lang, HomeStrings> = {
  nl: {
    badge: 'Coming soon',
    login: 'Inloggen',
    register: 'Registreren',
    dashboard: 'Dashboard',
    titleA: 'Al je werk.',
    titleB: 'Eén platform',
    lead: 'Taken, tickets, projecten en intelligente documentautomatisering.',
    placeholder: 'Jouw e-mailadres',
    cta: 'Meld me aan',
    sending: 'Even geduld…',
    success: 'Gelukt! Je staat op de lijst. Zodra we live gaan, hoor je het als eerste.',
    error: 'Er ging iets mis. Probeer het opnieuw.',
    invalid: 'Vul een geldig e-mailadres in.',
    perks: ['Vroege toegang', 'Geen spam'],
    mock: { title: 'Mijn werk', tasks: 'Taken', tickets: 'Tickets', projects: 'Projecten', progress: 'Projectvoortgang', nav: ['Dashboard', 'Spaces', 'Projecten', 'Taken', 'Tickets', 'Documenten'], yourSpaces: 'Jouw spaces' },
    flowTitle: 'Alles op zijn plek',
    flowLead: 'Elk bedrijf heeft een eigen space. Daarin staan projecten, met taken voor intern werk en tickets voor klanten.',
    flow: [
      { name: 'Spaces', text: 'Eén space per bedrijf of kantoor, met een eigen team en eigen gegevens.' },
      { name: 'Projecten', text: 'Verdeel het werk in projecten, met alles van een onderwerp bij elkaar.' },
      { name: 'Taken', text: 'Interne taken met deadline en verantwoordelijke, op een overzichtelijk bord.' },
      { name: 'Tickets', text: 'Vragen en documenten van klanten komen binnen en worden een ticket.' },
    ],
    aiTitle: 'Van document naar conceptbrief',
    aiLead: 'Upload een brief of foto. De AI leest de gegevens uit en maakt een concept. Jij controleert en keurt goed.',
    steps: [
      { name: 'Uploaden', text: 'Een pdf of foto van het document.' },
      { name: 'Uitlezen', text: 'Bedragen, nummers en datums worden herkend.' },
      { name: 'Sjabloon', text: 'Kies het soort brief dat je nodig hebt.' },
      { name: 'Goedkeuren', text: 'Een mens keurt het concept goed.' },
    ],
    aiNote: 'AI maakt een concept; een mens keurt het goed.',
    pricing: {
      title: 'Kies je pakket',
      lead: 'Probeer taskovsky 14 dagen gratis. Daarna betaal je per maand of per jaar.',
      monthly: 'Per maand',
      yearly: 'Per jaar',
      yearlyNote: '2 maanden gratis',
      perMonth: 'per maand',
      perYear: 'per jaar',
      vat: 'excl. btw',
      popular: 'Meest gekozen',
      cta: 'Probeer 14 dagen gratis',
      spaces: (n) => (n === 1 ? '1 space' : `${n} spaces`),
      docs: (n) => `${n.toLocaleString('nl-NL')} AI-documenten per maand`,
      common: ['Onbeperkt projecten, taken en tickets', 'Brieven en contracten met AI', 'Hele team, Pools en Nederlands'],
      names: ['Basis', 'Pro', 'Kantoor'],
    },
    promiseTitle: 'Overzicht, controle en samenwerking',
    promiseLead: 'Zonder onnodige complexiteit.',
    closing: 'Laat je werk soepel verlopen',
    closingLead: 'Laat je e-mailadres achter. We laten het je weten zodra we starten.',
    footer: 'Alle rechten voorbehouden.',
  },
  pl: {
    badge: 'Coming soon',
    login: 'Zaloguj się',
    register: 'Zarejestruj się',
    dashboard: 'Pulpit',
    titleA: 'Cała Twoja praca.',
    titleB: 'Jedna platforma',
    lead: 'Zadania, zgłoszenia, projekty i inteligentna automatyzacja dokumentów.',
    placeholder: 'Twój adres e-mail',
    cta: 'Zapisz mnie',
    sending: 'Chwileczkę…',
    success: 'Gotowe! Jesteś na liście. Gdy wystartujemy, dowiesz się pierwszy.',
    error: 'Coś poszło nie tak. Spróbuj ponownie.',
    invalid: 'Podaj poprawny adres e-mail.',
    perks: ['Wczesny dostęp', 'Zero spamu'],
    mock: { title: 'Moja praca', tasks: 'Zadania', tickets: 'Zgłoszenia', projects: 'Projekty', progress: 'Postęp projektów', nav: ['Pulpit', 'Przestrzenie', 'Projekty', 'Zadania', 'Zgłoszenia', 'Dokumenty'], yourSpaces: 'Twoje przestrzenie' },
    flowTitle: 'Wszystko na swoim miejscu',
    flowLead: 'Każda firma ma własną przestrzeń. W niej są projekty, z zadaniami do pracy wewnętrznej i zgłoszeniami od klientów.',
    flow: [
      { name: 'Przestrzenie', text: 'Jedna przestrzeń na firmę lub biuro, z własnym zespołem i danymi.' },
      { name: 'Projekty', text: 'Podziel pracę na projekty, z wszystkim na dany temat w jednym miejscu.' },
      { name: 'Zadania', text: 'Zadania wewnętrzne z terminem i osobą odpowiedzialną, na przejrzystej tablicy.' },
      { name: 'Zgłoszenia', text: 'Pytania i dokumenty od klientów trafiają do systemu jako zgłoszenia.' },
    ],
    aiTitle: 'Od dokumentu do projektu pisma',
    aiLead: 'Prześlij pismo lub zdjęcie. AI odczyta dane i przygotuje projekt. Ty sprawdzasz i zatwierdzasz.',
    steps: [
      { name: 'Prześlij', text: 'Plik pdf lub zdjęcie dokumentu.' },
      { name: 'Odczyt', text: 'Kwoty, numery i daty są rozpoznawane.' },
      { name: 'Szablon', text: 'Wybierz rodzaj potrzebnego pisma.' },
      { name: 'Zatwierdź', text: 'Człowiek zatwierdza projekt.' },
    ],
    aiNote: 'AI tworzy projekt, człowiek go zatwierdza.',
    pricing: {
      title: 'Wybierz pakiet',
      lead: 'Wypróbuj taskovsky przez 14 dni za darmo. Potem płacisz miesięcznie lub rocznie.',
      monthly: 'Miesięcznie',
      yearly: 'Rocznie',
      yearlyNote: '2 miesiące gratis',
      perMonth: 'miesięcznie',
      perYear: 'rocznie',
      vat: 'netto (bez VAT)',
      popular: 'Najczęściej wybierany',
      cta: 'Wypróbuj 14 dni za darmo',
      spaces: (n) => (n === 1 ? '1 przestrzeń' : n < 5 ? `${n} przestrzenie` : `${n} przestrzeni`),
      docs: (n) => `${n.toLocaleString('pl-PL')} dokumentów AI miesięcznie`,
      common: ['Bez limitu projektów, zadań i zgłoszeń', 'Pisma i umowy z AI', 'Cały zespół, polski i niderlandzki'],
      names: ['Basic', 'Pro', 'Biuro'],
    },
    promiseTitle: 'Przegląd, kontrola i współpraca',
    promiseLead: 'Bez zbędnej złożoności.',
    closing: 'Usprawnij swoją pracę',
    closingLead: 'Zostaw adres e-mail. Damy Ci znać, gdy wystartujemy.',
    footer: 'Wszelkie prawa zastrzeżone.',
  },
  en: {
    badge: 'Coming soon',
    login: 'Log in',
    register: 'Sign up',
    dashboard: 'Dashboard',
    titleA: 'All your work.',
    titleB: 'One platform',
    lead: 'Tasks, tickets, projects and intelligent document automation.',
    placeholder: 'Your email address',
    cta: 'Sign me up',
    sending: 'One moment…',
    success: "Done! You're on the list. You'll be the first to know when we launch.",
    error: 'Something went wrong. Please try again.',
    invalid: 'Please enter a valid email address.',
    perks: ['Early access', 'No spam'],
    mock: { title: 'My work', tasks: 'Tasks', tickets: 'Tickets', projects: 'Projects', progress: 'Project progress', nav: ['Dashboard', 'Spaces', 'Projects', 'Tasks', 'Tickets', 'Documents'], yourSpaces: 'Your spaces' },
    flowTitle: 'Everything in its place',
    flowLead: 'Every company has its own space. It holds projects, with tasks for internal work and tickets for customers.',
    flow: [
      { name: 'Spaces', text: 'One space per company or office, with its own team and its own details.' },
      { name: 'Projects', text: 'Split the work into projects, with everything on one subject together.' },
      { name: 'Tasks', text: 'Internal tasks with a deadline and an owner, on a clear board.' },
      { name: 'Tickets', text: 'Questions and documents from customers come in as tickets.' },
    ],
    aiTitle: 'From document to draft letter',
    aiLead: 'Upload a letter or photo. The AI reads the details and writes a draft. You check and approve.',
    steps: [
      { name: 'Upload', text: 'A pdf or photo of the document.' },
      { name: 'Read', text: 'Amounts, numbers and dates are recognised.' },
      { name: 'Template', text: 'Choose the type of letter you need.' },
      { name: 'Approve', text: 'A person approves the draft.' },
    ],
    aiNote: 'AI makes a draft; a person approves it.',
    pricing: {
      title: 'Choose your plan',
      lead: 'Try taskovsky free for 14 days. After that, pay monthly or yearly.',
      monthly: 'Monthly',
      yearly: 'Yearly',
      yearlyNote: '2 months free',
      perMonth: 'per month',
      perYear: 'per year',
      vat: 'excl. VAT',
      popular: 'Most popular',
      cta: 'Try free for 14 days',
      spaces: (n) => (n === 1 ? '1 space' : `${n} spaces`),
      docs: (n) => `${n.toLocaleString('en-GB')} AI documents per month`,
      common: ['Unlimited projects, tasks and tickets', 'Letters and contracts with AI', 'Whole team, Polish and Dutch'],
      names: ['Basic', 'Pro', 'Office'],
    },
    promiseTitle: 'Overview, control and teamwork',
    promiseLead: 'Without unnecessary complexity.',
    closing: 'Make work flow',
    closingLead: "Leave your email address. We'll let you know when we start.",
    footer: 'All rights reserved.',
  },
};
