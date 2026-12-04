'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useWorkspace } from '../lib/store';
import type { Ticket } from '../lib/types';
import { t } from '../lib/i18n';
import { daysLeft, isNew, isUrgent } from '../lib/urgency';

/** Eén compacte regel: de hele regel is een link; een knop (bijv. Oppakken) staat ernaast. */
export default function QueueRow({ ticket: x, action, lead }: { ticket: Ticket; action?: ReactNode; lead?: ReactNode }) {
  const { customerFor } = useWorkspace();
  const d = daysLeft(x);
  return (
    <li className={isUrgent(x) ? 'tk-qrow urgent' : 'tk-qrow'}>
      {lead}
      <Link href={`/app/tickets/${x.id}`}>
        <span className="tk-trow-customer">{customerFor(x)?.name ?? t('Nog niet gekoppeld')}</span>
        <strong>{x.subject}</strong>
      </Link>
      {isNew(x) && <span className="tk-tag new">{t('Nieuw')}</span>}
      {d !== null && <span className={d < 0 ? 'tk-due late' : d <= 3 ? 'tk-due soon' : 'tk-due'}>{d < 0 ? t('{n} dagen te laat', { n: -d }) : d === 0 ? t('vandaag') : t('nog {n} dagen', { n: d })}</span>}
      {action}
    </li>
  );
}
