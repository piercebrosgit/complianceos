import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";
import * as XLSX from "xlsx";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ questionnaireId: string }> }
) {
  try {
    const { questionnaireId } = await params;
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const { data: questionnaire } = await supabase
      .from("questionnaires")
      .select("*")
      .eq("id", questionnaireId)
      .eq("org_id", membership.org_id)
      .single();

    if (!questionnaire) {
      return notFound("Questionnaire");
    }

    const { data: items } = await supabase
      .from("questionnaire_items")
      .select("*")
      .eq("questionnaire_id", questionnaireId)
      .order("order_index", { ascending: true });

    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") || "csv";

    const exportRows = (items ?? []).map((item) => ({
      "#": item.order_index + 1,
      Category: item.category ?? "",
      Question: item.question,
      Answer: item.answer ?? item.ai_suggested_answer ?? "",
      Status: item.status,
      Confidence: item.confidence ?? "",
      Notes: item.notes ?? "",
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Questionnaire");

    if (format === "xlsx") {
      const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
      return new NextResponse(buf, {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${questionnaire.title}.xlsx"`,
        },
      });
    }

    // CSV default
    const csvContent = XLSX.utils.sheet_to_csv(ws);
    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${questionnaire.title}.csv"`,
      },
    });
  } catch (err) {
    return serverError(err, "GET questionnaire export failed");
  }
}
