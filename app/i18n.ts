export type Lang = 'pl' | 'nl' | 'en';

export const LANGS: { code: Lang; label: string; short: string }[] = [
  { code: 'pl', label: 'Polski', short: 'PL' },
  { code: 'nl', label: 'Nederlands', short: 'NL' },
  { code: 'en', label: 'English', short: 'EN' },
];

/** De app zelf is (nog) alleen in het Pools en Nederlands beschikbaar. */
export const APP_LANGS = LANGS.filter((l) => l.code !== 'en');
