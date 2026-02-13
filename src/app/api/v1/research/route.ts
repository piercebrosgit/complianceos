import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { researchSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";

interface TavilySearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
  published_date?: string;
}

interface TavilyResponse {
  query: string;
  results: TavilySearchResult[];
  answer?: string;
  response_time?: number;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    logger.info("Research POST: request received", { body });

    const parsed = researchSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn("Research POST: validation failed", {
        received: body,
        details: parsed.error.flatten(),
      });
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { query, document_id, max_results } = parsed.data;

    // Verify document exists
    const { data: doc } = await supabase
      .from("documents")
      .select("id, org_id")
      .eq("id", document_id)
      .single();

    if (!doc) {
      logger.warn("Research POST: document not found", { document_id });
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    // Get user's org membership
    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership) {
      logger.warn("Research POST: no organization found", { userId: user.id });
      return NextResponse.json(
        { error: "No organization found" },
        { status: 400 }
      );
    }

    // Try to get Tavily API key from user settings first, then fall back to env var
    let tavilyApiKey = process.env.TAVILY_API_KEY;

    const { data: settings } = await supabase
      .from("user_settings")
      .select("tavily_api_key_encrypted")
      .eq("user_id", user.id)
      .eq("org_id", membership.org_id)
      .single();

    if (settings?.tavily_api_key_encrypted) {
      tavilyApiKey = settings.tavily_api_key_encrypted;
    }

    if (!tavilyApiKey) {
      logger.warn("Research POST: Tavily API key not configured", {
        userId: user.id,
        orgId: membership.org_id,
      });
      return NextResponse.json(
        {
          error:
            "Tavily API key not configured. Please add it in your settings or contact your administrator.",
        },
        { status: 400 }
      );
    }

    // Call Tavily Search API
    const tavilyResponse = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        api_key: tavilyApiKey,
        query,
        max_results,
        include_answer: true,
        search_depth: "advanced",
      }),
    });

    if (!tavilyResponse.ok) {
      const errorText = await tavilyResponse.text();
      logger.error("Research POST: Tavily API error", {
        status: tavilyResponse.status,
        errorText,
        query,
      });
      return NextResponse.json(
        { error: `Tavily API error: ${tavilyResponse.status} - ${errorText}` },
        { status: 502 }
      );
    }

    const tavilyData: TavilyResponse = await tavilyResponse.json();

    // Log usage (consistent model_id prefix for dashboard aggregation)
    await supabase.from("usage_logs").insert({
      org_id: membership.org_id,
      user_id: user.id,
      model_id: "tavily:search",
      prompt_tokens: 0,
      completion_tokens: tavilyData.results.length,
      operation: "web_research",
    });

    logger.info("Research POST: research completed", {
      query,
      document_id,
      resultsCount: tavilyData.results.length,
    });

    return NextResponse.json({
      data: {
        query: tavilyData.query,
        answer: tavilyData.answer ?? null,
        results: tavilyData.results.map((result) => ({
          title: result.title,
          url: result.url,
          content: result.content,
          score: result.score,
          published_date: result.published_date ?? null,
        })),
        response_time: tavilyData.response_time ?? null,
      },
    });
  } catch (err) {
    logger.error("Research POST: unexpected error", {
      message: err instanceof Error ? err.message : "Unknown error",
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
