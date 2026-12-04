'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useWorkspace } from '../../lib/store';
import { t } from '../../lib/i18n';
import DocEditor from '../../components/DocEditor';
import FieldDocEditor from '../../components/FieldDocEditor';
import { PageHead } from '../../components/ui';

export default function DocumentDetail() {
  const { id } = useParams<{ id: string }>();
  const { ws, space } = useWorkspace();
  const doc = ws.docs.find((d) => d.id === id);
  const name = ws.templates.find((x) => x.id === doc?.templateId)?.name ?? t('Document');
  return (
    <>
      <Link href="/app/documenten" className="tk-back">
        {t('← Documenten')}
      </Link>
      <PageHead title={name} space={space?.name} />
      {doc?.kind === 'sjabloon' ? <FieldDocEditor key={id} docId={id} /> : <DocEditor key={id} docId={id} />}
    </>
  );
}
