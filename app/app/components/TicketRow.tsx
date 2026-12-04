'use client';

import Link from 'next/link';
import { useWorkspace } from '../lib/store';
import type { Ticket } from '../lib/types';
import { t } from '../lib/i18n';
import { daysLeft, isNew, isUrgent } from '../lib/urgency';
import { StatusPill } from './ui';

/** Eén regel per ticket: klant, onderwerp, labels en termijn. */
export default function TicketRow({ ticket: x, showCustomer = true, showStatus = true }: { ticket: Ticket; showCustomer?: boolean; showStatus?: boolean }) {
  const { customerFor, clientName } = useWorkspace();
  const customer = customerFor(x);
  const d = daysLeft(x);
  return (
    <li className={isUrgent(x) ? 'tk-trow urgent' : 'tk-trow'}>
      <Link href={`/app/tickets/${x.id}`}>
        {showCustomer && (
          <span className="tk-trow-customer">
            {t('Klant')}: {customer?.name ?? t('Nog niet gekoppeld')}
          </span>
        )}
        <strong>{x.subject}</strong>
        {x.clientId && <small>{clientName(x.clientId)}</small>}
      </Link>
      <span className="tk-trow-tags">
        {isNew(x) && <span className="tk-tag new">{t('Nieuw')}</span>}
        {isUrgent(x) && <span className="tk-tag urgent">{t('Urgent')}</span>}
        {d !== null && x.status !== 'afgehandeld' && (
          <span className={d < 0 ? 'tk-due late' : d <= 3 ? 'tk-due soon' : 'tk-due'}>
            {d < 0 ? t('{n} dagen te laat', { n: -d }) : d === 0 ? t('vandaag') : t('nog {n} dagen', { n: d })}
          </span>
        )}
        {showStatus && <StatusPill status={x.status} />}
      </span>
    </li>
  );
}
