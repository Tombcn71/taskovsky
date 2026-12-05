'use client';

import { useEffect, useRef, useState } from 'react';

interface Speech {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechCtor = new () => Speech;
const ctor = () => {
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

/** Spraak naar tekst in de browser (Chrome, Safari). Elke afgeronde zin komt bij onText binnen. */
export function useSpeech(onText: (text: string) => void, onError: () => void) {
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
    r.lang = 'nl-NL';
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      let text = '';
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) text += e.results[i][0].transcript;
      if (text.trim()) handlers.current.onText(text.trim());
    };
    r.onend = () => setListening(false);
    r.onerror = () => {
      setListening(false);
      handlers.current.onError();
    };
    rec.current = r;
    r.start();
    setListening(true);
  };
  return { listening, canSpeak, toggle, stop };
}
