import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { createTemplateSchema } from '@/lib/schemas';
import { unauthorized, badRequest, serverError } from '@/lib/utils/api-errors';

export async function GET() {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    // Get user's org
    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .limit(1)
      .single();

    if (!membership) {
      return badRequest('No organization found');
    }

    // Fetch system templates and org-specific templates
    const { data, error } = await supabase
      .from('templates')
      .select('*, template_sections(id, title, depth, order_index, is_optional)')
      .or(`is_system.eq.true,org_id.eq.${membership.org_id}`)
      .order('created_at', { ascending: false });

    if (error) return serverError(error, "GET templates failed");

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET templates failed");
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    const parsed = createTemplateSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Validation failed', parsed.error.flatten());
    }

    // Get user's org
    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .limit(1)
      .single();

    if (!membership) {
      return badRequest('No organization found');
    }

    const { data, error } = await supabase
      .from('templates')
      .insert({
        org_id: membership.org_id,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        doc_type: parsed.data.doc_type,
        extraction_mode: 'manual',
        style_profile: JSON.parse(JSON.stringify(parsed.data.style_profile ?? {})),
        is_system: false,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) return serverError(error, "POST template failed");

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST template failed");
  }
}
