import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import { unauthorized, serverError } from "@/lib/utils/api-errors";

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
      .from("contract_comparisons")
      .select(
        "*, profiles!contract_comparisons_created_by_fkey(id, display_name)"
      )
      .eq("contract_id", contractId)
      .order("created_at", { ascending: false });

    if (error) {
      logger.error("GET contract comparisons failed", {
        contractId,
        message: error.message,
      });
      return serverError(error, "GET contract comparisons failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET comparisons failed");
  }
}
