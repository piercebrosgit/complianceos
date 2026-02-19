import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';
import { tavilySearch } from '@/lib/ai/tavily';
import { generateJSON } from '@/lib/ai/gemini';

interface ExtractedEvent {
  title: string;
  summary: string;
  source_url: string | null;
  event_type: 'regulatory_update' | 'legal_change' | 'industry_standard' | 'internal_change' | 'vendor_change' | 'org_restructure';
  severity: 'critical' | 'high' | 'medium' | 'low' | 'informational';
  affected_domains: string[];
}

export const scanChangeSource = inngest.createFunction(
  {
    id: 'scan-change-source',
    name: 'Scan Change Source',
    retries: 2,
  },
  [
    { cron: '0 */6 * * *' },
    { event: 'knowledgebase/source.scan' },
  ],
  async ({ event, step }) => {
    const supabase = createAdminClient();

    // Resolve which sources to scan
    const sources = await step.run('resolve-sources', async () => {
      if (event?.data && 'sourceId' in event.data && event.data.sourceId) {
        const { data } = await supabase
          .from('change_sources')
          .select('*')
          .eq('id', event.data.sourceId)
          .single();
        return data ? [data] : [];
      }

      // Cron: scan all active sources that are due
      const { data } = await supabase
        .from('change_sources')
        .select('*')
        .eq('is_active', true);
      return data ?? [];
    });

    let eventsCreated = 0;

    for (const source of sources) {
      const searchResults = await step.run(`tavily-search-${source.id}`, async () => {
        const domains = (source.domains as string[]) ?? [];
        const query = `${source.name} ${domains.join(' ')} regulatory change update 2025 2026`;
        const config = (source.config as Record<string, unknown>) ?? {};

        return tavilySearch(query, {
          maxResults: 5,
          searchDepth: 'basic',
          includeDomains: (config.include_domains as string[]) ?? undefined,
          excludeDomains: (config.exclude_domains as string[]) ?? undefined,
        });
      });

      if (searchResults.results.length === 0) continue;

      const events = await step.run(`gemini-extract-${source.id}`, async () => {
        const searchContent = searchResults.results
          .map((r) => `[${r.title}](${r.url})\n${r.content}`)
          .join('\n\n');

        const domains = (source.domains as string[]) ?? [];
        const prompt = `Analyze these search results for changes relevant to: ${source.name}
Domains: ${domains.join(', ')}

Search results:
${searchContent}

Return a JSON array of relevant change events found (empty array if none). Each event:
{
  "title": "Short title",
  "summary": "1-2 sentence summary",
  "source_url": "URL or null",
  "event_type": "regulatory_update" | "legal_change" | "industry_standard" | "internal_change" | "vendor_change" | "org_restructure",
  "severity": "critical" | "high" | "medium" | "low" | "informational",
  "affected_domains": ["domain1", "domain2"]
}

Only include genuine, actionable changes.`;

        const { data } = await generateJSON<ExtractedEvent[]>(prompt, {
          temperature: 0.2,
          maxOutputTokens: 4096,
        });

        return Array.isArray(data) ? data : [];
      });

      await step.run(`save-events-${source.id}`, async () => {
        for (const evt of events) {
          // Check for duplicates
          const { data: existing } = await supabase
            .from('change_events')
            .select('id')
            .eq('source_id', source.id)
            .eq('title', evt.title)
            .limit(1);

          if (existing && existing.length > 0) continue;

          await supabase.from('change_events').insert({
            org_id: source.org_id,
            source_id: source.id,
            event_type: evt.event_type,
            title: evt.title,
            summary: evt.summary,
            source_url: evt.source_url,
            affected_domains: evt.affected_domains,
            severity: evt.severity,
            status: 'new',
            detected_at: new Date().toISOString(),
          });
          eventsCreated++;
        }

        await supabase
          .from('change_sources')
          .update({ last_scanned_at: new Date().toISOString() })
          .eq('id', source.id);
      });
    }

    return { success: true, sourcesScanned: sources.length, eventsCreated };
  }
);
