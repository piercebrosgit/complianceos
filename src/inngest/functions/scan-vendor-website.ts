import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';
import { tavilySearch } from '@/lib/ai/tavily';
import { generateJSON } from '@/lib/ai/gemini';

interface WebsiteScanResults {
  scanned_at: string;
  security_page: boolean;
  trust_page: boolean;
  privacy_policy: boolean;
  soc2: boolean;
  iso27001: boolean;
  incident_response: boolean;
  overall_score: number;
  details: { label: string; found: boolean; url?: string; notes?: string }[];
}

export const scanVendorWebsite = inngest.createFunction(
  {
    id: 'scan-vendor-website',
    name: 'Scan Vendor Website',
    retries: 2,
  },
  { event: 'vendor/website-scan.requested' },
  async ({ event, step }) => {
    const supabase = createAdminClient();
    const { vendorId, assessmentId, orgId } = event.data;

    const vendor = await step.run('fetch-vendor', async () => {
      const { data } = await supabase
        .from('vendors')
        .select('id, name, website_url')
        .eq('id', vendorId)
        .single();
      return data;
    });

    if (!vendor?.website_url) {
      return { success: false, reason: 'No website URL' };
    }

    const securityResults = await step.run('tavily-security-search', async () => {
      return tavilySearch(`${vendor.website_url} security`, {
        maxResults: 5,
        searchDepth: 'basic',
      });
    });

    const certResults = await step.run('tavily-certifications-search', async () => {
      return tavilySearch(`${vendor.name} SOC 2 ISO 27001 security certification`, {
        maxResults: 5,
        searchDepth: 'basic',
      });
    });

    const scanResults = await step.run('gemini-analyze', async () => {
      const combined = [
        ...securityResults.results.map((r) => `[${r.title}](${r.url})\n${r.content}`),
        ...certResults.results.map((r) => `[${r.title}](${r.url})\n${r.content}`),
      ].join('\n\n');

      const prompt = `Analyze these search results about vendor "${vendor.name}" (${vendor.website_url}) for security posture.

Search results:
${combined}

Return a JSON object with this structure:
{
  "scanned_at": "${new Date().toISOString()}",
  "security_page": true/false (does the vendor have a dedicated security page?),
  "trust_page": true/false (does the vendor have a trust/transparency page?),
  "privacy_policy": true/false (is a privacy policy found?),
  "soc2": true/false (is SOC 2 certification mentioned?),
  "iso27001": true/false (is ISO 27001 certification mentioned?),
  "incident_response": true/false (is incident response process documented?),
  "overall_score": 0-100 (overall security posture score),
  "details": [
    { "label": "check name", "found": true/false, "url": "url if found", "notes": "brief note" }
  ]
}

Be accurate. Only mark items as true if there is clear evidence.`;

      const { data } = await generateJSON<WebsiteScanResults>(prompt, {
        temperature: 0.2,
        maxOutputTokens: 4096,
      });

      return data;
    });

    const riskLevel = await step.run('save-results', async () => {
      const score = scanResults?.overall_score ?? 50;
      let level: 'critical' | 'high' | 'medium' | 'low';
      if (score >= 80) level = 'low';
      else if (score >= 60) level = 'medium';
      else if (score >= 40) level = 'high';
      else level = 'critical';

      await supabase
        .from('vendor_assessments')
        .update({
          website_scan_results: scanResults as unknown as Record<string, never>,
          risk_score: 100 - score, // Invert: higher risk score = worse
          risk_level: level,
          status: 'completed' as const,
          completed_at: new Date().toISOString(),
        })
        .eq('id', assessmentId);

      return level;
    });

    await step.run('update-vendor', async () => {
      await supabase
        .from('vendors')
        .update({ last_assessed_at: new Date().toISOString() })
        .eq('id', vendorId);
    });

    if (riskLevel === 'high' || riskLevel === 'critical') {
      await step.run('check-high-risk', async () => {
        await inngest.send({
          name: 'risk/auto-create',
          data: {
            orgId,
            sourceType: 'vendor_assessment',
            sourceId: assessmentId,
            title: `High-risk vendor: ${vendor.name}`,
            description: `Vendor "${vendor.name}" website scan resulted in ${riskLevel} risk level (score: ${scanResults?.overall_score ?? 'N/A'}/100).`,
            category: 'vendor',
            suggestedLikelihood: riskLevel === 'critical' ? 4 : 3,
            suggestedImpact: riskLevel === 'critical' ? 4 : 3,
          },
        });
      });
    }

    return { success: true, vendorId, riskLevel };
  }
);
