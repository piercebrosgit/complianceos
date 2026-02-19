import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";
import * as XLSX from "xlsx";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const title = (formData.get("title") as string) || "Imported Questionnaire";
    const senderName = formData.get("sender_name") as string | null;
    const dueDate = formData.get("due_date") as string | null;

    if (!file) {
      return badRequest("No file provided");
    }

    const fileName = file.name.toLowerCase();
    const isXlsx = fileName.endsWith(".xlsx") || fileName.endsWith(".xls");
    const isCsv = fileName.endsWith(".csv");
    if (!isXlsx && !isCsv) {
      return badRequest("File must be CSV or XLSX");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);

    if (rows.length === 0) {
      return badRequest("File contains no data rows");
    }

    // Try to find the question column
    const headers = Object.keys(rows[0]);
    const questionCol = headers.find((h) =>
      /question/i.test(h)
    ) || headers[0];
    const categoryCol = headers.find((h) => /category|section|group|topic/i.test(h));

    // Create questionnaire
    const { data: questionnaire, error: qError } = await supabase
      .from("questionnaires")
      .insert({
        org_id: membership.org_id,
        title,
        source_type: isXlsx ? "xlsx" : "csv",
        sender_name: senderName,
        due_date: dueDate,
        total_items: rows.length,
        created_by: user.id,
      })
      .select()
      .single();

    if (qError || !questionnaire) {
      logger.error("Create questionnaire failed", { error: qError?.message });
      return serverError(qError ?? new Error("Failed to create questionnaire"), "Create questionnaire failed");
    }

    // Create items
    const items = rows.map((row, idx) => ({
      questionnaire_id: questionnaire.id,
      order_index: idx,
      question: String(row[questionCol] || "").trim(),
      category: categoryCol ? String(row[categoryCol] || "").trim() || null : null,
    })).filter((item) => item.question.length > 0);

    if (items.length > 0) {
      const { error: iError } = await supabase
        .from("questionnaire_items")
        .insert(items);

      if (iError) {
        logger.error("Create questionnaire items failed", { error: iError.message });
      }

      // Update total_items to actual valid count
      await supabase
        .from("questionnaires")
        .update({ total_items: items.length })
        .eq("id", questionnaire.id);
    }

    return NextResponse.json({ data: { ...questionnaire, total_items: items.length } }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST questionnaire import failed");
  }
}
