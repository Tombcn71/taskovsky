'use client';

import type { PostItem } from '../lib/types';
import { useToast } from './feedback';
import FileLink from './FileLink';
import { t } from '../lib/i18n';

/** Het origineel van een brief openen: uit Vercel Blob, of (oudere brieven en lokaal) uit de gegevens zelf. */
export default function PostFileLink({ item, label }: { item: Pick<PostItem, 'file' | 'blobPath'>; label?: string }) {
  const toast = useToast();
  if (!item.blobPath) return <FileLink file={item.file} label={label} />;
  async function open() {
    try {
      const res = await fetch(`/api/files?path=${encodeURIComponent(item.blobPath!)}&name=${encodeURIComponent(item.file.name)}`);
      if (!res.ok) throw new Error();
      const url = URL.createObjectURL(await res.blob());
      if (item.file.mediaType === 'application/pdf' || item.file.mediaType.startsWith('image/')) window.open(url, '_blank');
      else {
        const a = document.createElement('a');
        a.href = url;
        a.download = item.file.name;
        a.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      toast(t('Het bestand kon niet worden geopend.'), 'error');
    }
  }
  return (
    <button type="button" className="tk-btn" onClick={open}>
      {label ?? t('Downloaden')}
    </button>
  );
}
