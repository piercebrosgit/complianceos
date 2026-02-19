'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/utils/api-client';
import type { Policy, PolicyDocument } from '@/types/policy';

interface UsePolicyForDocumentResult {
  policy: Policy | null;
  policyDocs: PolicyDocument[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

/**
 * Finds the parent policy for a given document ID.
 * Fetches all policies then checks each one's documents for a match.
 */
export function usePolicyForDocument(documentId: string): UsePolicyForDocumentResult {
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [policyDocs, setPolicyDocs] = useState<PolicyDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPolicyForDocument = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data: policies, error: policiesErr } = await api.get<Policy[]>('/policies');
    if (policiesErr || !policies) {
      setError(policiesErr ?? 'Failed to load policies');
      setLoading(false);
      return;
    }

    for (const p of policies) {
      const { data: docs } = await api.get<PolicyDocument[]>(`/policies/${p.id}/documents`);
      if (docs && docs.some((d) => d.document_id === documentId)) {
        setPolicy(p);
        setPolicyDocs(docs);
        setLoading(false);
        return;
      }
    }

    setPolicy(null);
    setPolicyDocs([]);
    setLoading(false);
  }, [documentId]);

  useEffect(() => {
    const controller = new AbortController();

    const run = async () => {
      setLoading(true);
      setError(null);

      const { data: policies, error: policiesErr } = await api.get<Policy[]>(
        '/policies',
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;

      if (policiesErr || !policies) {
        setError(policiesErr ?? 'Failed to load policies');
        setLoading(false);
        return;
      }

      for (const p of policies) {
        const { data: docs } = await api.get<PolicyDocument[]>(
          `/policies/${p.id}/documents`,
          { signal: controller.signal }
        );
        if (controller.signal.aborted) return;

        if (docs && docs.some((d) => d.document_id === documentId)) {
          setPolicy(p);
          setPolicyDocs(docs);
          setLoading(false);
          return;
        }
      }

      setPolicy(null);
      setPolicyDocs([]);
      setLoading(false);
    };

    run();
    return () => { controller.abort(); };
  }, [fetchPolicyForDocument, documentId]);

  return { policy, policyDocs, loading, error, refresh: fetchPolicyForDocument };
}
