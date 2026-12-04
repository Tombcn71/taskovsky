'use client';

import type { Attachment } from '../lib/types';
import { t } from '../lib/i18n';

/** Bijlage openen of downloaden (bestanden staan voorlopig als tekst in de database). */
export default function FileLink({ file, label }: { file: Attachment; label?: string }) {
  function open() {
    const bytes = Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: file.mediaType }));
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  return (
    <button type="button" className="tk-btn" onClick={open}>
      {label ?? t('Downloaden')}
    </button>
  );
}
