'use client';

import { useState, type ReactNode } from 'react';
import { t } from '../lib/i18n';

const accepts = (accept: string | undefined, f: File) =>
  !accept ||
  accept.split(',').some((a) => {
    const x = a.trim();
    return x === f.type || (x.endsWith('/*') && f.type.startsWith(x.slice(0, -1)));
  });

/** Maakt van een plek met een bestandsknop ook een plek om een bestand naartoe te slepen. */
export default function DropZone({ onFiles, onReject, accept, multiple = false, hint = false, className = '', children }: { onFiles: (files: File[]) => void; onReject?: (files: File[]) => void; accept?: string; multiple?: boolean; hint?: boolean; className?: string; children: ReactNode }) {
  const [over, setOver] = useState(false);
  return (
    <div
      className={`tk-dropzone ${over ? 'over' : ''} ${className}`}
      onDragEnter={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const all = Array.from(e.dataTransfer.files);
        const files = all.filter((f) => accepts(accept, f));
        const rejected = all.filter((f) => !accepts(accept, f));
        if (rejected.length) onReject?.(rejected);
        if (files.length) onFiles(multiple ? files : files.slice(0, 1));
      }}
    >
      {children}
      {hint && <small className="tk-dropzone-hint">{t('Of sleep een bestand hierheen.')}</small>}
    </div>
  );
}
