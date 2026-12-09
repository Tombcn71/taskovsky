'use client';

import DropZone from './DropZone';
import { useToast } from './feedback';
import { t } from '../lib/i18n';

/** Eén uploadveld met een icoon: erop klikken of er een bestand in slepen. Geen aparte knop. */
export default function UploadField({
  onFiles,
  accept,
  multiple = false,
  busy = false,
  label,
  hint,
  fileName,
  compact = false,
  camera = false,
  className = '',
}: {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  busy?: boolean;
  label?: string;
  hint?: string;
  /** Naam van het gekozen bestand, als er al een is. */
  fileName?: string;
  compact?: boolean;
  /** Op de telefoon een knop die direct de camera opent. */
  camera?: boolean;
  className?: string;
}) {
  const toast = useToast();
  return (
    <DropZone
      className={`tk-bigdrop${compact ? ' compact' : ''} ${className}`}
      accept={accept}
      multiple={multiple}
      onFiles={onFiles}
      onReject={(files) => toast(t('{name}: dit bestandstype kan niet worden gelezen. Sla het op als pdf (in Pages: Bestand, Exporteer naar, PDF) of maak er een foto van.', { name: files[0].name }), 'error')}
    >
      <label>
        <svg viewBox="0 0 24 24" width={compact ? 26 : 36} height={compact ? 26 : 36} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
        </svg>
        <strong className="tk-bigdrop-idle">{busy ? t('Bezig met lezen…') : (label ?? t('Sleep een bestand hierheen of klik om te kiezen'))}</strong>
        {camera && <strong className="tk-bigdrop-phone">{busy ? t('Bezig met lezen…') : t('Of kies een bestand')}</strong>}
        <strong className="tk-bigdrop-over">{t('Laat los om toe te voegen')}</strong>
        {fileName && <span className="tk-bigdrop-file">📄 {fileName}</span>}
        {hint && <small className="tk-muted">{hint}</small>}
        <input
          type="file"
          className="tk-sr-only"
          accept={accept}
          multiple={multiple}
          disabled={busy}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = '';
            if (files.length) onFiles(files);
          }}
        />
      </label>
      {camera && (
        <label className="tk-btn primary tk-camera tk-phone-only">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z" />
          </svg>
          {t('Foto maken')}
          <input
            type="file"
            className="tk-sr-only"
            accept="image/*"
            capture="environment"
            disabled={busy}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = '';
              if (files.length) onFiles(files);
            }}
          />
        </label>
      )}
    </DropZone>
  );
}
