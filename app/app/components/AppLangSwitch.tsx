'use client';

import LangSwitch from '@/app/components/LangSwitch';
import { APP_LANGS } from '@/app/i18n';
import { useLang } from '../lib/i18n';

export default function AppLangSwitch() {
  const { lang, setLang } = useLang();
  return <LangSwitch lang={lang} onChange={setLang} langs={APP_LANGS} />;
}
