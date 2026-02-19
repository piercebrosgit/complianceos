import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { unauthorized, notFound, serverError } from "@/lib/utils/api-errors";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ assessmentId: string }> }
) {
  try {
    const { assessmentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data, error } = await supabase
      .from("compliance_assessments")
      .select("*")
      .eq("id", assessmentId)
      .single();

    if (error || !data) {
      return notFound("Assessment");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET compliance assessment detail failed");
  }
}
