'use client';

import { useWorkspace } from '../lib/store';
import { t } from '../lib/i18n';

/** Eerst de klant, dan (optioneel) een project van die klant. */
export default function CustomerPicker({
  customerId,
  clientId,
  onChange,
  required = true,
  allowInternal = false,
}: {
  customerId?: string;
  clientId?: string;
  onChange: (v: { customerId?: string; clientId: string }) => void;
  required?: boolean;
  allowInternal?: boolean;
}) {
  const { ws } = useWorkspace();
  const projects = ws.clients.filter((p) => (customerId ? p.customerId === customerId : !p.customerId));
  return (
    <div className="tk-grid-2">
      <label>
        {t('Klant')}
        <select value={customerId ?? ''} onChange={(e) => onChange({ customerId: e.target.value || undefined, clientId: '' })} required={required && !allowInternal}>
          <option value="">{allowInternal ? t('— Intern (geen klant) —') : t('— Kies een klant —')}</option>
          {ws.customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('Project (optioneel)')}
        <select value={clientId ?? ''} onChange={(e) => onChange({ customerId, clientId: e.target.value })} disabled={!projects.length}>
          <option value="">{projects.length ? t('— Geen project —') : t('Geen projecten')}</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
