'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useWorkspace } from '../../lib/store';
import type { TemplateKind } from '../../lib/types';
import { t } from '../../lib/i18n';
import DocEditor from '../../components/DocEditor';
import FieldDocEditor from '../../components/FieldDocEditor';
import { PageHead } from '../../components/ui';

export default function NieuwDocument() {
  const { space } = useWorkspace();
  const [opts, setOpts] = useState<{ kind: TemplateKind; project?: string; ticket?: string } | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const soort = p.get('soort');
    setOpts({ kind: soort === 'contract' ? 'contract' : soort === 'sjabloon' ? 'sjabloon' : 'brief', project: p.get('project') ?? undefined, ticket: p.get('ticket') ?? undefined });
  }, []);

  if (!opts) return null;
  return (
    <>
      <Link href="/app/documenten" className="tk-back">
        {t('← Documenten')}
      </Link>
      <PageHead title={t(opts.kind === 'brief' ? 'Nieuwe brief' : opts.kind === 'sjabloon' ? 'Document uit sjabloon' : 'Nieuw contract')} space={space?.name} />
      {opts.kind === 'sjabloon' ? <FieldDocEditor projectId={opts.project} ticketId={opts.ticket} /> : <DocEditor kind={opts.kind} projectId={opts.project} ticketId={opts.ticket} />}
    </>
  );
}
