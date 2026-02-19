import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";
import { createContractClauseSchema } from "@/lib/schemas";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ contractId: string }> }
) {
  try {
    const { contractId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data, error } = await supabase
      .from("contract_clauses")
      .select(
        "*, profiles!contract_clauses_proposed_by_fkey(id, display_name)"
      )
      .eq("contract_id", contractId)
      .order("clause_type", { ascending: true });

    if (error) {
      logger.error("GET contract clauses failed", {
        contractId,
        message: error.message,
      });
      return serverError(error, "GET contract clauses failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET clauses failed");
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ contractId: string }> }
) {
  try {
    const { contractId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const rawBody = await request.json();
    const parsed = createContractClauseSchema.safeParse(rawBody);
    if (!parsed.success) {
      return badRequest('Validation failed', parsed.error.flatten());
    }
    const body = parsed.data;

    const { data, error } = await supabase
      .from("contract_clauses")
      .insert({
        contract_id: contractId,
        clause_type: body.clause_type,
        original_text: body.original_text,
        proposed_text: body.proposed_text ?? null,
        status: body.status,
        risk_level: body.risk_level,
        notes: body.notes ?? null,
        proposed_by: body.proposed_text ? user.id : null,
      })
      .select()
      .single();

    if (error) {
      logger.error("POST clause failed", {
        contractId,
        message: error.message,
      });
      return serverError(error, "POST clause failed");
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST clause failed");
  }
}
