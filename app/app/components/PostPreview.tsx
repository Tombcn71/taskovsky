'use client';

import { useEffect, useState } from 'react';
import type { PostItem } from '../lib/types';
import { t } from '../lib/i18n';

/** Het origineel van een brief naast de gegevens: pdf of afbeelding, uit Blob of uit de gegevens zelf. */
export default function PostPreview({ item }: { item: Pick<PostItem, 'file' | 'blobPath'> & { text?: string } }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const viewable = item.file.mediaType === 'application/pdf' || item.file.mediaType.startsWith('image/');

  useEffect(() => {
    if (!viewable) return;
    let made = '';
    let gone = false;
    setUrl('');
    setFailed(false);
    (async () => {
      try {
        let blob: Blob;
        if (item.blobPath) {
          const res = await fetch(`/api/files?path=${encodeURIComponent(item.blobPath)}&name=${encodeURIComponent(item.file.name)}`);
          if (!res.ok) throw new Error();
          blob = await res.blob();
        } else {
          const bytes = Uint8Array.from(atob(item.file.data), (c) => c.charCodeAt(0));
          blob = new Blob([bytes], { type: item.file.mediaType });
        }
        made = URL.createObjectURL(blob);
        if (!gone) setUrl(made);
      } catch {
        if (!gone) setFailed(true);
      }
    })();
    return () => {
      gone = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [viewable, item.blobPath, item.file.data, item.file.mediaType, item.file.name]);

  if (!viewable) return <pre className="tk-post-text">{item.text || t('Van dit bestand is geen voorbeeld. Open het origineel om het te bekijken.')}</pre>;
  if (failed) return <p className="tk-muted">{t('Het bestand kon niet worden geopend.')}</p>;
  if (!url) return <p className="tk-muted">{t('Laden…')}</p>;
  // Chrome op Android kan een pdf niet in de pagina tonen: dan een knop die hem in de pdf-lezer opent
  if (item.file.mediaType === 'application/pdf' && navigator.pdfViewerEnabled === false)
    return (
      <p className="tk-pdf-open">
        <a className="tk-btn primary" href={url} target="_blank" rel="noreferrer" download={item.file.name}>
          {t('Openen')}
        </a>
      </p>
    );
  return item.file.mediaType === 'application/pdf' ? (
    <iframe className="tk-post-doc" src={url} title={item.file.name} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="tk-post-doc tk-post-img" src={url} alt={item.file.name} />
  );
}
