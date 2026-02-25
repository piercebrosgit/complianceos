import { NextResponse } from 'next/server'

interface OpenRouterModel {
  id: string
  name: string
  context_length: number
  pricing: { prompt: string; completion: string }
}

// Cache the model catalog for 1 hour
let catalogCache: OpenRouterModel[] | null = null
let catalogTimestamp = 0
const CATALOG_TTL = 60 * 60 * 1000 // 1 hour

/**
 * GET /api/v1/admin/models/available
 * Fetches model catalog from OpenRouter, cached 1 hour
 */
export async function GET() {
  const now = Date.now()
  if (catalogCache && (now - catalogTimestamp) < CATALOG_TTL) {
    return NextResponse.json({ data: catalogCache })
  }

  try {
    const res = await fetch('https://openrouter.ai/api/v1/models', {
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      },
    })

    if (!res.ok) {
      const body = await res.text()
      return NextResponse.json({ error: `OpenRouter ${res.status}: ${body}` }, { status: 502 })
    }

    const json = await res.json()
    const models: OpenRouterModel[] = (json.data || [])
      .map((m: any) => ({
        id: m.id,
        name: m.name,
        context_length: m.context_length,
        pricing: {
          prompt: m.pricing?.prompt || '0',
          completion: m.pricing?.completion || '0',
        },
      }))
      .sort((a: OpenRouterModel, b: OpenRouterModel) => a.id.localeCompare(b.id))

    catalogCache = models
    catalogTimestamp = now

    return NextResponse.json({ data: models })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
