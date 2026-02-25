import { NextRequest, NextResponse } from 'next/server'
import { callOpenRouter, getModelConfig } from '@/lib/grc/ai/models'
import { retryWithBackoff } from '@/lib/grc/ai/retry-handler'

export async function POST(req: NextRequest) {
  const body = await req.json()
  let { url } = body

  if (!url || typeof url !== 'string') {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 })
  }

  // Auto-add protocol
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url
  }

  // Fetch the website
  let html: string
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; GRC-in-a-Box/1.0)',
        'Accept': 'text/html,application/xhtml+xml',
      },
    })
    clearTimeout(timeout)

    if (!response.ok) {
      return NextResponse.json({ error: `Website returned ${response.status}` }, { status: 400 })
    }

    html = await response.text()
  } catch (err: any) {
    if (err.name === 'AbortError') {
      return NextResponse.json({ error: 'Website request timed out' }, { status: 408 })
    }
    return NextResponse.json({ error: `Failed to fetch website: ${err.message}` }, { status: 400 })
  }

  // Extract text from HTML
  let text = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<nav[\s\S]*?<\/nav>/gi, '')
    .replace(/<footer[\s\S]*?<\/footer>/gi, '')
    .replace(/<header[\s\S]*?<\/header>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#\d+;/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 8000)

  if (text.length < 50) {
    return NextResponse.json({ error: 'Could not extract enough text from the website' }, { status: 400 })
  }

  // Extract org info with AI
  const config = await getModelConfig('website_scan')
  const prompt = `Extract organizational information from this website content. Return ONLY valid JSON, no other text.

Website content:
${text}

Return this JSON structure:
{
  "company_name": "Company name",
  "industry": "One of: Technology / SaaS, Financial Services, Healthcare, Retail / E-commerce, Manufacturing, Education, Government, Energy / Utilities, Professional Services, Non-Profit, Other",
  "company_description": "2-3 sentence description",
  "products_services": "Brief description of products/services",
  "headquarters_country": "Country name or empty string",
  "operating_countries": "Comma-separated list or empty string",
  "infrastructure_type": "cloud or on_premise or hybrid or empty string",
  "cloud_providers": [],
  "employee_count": "estimated range like 1-10, 11-50, 51-200, 201-500, 501-1000, 1001-5000, 5000+ or empty string"
}`

  try {
    const result = await retryWithBackoff(async () => {
      return callOpenRouter(config.model_id, prompt, {
        temperature: 0.1,
        maxTokens: 2000,
      })
    }, { maxRetries: 2, initialDelayMs: 1000 })

    // Parse JSON from response
    let parsed: any
    let jsonStr = result
      .replace(/```json\s*/g, '')
      .replace(/```\s*/g, '')
      .trim()

    try {
      parsed = JSON.parse(jsonStr)
    } catch {
      // Try finding JSON in the response
      const firstBrace = jsonStr.indexOf('{')
      const lastBrace = jsonStr.lastIndexOf('}')
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        parsed = JSON.parse(jsonStr.slice(firstBrace, lastBrace + 1))
      } else {
        return NextResponse.json({ error: 'Failed to parse AI response' }, { status: 500 })
      }
    }

    return NextResponse.json({
      extracted: parsed,
      source_url: url,
      text_length: text.length,
    })
  } catch (err: any) {
    return NextResponse.json({ error: `AI extraction failed: ${err.message}` }, { status: 500 })
  }
}
