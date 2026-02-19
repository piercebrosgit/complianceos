import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';
import { tavilySearch } from '@/lib/ai/tavily';
import { generateJSON } from '@/lib/ai/gemini';

interface DetectedUpdate {
  title: string;
  summary: string;
  source_url: string | null;
  update_type: 'new' | 'amendment' | 'repeal' | 'guidance' | 'enforcement';
  severity: 'critical' | 'high' | 'medium' | 'low' | 'informational';
  affected_requirements: string[];
}

export const syncStandards = inngest.createFunction(
  {
    id: 'sync-standards',
    name: 'Sync Standards Knowledgebase',
    retries: 1,
  },
  [{ cron: '0 4 * * 0' }, { event: 'knowledgebase/standards.sync' }],
  async ({ step }) => {
    const supabase = createAdminClient();

    // Step 1: Fetch all standards
    const standards = await step.run('fetch-standards', async () => {
      const { data } = await supabase
        .from('standards')
        .select('id, name, short_code, framework, version')
        .order('name');
      return data ?? [];
    });

    let updatesFound = 0;

    // Step 2: For each standard, search for recent updates
    for (const std of standards) {
      const searchResults = await step.run(`tavily-search-${std.short_code}`, async () => {
        const query = `${std.framework} ${std.name} standard update new version 2025 2026`;
        return tavilySearch(query, {
          maxResults: 3,
          searchDepth: 'basic',
        });
      });

      if (searchResults.results.length === 0) {
        await step.run(`update-checked-${std.short_code}`, async () => {
          await supabase
            .from('standards')
            .update({ last_checked_at: new Date().toISOString() })
            .eq('id', std.id);
        });
        continue;
      }

      // Step 3: Use Gemini to extract structured updates
      const updates = await step.run(`gemini-extract-${std.short_code}`, async () => {
        const searchContent = searchResults.results
          .map((r) => `[${r.title}](${r.url})\n${r.content}`)
          .join('\n\n');

        const prompt = `Analyze these search results about "${std.name}" (${std.framework} ${std.version}).
Identify any real standard updates, new versions, or guidance changes that occurred in 2025 or 2026.

Search results:
${searchContent}

Return a JSON array of updates found (empty array if no real updates). Each update:
{
  "title": "Short title of the update",
  "summary": "1-2 sentence summary",
  "source_url": "URL of the source or null",
  "update_type": "new" | "amendment" | "repeal" | "guidance" | "enforcement",
  "severity": "critical" | "high" | "medium" | "low" | "informational",
  "affected_requirements": ["brief descriptions of affected controls"]
}

Only include genuine standard changes, not news articles or opinion pieces.`;

        const { data } = await generateJSON<DetectedUpdate[]>(prompt, {
          temperature: 0.2,
          maxOutputTokens: 4096,
        });

        return Array.isArray(data) ? data : [];
      });

      // Step 4: Save updates
      await step.run(`save-updates-${std.short_code}`, async () => {
        for (const update of updates) {
          const { data: existing } = await supabase
            .from('regulation_updates')
            .select('id')
            .eq('standard_id', std.id)
            .eq('title', update.title)
            .limit(1);

          if (existing && existing.length > 0) continue;

          const { data: inserted } = await supabase
            .from('regulation_updates')
            .insert({
              standard_id: std.id,
              update_type: update.update_type,
              title: update.title,
              summary: update.summary,
              source_url: update.source_url,
              affected_requirements: update.affected_requirements,
              severity: update.severity,
              detected_by: 'sync-standards',
            })
            .select('id')
            .single();

          if (inserted) {
            updatesFound++;

            const { data: affectedOrgs } = await supabase
              .from('policies')
              .select('org_id')
              .overlaps('compliance_frameworks', [std.short_code]);

            const orgIds = [...new Set((affectedOrgs ?? []).map((p) => p.org_id))];
            if (orgIds.length > 0) {
              await inngest.send({
                name: 'knowledgebase/suggest-updates',
                data: { regulationUpdateId: inserted.id, orgIds },
              });
            }
          }
        }

        await supabase
          .from('standards')
          .update({ last_checked_at: new Date().toISOString() })
          .eq('id', std.id);
      });
    }

    return { success: true, standardsChecked: standards.length, updatesFound };
  }
);
