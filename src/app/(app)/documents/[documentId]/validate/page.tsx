import { use } from 'react';
import { redirect } from 'next/navigation';

export default function ValidatePage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = use(params);
  redirect(`/editor?doc=${documentId}&validate=true`);
}
