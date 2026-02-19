import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { generatePolicyContentSchema } from '@/lib/schemas';
import { getFilteredSections } from '@/lib/constants/policy-templates';
import { inngest } from '@/inngest/client';
import { logger } from '@/lib/utils/logger';
import { unauthorized, notFound, badRequest, serverError } from '@/lib/utils/api-errors';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ policyId: string }> }
) {
  try {
    const { policyId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    // Parse optional body
    let body: Record<string, unknown> = {};
    try {
      body = await request.json();
    } catch {
      // Body is optional; default values will be used
    }

    const parsed = generatePolicyContentSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Validation failed', parsed.error.flatten());
    }

    const { document_role } = parsed.data;

    // Org-scoped auth
    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id, role')
      .eq('user_id', user.id)
      .limit(1)
      .single();

    if (!membership) {
      return badRequest('No organization found');
    }

    // Load policy and verify org ownership
    const { data: policy, error: policyError } = await supabase
      .from('policies')
      .select('*')
      .eq('id', policyId)
      .eq('org_id', membership.org_id)
      .single();

    if (policyError || !policy) {
      return notFound('Policy');
    }

    const frameworks = (policy.compliance_frameworks as string[]) ?? [];
    const templateSections = getFilteredSections(policy.domain, frameworks);

    if (templateSections.length === 0) {
      return badRequest('No template sections found for this domain');
    }

    // Use admin client for writes
    const admin = createAdminClient();

    // Create document
    const { data: document, error: docError } = await admin
      .from('documents')
      .insert({
        title: policy.title,
        doc_type: 'policy',
        status: 'draft',
        org_id: membership.org_id,
        created_by: user.id,
      })
      .select()
      .single();

    if (docError || !document) {
      return serverError(docError ?? new Error('Failed to create document'), 'Failed to create document for policy generation');
    }

    // Create document sections from template
    const sectionRows = templateSections.map((section, index) => ({
      document_id: document.id,
      org_id: membership.org_id,
      title: section.title,
      depth: section.depth,
      order_index: index,
      contract: {
        purpose: section.prompt,
        min_words: section.minWords,
        max_words: section.maxWords,
        required_terms: [],
      },
    }));

    const { error: sectionsError } = await admin
      .from('document_sections')
      .insert(sectionRows);

    if (sectionsError) {
      return serverError(sectionsError, 'Failed to create document sections');
    }

    // Create empty document_state_objects row
    await admin.from('document_state_objects').insert({
      document_id: document.id,
      org_id: membership.org_id,
      glossary: {},
      entities: {},
      style_profile: {
        tone: 'professional',
        formality: 9,
        technicalLevel: 7,
        voice: 'authoritative',
      },
      chapter_summaries: [],
      topics_covered: [],
    });

    // Link policy to document via policy_documents
    const { error: linkError } = await admin
      .from('policy_documents')
      .insert({
        policy_id: policyId,
        document_id: document.id,
        document_role: document_role,
        order_index: 0,
        is_required: true,
      });

    if (linkError) {
      return serverError(linkError, 'Failed to link policy to document');
    }

    // Fire Inngest event
    await inngest.send({
      name: 'policy/content.generate',
      data: {
        documentId: document.id,
        policyId,
        orgId: membership.org_id,
        userId: user.id,
      },
    });

    logger.info('Policy content generation started', {
      policyId,
      documentId: document.id,
      domain: policy.domain,
      sectionCount: templateSections.length,
    });

    return NextResponse.json(
      {
        documentId: document.id,
        message: 'Generation started',
      },
      { status: 201 }
    );
  } catch (err) {
    return serverError(err, 'POST policy generate failed');
  }
}
