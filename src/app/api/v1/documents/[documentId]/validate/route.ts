import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import type { ValidationCheck } from "@/types/generation";
import {
  checkNegativeConstraints,
  checkReservedTokens,
  checkCitationIntegrity,
  checkRequiredTerms,
  checkFactIntegrity,
  checkWordCount,
} from "@/lib/validation/checks";
import {
  checkDuplication,
  checkStructure,
  checkSectionLength,
  checkIncompleteContent,
  checkLazyWriting,
  checkCrossReferences,
  checkToneConsistency,
  checkThematicRepetition,
  checkCoherence,
  checkProseQuality,
} from "@/lib/validation/universal-checks";
import { getValidationProfile } from "@/lib/constants/doc-types";
import type { DocTypeId } from "@/lib/constants/doc-types";
import { generateJSON } from "@/lib/ai/gemini";
import {
  CONTINUITY_SYSTEM_PROMPT,
  buildContinuityPrompt,
} from "@/lib/ai/prompts/continuity";

// Which checks are "universal" (work without DSO/facts/outline)
const UNIVERSAL_CHECKS = new Set([
  "negative_constraints",
  "duplication",
  "structure",
  "section_length",
  "incomplete_content",
  "lazy_writing",
  "cross_references",
  "tone_consistency",
  "thematic_repetition",
  "coherence",
  "prose_quality",
]);

// DSO-dependent checks
const DSO_CHECKS = new Set([
  "reserved_tokens",
  "citation_integrity",
  "required_terms",
  "fact_integrity",
  "word_count",
  "continuity",
]);

const ALL_VALID_CHECKS = new Set([...UNIVERSAL_CHECKS, ...DSO_CHECKS]);

interface ValidateRequest {
  checks: string[];
  sectionIds?: string[];
  checkParams?: Record<string, Record<string, string>>;
}

interface SectionData {
  id: string;
  title: string;
  content: string;
  depth: number;
  contract: Record<string, unknown>;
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
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Parse request body
    const body: ValidateRequest = await request.json();
    const { checks, sectionIds, checkParams } = body;

    if (!checks || !Array.isArray(checks) || checks.length === 0) {
      return NextResponse.json(
        { error: "At least one check must be specified" },
        { status: 400 }
      );
    }

    // Validate check names
    const invalidChecks = checks.filter((c) => !ALL_VALID_CHECKS.has(c));
    if (invalidChecks.length > 0) {
      return NextResponse.json(
        { error: `Unknown checks: ${invalidChecks.join(", ")}` },
        { status: 400 }
      );
    }

    // Fetch document
    const { data: document, error: docError } = await supabase
      .from("documents")
      .select("*")
      .eq("id", documentId)
      .single();

    if (docError || !document) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    // Gate DSO-dependent checks for uploaded documents
    const requestedDsoChecks = checks.filter((c) => DSO_CHECKS.has(c));
    if (document.origin === "uploaded" && requestedDsoChecks.length > 0) {
      return NextResponse.json(
        {
          error: `DSO-dependent checks not available for imported documents: ${requestedDsoChecks.join(", ")}`,
        },
        { status: 400 }
      );
    }

    // Fetch sections with active version content
    let sectionsQuery = supabase
      .from("document_sections")
      .select(
        "id, title, depth, order_index, contract, section_versions!fk_active_version(content)"
      )
      .eq("document_id", documentId)
      .order("order_index", { ascending: true });

    if (sectionIds && sectionIds.length > 0) {
      sectionsQuery = sectionsQuery.in("id", sectionIds);
    }

    const { data: rawSections, error: sectionsError } = await sectionsQuery;

    if (sectionsError) {
      logger.error("Validate: sections query failed", {
        documentId,
        message: sectionsError.message,
        code: (sectionsError as { code?: string }).code,
      });
    }

    // If the FK join fails (e.g. null active_version_id), fall back to a
    // separate query that fetches sections and their latest version content.
    let sections: SectionData[];
    if (!rawSections || rawSections.length === 0) {
      // Fallback: fetch sections without FK join
      let fallbackQuery = supabase
        .from("document_sections")
        .select("id, title, depth, order_index, contract, active_version_id")
        .eq("document_id", documentId)
        .order("order_index", { ascending: true });

      if (sectionIds && sectionIds.length > 0) {
        fallbackQuery = fallbackQuery.in("id", sectionIds);
      }

      const { data: fallbackSections } = await fallbackQuery;

      if (!fallbackSections || fallbackSections.length === 0) {
        return NextResponse.json(
          { error: "No sections found" },
          { status: 404 }
        );
      }

      // Fetch content for each section's active version
      const versionIds = fallbackSections
        .map((s) => s.active_version_id)
        .filter(Boolean) as string[];

      const { data: versions } = versionIds.length > 0
        ? await supabase
            .from("section_versions")
            .select("id, content")
            .in("id", versionIds)
        : { data: [] };

      const versionMap = new Map(
        (versions ?? []).map((v) => [v.id, v.content])
      );

      sections = fallbackSections.map((s) => ({
        id: s.id,
        title: s.title,
        content: s.active_version_id
          ? versionMap.get(s.active_version_id) ?? ""
          : "",
        depth: s.depth,
        contract: (s.contract as Record<string, unknown>) ?? {},
      }));
    } else {
      sections = rawSections.map((s) => {
        const version = s.section_versions as unknown as
          | { content: string }
          | null;
        return {
          id: s.id,
          title: s.title,
          content: version?.content ?? "",
          depth: s.depth,
          contract: (s.contract as Record<string, unknown>) ?? {},
        };
      });
    }

