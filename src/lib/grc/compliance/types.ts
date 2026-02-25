/**
 * Shared types for the Compliance Monitoring system.
 */

export type ComplianceStatus =
  | 'compliant'
  | 'partial'
  | 'non_compliant'
  | 'not_applicable'
  | 'pending'

export type MappingMethod = 'framework_match' | 'topic_intersection' | 'control_id_match' | 'domain_match' | 'manual' | 'ai_content_match'

export type AssessmentTier = 1 | 2 | 3

export type FeedClassification = 'regulatory_change' | 'guidance' | 'commentary' | 'unclassified'

export interface Gap {
  id: string
  title: string
  description: string
  severity: 'high' | 'medium' | 'low'
  requirement_reference: string
}

export interface Recommendation {
  id: string
  title: string
  description: string
  priority: 'high' | 'medium' | 'low'
  effort: 'high' | 'medium' | 'low'
}

export interface RegulationRequirement {
  id: string
  regulation_id: string
  control_id: string
  title: string
  description: string | null
  full_text: string | null
  topics: string[]
  jurisdiction: string | null
  effective_date: string | null
  version: number
  created_at: string
  updated_at: string
}

export interface PolicyRegulationMapping {
  id: string
  policy_id: string
  requirement_id: string
  mapping_method: MappingMethod
  relevance_score: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ComplianceAssessment {
  id: string
  mapping_id: string
  policy_id: string
  requirement_id: string
  tier: AssessmentTier
  compliance_status: ComplianceStatus
  confidence: number | null
  gaps: Gap[]
  recommendations: Recommendation[]
  reasoning: string | null
  policy_version: number
  requirement_version: number
  prompt_used: string | null
  raw_response: string | null
  is_current: boolean
  assessed_at: string
  created_at: string
}

export interface ComplianceScore {
  id: string
  org_id: string
  regulation_id: string | null
  score: number
  total_requirements: number
  compliant_count: number
  partial_count: number
  non_compliant_count: number
  not_assessed_count: number
  snapshot_date: string
  created_at: string
}

export interface RegulatoryFeedSource {
  id: string
  name: string
  url: string
  feed_type: string
  regulatory_body: string | null
  jurisdiction: string | null
  topics: string[] | null
  fetch_interval_minutes: number
  is_active: boolean
  last_fetched_at: string | null
  last_error: string | null
  created_at: string
  updated_at: string
}

export interface RegulatoryFeedItem {
  id: string
  feed_source_id: string
  guid: string
  title: string
  link: string | null
  published_at: string | null
  summary: string | null
  classification: FeedClassification
  classification_confidence: number | null
  is_regulatory_change: boolean
  extracted_requirements: any | null
  processed_at: string | null
  created_at: string
}

export interface DashboardData {
  overall_score: number
  regulation_scores: Array<{
    regulation_id: string
    regulation_name: string
    score: number
    total: number
    compliant: number
    partial: number
    non_compliant: number
  }>
  recent_alerts: Array<{
    id: string
    title: string
    severity: string
    created_at: string
  }>
  pending_assessments: number
  score_history: Array<{
    date: string
    score: number
  }>
}

export interface ScreeningResult {
  relevance: 'RELEVANT' | 'NOT_RELEVANT' | 'UNCERTAIN'
}

export interface AnalysisResult {
  compliance_status: ComplianceStatus
  confidence: number
  gaps: Gap[]
  recommendations: Recommendation[]
  reasoning: string
}

export interface ReviewResult extends AnalysisResult {
  final_determination: boolean
}
