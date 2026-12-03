'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useWorkspace } from '../../lib/store';
import type { TemplateKind } from '../../lib/types';
import { t } from '../../lib/i18n';
import DocEditor from '../../components/DocEditor';
import { PageHead } from '../../components/ui';

export default function NieuwDocument() {
  const { space } = useWorkspace();
  const [opts, setOpts] = useState<{ kind: TemplateKind; project?: string; ticket?: string } | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setOpts({ kind: p.get('soort') === 'contract' ? 'contract' : 'brief', project: p.get('project') ?? undefined, ticket: p.get('ticket') ?? undefined });
  }, []);

  if (!opts) return null;
  return (
    <>
      <Link href="/app/documenten" className="tk-back">
        {t('← Documenten')}
      </Link>
      <PageHead title={t(opts.kind === 'brief' ? 'Nieuwe brief' : 'Nieuw contract')} space={space?.name} />
      <DocEditor kind={opts.kind} projectId={opts.project} ticketId={opts.ticket} />
    </>
  );
}
