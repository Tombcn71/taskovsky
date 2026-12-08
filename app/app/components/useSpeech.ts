'use client';

import { useEffect, useRef, useState } from 'react';
import { dateLocale, t } from '../lib/i18n';

interface Speech {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechCtor = new () => Speech;
const ctor = () => {
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

/** Spraak naar tekst in de browser (Chrome, Safari). Elke afgeronde zin komt bij onText binnen. */
export function useSpeech(onText: (text: string) => void, onError: (message: string) => void) {
  const [interim, setInterim] = useState('');
  const [listening, setListening] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const rec = useRef<Speech | null>(null);
  const handlers = useRef({ onText, onError });
  handlers.current = { onText, onError };

  useEffect(() => {
    setCanSpeak(Boolean(ctor()));
    return () => rec.current?.stop();
  }, []);

  const stop = () => rec.current?.stop();
  const toggle = () => {
    if (listening) return stop();
    const C = ctor();
    if (!C) return;
    const r = new C();
    // luisteren in de taal van de app (Pools of Nederlands)
    r.lang = dateLocale();
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let text = '';
      let live = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) text += e.results[i][0].transcript;
        else live += e.results[i][0].transcript;
      }
      setInterim(live);
      if (text.trim()) handlers.current.onText(text.trim());
    };
    r.onend = () => {
      setListening(false);
      setInterim('');
    };
    r.onerror = (e) => {
      setListening(false);
      if (e.error === 'aborted') return;
      handlers.current.onError(
        e.error === 'not-allowed' || e.error === 'service-not-allowed'
          ? t('De microfoon is geblokkeerd. Klik op het slotje naast het adres en sta de microfoon toe.')
          : e.error === 'no-speech'
            ? t('Ik hoorde niets. Controleer of de juiste microfoon is gekozen en probeer het opnieuw.')
            : e.error === 'audio-capture'
              ? t('Er is geen microfoon gevonden.')
              : t('Inspreken lukte niet ({code}). Gebruik Chrome of Safari en controleer de internetverbinding.', { code: e.error ?? '?' }),
      );
    };
    rec.current = r;
    r.start();
    setListening(true);
  };
  return { listening, canSpeak, toggle, stop, interim };
}
