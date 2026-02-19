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

export const syncRegulations = inngest.createFunction(
  {
    id: 'sync-regulations',
    name: 'Sync Regulations Knowledgebase',
    retries: 1,
  },
  [{ cron: '0 3 * * 0' }, { event: 'knowledgebase/regulations.sync' }],
  async ({ step }) => {
    const supabase = createAdminClient();

    // Step 1: Fetch all regulations
    const regulations = await step.run('fetch-regulations', async () => {
      const { data } = await supabase
        .from('regulations')
        .select('id, name, short_code, jurisdiction, jurisdiction_type')
        .order('name');
      return data ?? [];
    });

    let updatesFound = 0;

    // Step 2: For each regulation, search for recent updates
    for (const reg of regulations) {
      const searchResults = await step.run(`tavily-search-${reg.short_code}`, async () => {
        const query = `${reg.name} ${reg.short_code} regulation update amendment 2025 2026`;
        return tavilySearch(query, {
          maxResults: 3,
          searchDepth: 'basic',
          includeDomains: ['congress.gov', 'federalregister.gov', 'law.cornell.edu', 'govinfo.gov'],
        });
      });

      if (searchResults.results.length === 0) {
        await step.run(`update-checked-${reg.short_code}`, async () => {
          await supabase
            .from('regulations')
            .update({ last_checked_at: new Date().toISOString() })
            .eq('id', reg.id);
        });
        continue;
      }

      // Step 3: Use Gemini to extract structured updates
      const updates = await step.run(`gemini-extract-${reg.short_code}`, async () => {
        const searchContent = searchResults.results
          .map((r) => `[${r.title}](${r.url})\n${r.content}`)
          .join('\n\n');

        const prompt = `Analyze these search results about "${reg.name}" (${reg.short_code}).
Identify any real regulatory updates, amendments, or enforcement actions that occurred in 2025 or 2026.

Search results:
${searchContent}

Return a JSON array of updates found (empty array if no real updates). Each update:
{
  "title": "Short title of the update",
  "summary": "1-2 sentence summary",
  "source_url": "URL of the source or null",
  "update_type": "new" | "amendment" | "repeal" | "guidance" | "enforcement",
  "severity": "critical" | "high" | "medium" | "low" | "informational",
  "affected_requirements": ["brief descriptions of affected areas"]
}

Only include genuine regulatory changes, not news articles or opinion pieces.`;

        const { data } = await generateJSON<DetectedUpdate[]>(prompt, {
          temperature: 0.2,
          maxOutputTokens: 4096,
        });

        return Array.isArray(data) ? data : [];
      });

      // Step 4: Save updates and create change_events
      await step.run(`save-updates-${reg.short_code}`, async () => {
        for (const update of updates) {
          // Check for duplicates
          const { data: existing } = await supabase
            .from('regulation_updates')
            .select('id')
            .eq('regulation_id', reg.id)
            .eq('title', update.title)
            .limit(1);

          if (existing && existing.length > 0) continue;

          const { data: inserted } = await supabase
            .from('regulation_updates')
            .insert({
              regulation_id: reg.id,
              update_type: update.update_type,
              title: update.title,
              summary: update.summary,
              source_url: update.source_url,
              affected_requirements: update.affected_requirements,
              severity: update.severity,
              detected_by: 'sync-regulations',
            })
            .select('id')
            .single();

          if (inserted) {
            updatesFound++;

            // Fire suggest-updates for all orgs that have policies in affected domains
            const { data: affectedOrgs } = await supabase
              .from('policies')
              .select('org_id')
              .overlaps('compliance_frameworks', [reg.short_code]);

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
          .from('regulations')
          .update({ last_checked_at: new Date().toISOString() })
          .eq('id', reg.id);
      });
    }

    return { success: true, regulationsChecked: regulations.length, updatesFound };
  }
);