    if (sections.length === 0) {
      return NextResponse.json(
        { error: "No sections found" },
        { status: 404 }
      );
    }

    // Fetch DSO & facts if needed
    let facts: Array<{ key: string; value: string; data_type: string }> = [];
    let hiddenFacts: Array<{ key: string; value: string }> = [];
    let dso: Record<string, unknown> | null = null;

    if (requestedDsoChecks.length > 0) {
      const { data: factsData } = await supabase
        .from("document_facts")
        .select("key, value, data_type, expose_value_to_model")
        .eq("document_id", documentId);

      facts = (factsData ?? []).map((f) => ({
        key: f.key,
        value: f.value,
        data_type: f.data_type,
      }));

      hiddenFacts = (factsData ?? [])
        .filter((f) => !f.expose_value_to_model)
        .map((f) => ({ key: f.key, value: f.value }));

      const { data: dsoData } = await supabase
        .from("document_state_objects")
        .select("*")
        .eq("document_id", documentId)
        .single();

      dso = dsoData as Record<string, unknown> | null;
    }

    // Run checks
    const perSectionResults: Array<{
      sectionId: string;
      sectionTitle: string;
      checks: ValidationCheck[];
    }> = [];
    const documentLevelChecks: ValidationCheck[] = [];
    let totalPromptTokens = 0;
    let totalCompletionTokens = 0;

    // Get validation profile for doc-type-aware thresholds
    const profile = getValidationProfile((document.doc_type ?? "custom") as DocTypeId);

    // -- Document-level deterministic checks --
    if (checks.includes("duplication")) {
      documentLevelChecks.push(checkDuplication(sections));
    }

    if (checks.includes("structure")) {
      documentLevelChecks.push(checkStructure(sections));
    }

    if (checks.includes("section_length")) {
      const minWords = parseInt(checkParams?.section_length?.minWords ?? '', 10) || profile.sectionLengthMinWords;
      const maxWords = parseInt(checkParams?.section_length?.maxWords ?? '', 10) || 5000;
      documentLevelChecks.push(checkSectionLength(sections, { minWords, maxWords }));
    }

    if (checks.includes("incomplete_content")) {
      documentLevelChecks.push(checkIncompleteContent(sections));
    }

    if (checks.includes("lazy_writing")) {
      documentLevelChecks.push(checkLazyWriting(sections));
    }

    if (checks.includes("cross_references")) {
      documentLevelChecks.push(checkCrossReferences(sections));
    }

    // Negative constraints: run per-section, then aggregate into a document-level result
    if (checks.includes("negative_constraints")) {
      const allFound: Array<{ sectionId: string; sectionTitle: string; match: string }> = [];
      for (const section of sections) {
        const result = checkNegativeConstraints(section.content);
        if (!result.passed) {
          const found = (result.details as { found?: string[] })?.found ?? [];
          for (const match of found) {
            allFound.push({ sectionId: section.id, sectionTitle: section.title, match });
          }
        }
      }
      documentLevelChecks.push({
        name: "negative_constraints",
        passed: allFound.length === 0,
        severity: allFound.length === 0 ? "info" : "error",
        message:
          allFound.length === 0
            ? "No placeholders, stubs, or refusal patterns found"
            : `${allFound.length} placeholder/stub issue(s) found`,
        details: { found: allFound },
      });
    }

    // -- Per-section deterministic checks --
    for (const section of sections) {
      const sectionChecks: ValidationCheck[] = [];

      // DSO-dependent per-section checks
      if (checks.includes("reserved_tokens")) {
        const validFactKeys = facts.map((f) => f.key);
        sectionChecks.push(checkReservedTokens(section.content, validFactKeys));
      }

      if (checks.includes("citation_integrity")) {
        sectionChecks.push(checkCitationIntegrity(section.content, []));
      }

      if (checks.includes("required_terms")) {
        const requiredTerms =
          (section.contract as { required_terms?: string[] }).required_terms ??
          [];
        sectionChecks.push(
          checkRequiredTerms(section.content, requiredTerms)
        );
      }

      if (checks.includes("fact_integrity")) {
        sectionChecks.push(checkFactIntegrity(section.content, hiddenFacts));
      }

      if (checks.includes("word_count")) {
        const contract = section.contract as {
          min_words?: number;
          max_words?: number;
        };
        sectionChecks.push(
          checkWordCount(section.content, contract.min_words, contract.max_words)
        );
      }

      if (sectionChecks.length > 0) {
        perSectionResults.push({
          sectionId: section.id,
          sectionTitle: section.title,
          checks: sectionChecks,
        });
      }
    }

