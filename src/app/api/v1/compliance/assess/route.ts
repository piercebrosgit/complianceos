import { NextResponse } from 'next/server'
import { assessMapping, assessPolicy, assessAll } from '@/lib/grc/compliance/compliance-engine'

/**
 * POST /api/v1/compliance/assess
 * Trigger compliance assessment.
 * Body: { mapping_id, policy_id, requirement_id } — single mapping
 *    OR { policy_id } — all mappings for a policy
 *    OR { all: true } — all active mappings
 *    Optional: { force: true } — skip cache
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const force = body.force === true

    if (body.all) {
      const result = await assessAll(force)
      return NextResponse.json({ data: result })
    }

    if (body.policy_id && !body.mapping_id) {
      const results = await assessPolicy(body.policy_id, force)
      return NextResponse.json({
        data: {
          policy_id: body.policy_id,
          total_assessed: results.length,
          results,
        },
      })
    }

    if (body.mapping_id && body.policy_id && body.requirement_id) {
      const result = await assessMapping({
        mapping_id: body.mapping_id,
        policy_id: body.policy_id,
        requirement_id: body.requirement_id,
        force,
      })
      return NextResponse.json({ data: result })
    }

    return NextResponse.json(
      { error: 'Provide {mapping_id, policy_id, requirement_id}, {policy_id}, or {all: true}' },
      { status: 400 }
    )
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
