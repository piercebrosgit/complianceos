export type JurisdictionType = 'federal' | 'state' | 'international' | 'industry';
export type UpdateType = 'new' | 'amendment' | 'repeal' | 'guidance' | 'enforcement';
export type UpdateSeverity = 'critical' | 'high' | 'medium' | 'low' | 'informational';

export interface RegulationRequirement {
  id: string;
  title: string;
  description: string;
  section_ref?: string;
  keywords?: string[];
}

export interface StandardControl {
  id: string;
  family: string;
  title: string;
  description: string;
  sub_controls?: { id: string; title: string; description: string }[];
}

export interface Regulation {
  id: string;
  jurisdiction: string;
  jurisdiction_type: JurisdictionType;
  name: string;
  short_code: string;
  version: string | null;
  effective_date: string | null;
  last_amended_date: string | null;
  summary: string | null;
  full_text_url: string | null;
  source_authority: string | null;
  requirements: RegulationRequirement[];
  affected_domains: string[];
  metadata: Record<string, unknown>;
  last_checked_at: string | null;
  last_updated_at: string;
  created_at: string;
}

export interface Standard {
  id: string;
  framework: string;
  version: string;
  name: string;
  short_code: string;
  issuing_body: string | null;
  summary: string | null;
  full_text_url: string | null;
  controls: StandardControl[];
  domains: string[];
  metadata: Record<string, unknown>;
  last_checked_at: string | null;
  last_updated_at: string;
  created_at: string;
}

export interface RegulationUpdate {
  id: string;
  regulation_id: string | null;
  standard_id: string | null;
  update_type: UpdateType;
  title: string;
  summary: string | null;
  source_url: string | null;
  affected_requirements: Record<string, unknown>[];
  severity: UpdateSeverity;
  detected_at: string;
  detected_by: string | null;
  created_at: string;
  // Joined relations (optional)
  regulations?: Regulation;
  standards?: Standard;
}
