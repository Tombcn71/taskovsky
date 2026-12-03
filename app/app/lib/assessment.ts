import type { Assessment } from './types';

/** Velden van een aanslag die de AI uitleest (en die je kunt aanpassen). */
export const FIELDS: { key: keyof Assessment; label: string }[] = [
  { key: 'aanslagnummer', label: 'Aanslagnummer' },
  { key: 'belastingsoort', label: 'Belastingsoort' },
  { key: 'belastingjaar', label: 'Belastingjaar' },
  { key: 'bedrag', label: 'Bedrag' },
  { key: 'dagtekening', label: 'Dagtekening' },
  { key: 'uiterste_betaaldatum', label: 'Uiterste betaaldatum' },
  { key: 'naam_op_aanslag', label: 'Naam op aanslag' },
  { key: 'adres_op_aanslag', label: 'Adres op aanslag' },
  { key: 'postcode_plaats_op_aanslag', label: 'Postcode en plaats' },
  { key: 'antwoordadres', label: 'Antwoordadres Belastingdienst' },
  { key: 'uiterste_bezwaardatum', label: 'Uiterste bezwaardatum' },
];

export const EMPTY: Assessment = {
  aanslagnummer: '',
  belastingsoort: '',
  belastingjaar: '',
  bedrag: '',
  dagtekening: '',
  uiterste_betaaldatum: '',
  naam_op_aanslag: '',
  adres_op_aanslag: '',
  postcode_plaats_op_aanslag: '',
  antwoordadres: '',
  uiterste_bezwaardatum: '',
};