    // -- LLM checks --
    if (checks.includes("tone_consistency")) {
      try {
        const { check, tokenUsage } = await checkToneConsistency(sections);
        documentLevelChecks.push(check);
        totalPromptTokens += tokenUsage.promptTokens;
        totalCompletionTokens += tokenUsage.completionTokens;
      } catch (err) {
        documentLevelChecks.push({
          name: "tone_consistency",
          passed: false,
          severity: "warning",
          message: `Tone check failed: ${err instanceof Error ? err.message : "Unknown error"}`,
        });
      }
    }

    if (checks.includes("thematic_repetition")) {
      try {
        const { check, tokenUsage } = await checkThematicRepetition(sections);
        documentLevelChecks.push(check);
        totalPromptTokens += tokenUsage.promptTokens;
        totalCompletionTokens += tokenUsage.completionTokens;
      } catch (err) {
        documentLevelChecks.push({
          name: "thematic_repetition",
          passed: false,
          severity: "warning",
          message: `Thematic repetition check failed: ${err instanceof Error ? err.message : "Unknown error"}`,
        });
      }
    }

    if (checks.includes("coherence")) {
      try {
        const { check, tokenUsage } = await checkCoherence(
          document.title ?? "Untitled",
          sections
        );
        documentLevelChecks.push(check);
        totalPromptTokens += tokenUsage.promptTokens;
        totalCompletionTokens += tokenUsage.completionTokens;
      } catch (err) {
        documentLevelChecks.push({
          name: "coherence",
          passed: false,
          severity: "warning",
          message: `Coherence check failed: ${err instanceof Error ? err.message : "Unknown error"}`,
        });
      }
    }

    if (checks.includes("prose_quality")) {
      try {
        const { check, tokenUsage } = await checkProseQuality(sections);
        documentLevelChecks.push(check);
        totalPromptTokens += tokenUsage.promptTokens;
        totalCompletionTokens += tokenUsage.completionTokens;
      } catch (err) {
        documentLevelChecks.push({
          name: "prose_quality",
          passed: false,
          severity: "warning",
          message: `Prose quality check failed: ${err instanceof Error ? err.message : "Unknown error"}`,
        });
      }
    }

    if (checks.includes("continuity") && dso) {
      // Run continuity check per section
      for (const section of sections) {
        try {
          const prompt = buildContinuityPrompt({
            sectionTitle: section.title,
            sectionContent: section.content,
            glossary:
              (dso.glossary as Record<string, string>) ?? {},
            entities:
              (dso.entities as Record<
                string,
                { type: string; properties: Record<string, string> }
              >) ?? {},
            crossReferences:
              (dso.cross_refs as Array<{
                fromSection: string;
                toSection: string;
                reference: string;
              }>) ?? [],
            styleProfile: (dso.style_fingerprint as {
              tone: string;
              formality: number;
              technicalLevel: number;
              voice: string;
            }) ?? { tone: "", formality: 5, technicalLevel: 5, voice: "" },
            facts: facts.map((f) => ({ key: f.key, value: f.value })),
            researchSummary: "",
          });

          const { data, promptTokens, completionTokens } = await generateJSON<{
            passed: boolean;
            issues: Array<{
              type: string;
              severity: "error" | "warning";
              description: string;
              suggestion: string;
            }>;
          }>(prompt, {
            systemInstruction: CONTINUITY_SYSTEM_PROMPT,
            maxOutputTokens: 4096,
            temperature: 0.2,
          });

          totalPromptTokens += promptTokens;
          totalCompletionTokens += completionTokens;

          const continuityCheck: ValidationCheck = {
            name: "continuity",
            passed: data.passed,
            severity: data.issues.some((i) => i.severity === "error")
              ? "error"
              : "warning",
            message: data.passed
              ? "Continuity check passed"
              : `${data.issues.length} continuity issue(s) found`,
            details: { issues: data.issues },
          };

          // Add to the section's results
          const existing = perSectionResults.find(
            (r) => r.sectionId === section.id
          );
          if (existing) {
            existing.checks.push(continuityCheck);
          } else {
            perSectionResults.push({
              sectionId: section.id,
              sectionTitle: section.title,
              checks: [continuityCheck],
            });
          }
        } catch (err) {
          logger.error("Continuity check failed for section", {
            sectionId: section.id,
            error: err instanceof Error ? err.message : "Unknown",
          });
        }
      }
    }

    return NextResponse.json({
      data: {
        results: perSectionResults,
        documentLevel: documentLevelChecks,
        tokenUsage:
          totalPromptTokens > 0
            ? {
                promptTokens: totalPromptTokens,
                completionTokens: totalCompletionTokens,
              }
            : undefined,
      },
    });
  } catch (err) {
    logger.error("Validate document failed", {
      error: err instanceof Error ? err.message : "Unknown error",
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
