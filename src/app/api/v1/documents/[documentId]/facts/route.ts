import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { createFactSchema, updateFactSchema } from '@/lib/schemas';
import { z } from 'zod';

const deleteFactBodySchema = z.object({
  fact_id: z.string().uuid(),
});

const updateFactBodySchema = z.object({
  fact_id: z.string().uuid(),
}).merge(updateFactSchema);

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Verify document exists
    const { data: doc } = await supabase
      .from('documents')
      .select('id')
      .eq('id', documentId)
      .single();

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    const { data, error } = await supabase
      .from('document_facts')
      .select('*')
      .eq('document_id', documentId)
      .order('created_at', { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = createFactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Verify document exists and get org_id
    const { data: doc } = await supabase
      .from('documents')
      .select('id, org_id')
      .eq('id', documentId)
      .single();

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    const { data, error } = await supabase
      .from('document_facts')
      .insert({
        document_id: documentId,
        org_id: doc.org_id,
        key: parsed.data.key,
        value: parsed.data.value,
        data_type: parsed.data.data_type,
        confidence: parsed.data.confidence,
        expose_value_to_model: parsed.data.expose_value_to_model,
        source: parsed.data.source ?? null,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = updateFactBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { fact_id, ...updateFields } = parsed.data;

    // Verify fact exists and belongs to the document
    const { data: existing } = await supabase
      .from('document_facts')
      .select('id')
      .eq('id', fact_id)
      .eq('document_id', documentId)
      .single();

    if (!existing) {
      return NextResponse.json({ error: 'Fact not found' }, { status: 404 });
    }

    const { data, error } = await supabase
      .from('document_facts')
      .update({ ...updateFields, updated_at: new Date().toISOString() })
      .eq('id', fact_id)
      .eq('document_id', documentId)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = deleteFactBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Verify fact exists and belongs to the document
    const { data: existing } = await supabase
      .from('document_facts')
      .select('id')
      .eq('id', parsed.data.fact_id)
      .eq('document_id', documentId)
      .single();

    if (!existing) {
      return NextResponse.json({ error: 'Fact not found' }, { status: 404 });
    }

    const { error } = await supabase
      .from('document_facts')
      .delete()
      .eq('id', parsed.data.fact_id)
      .eq('document_id', documentId);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ data: { id: parsed.data.fact_id, deleted: true } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
