import { NextRequest, NextResponse } from 'next/server'
import { debugLog } from '@/lib/utils/debug-logger'

/**
 * POST /api/v1/debug/log
 * Receives client-side debug log entries and writes them to disk.
 * Accepts single entry or batch of entries.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const entries = Array.isArray(body) ? body : [body]

    for (const entry of entries) {
      const { level, source, message, data } = entry
      const lvl = level || 'info'
      const src = `CLIENT:${source || 'unknown'}`

      switch (lvl) {
        case 'error':
          debugLog.error(src, message, data)
          break
        case 'warn':
          debugLog.warn(src, message, data)
          break
        case 'debug':
          debugLog.debug(src, message, data)
          break
        default:
          debugLog.info(src, message, data)
      }
    }

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 })
  }
}
