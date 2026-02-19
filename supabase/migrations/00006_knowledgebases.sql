-- Migration: Regulation & Standards Knowledgebases
-- Adds regulations, standards, regulation_updates tables + seed data

-- =============================================================================
-- 1. Regulations (global, not org-scoped)
-- =============================================================================

CREATE TABLE regulations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  jurisdiction text NOT NULL,
  jurisdiction_type text NOT NULL
    CHECK (jurisdiction_type IN ('federal', 'state', 'international', 'industry')),
  name text NOT NULL,
  short_code text NOT NULL UNIQUE,
  version text,
  effective_date date,
  last_amended_date date,
  summary text,
  full_text_url text,
  source_authority text,
  requirements jsonb NOT NULL DEFAULT '[]',
  affected_domains text[] NOT NULL DEFAULT '{}',
  metadata jsonb NOT NULL DEFAULT '{}',
  last_checked_at timestamptz,
  last_updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_regulations_jurisdiction_type ON regulations(jurisdiction_type);
CREATE INDEX idx_regulations_jurisdiction ON regulations(jurisdiction);
CREATE INDEX idx_regulations_affected_domains ON regulations USING gin(affected_domains);
CREATE INDEX idx_regulations_short_code ON regulations(short_code);

-- =============================================================================
-- 2. Standards (global, not org-scoped)
-- =============================================================================

CREATE TABLE standards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  framework text NOT NULL,
  version text NOT NULL,
  name text NOT NULL,
  short_code text NOT NULL UNIQUE,
  issuing_body text,
  summary text,
  full_text_url text,
  controls jsonb NOT NULL DEFAULT '[]',
  domains text[] NOT NULL DEFAULT '{}',
  metadata jsonb NOT NULL DEFAULT '{}',
  last_checked_at timestamptz,
  last_updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(framework, version)
);

CREATE INDEX idx_standards_framework ON standards(framework);
CREATE INDEX idx_standards_domains ON standards USING gin(domains);
CREATE INDEX idx_standards_short_code ON standards(short_code);

-- =============================================================================
-- 3. Regulation Updates (tracks changes to regulations/standards)
-- =============================================================================

CREATE TABLE regulation_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  regulation_id uuid REFERENCES regulations(id) ON DELETE CASCADE,
  standard_id uuid REFERENCES standards(id) ON DELETE CASCADE,
  update_type text NOT NULL
    CHECK (update_type IN ('new', 'amendment', 'repeal', 'guidance', 'enforcement')),
  title text NOT NULL,
  summary text,
  source_url text,
  affected_requirements jsonb NOT NULL DEFAULT '[]',
  severity text NOT NULL DEFAULT 'medium'
    CHECK (severity IN ('critical', 'high', 'medium', 'low', 'informational')),
  detected_at timestamptz NOT NULL DEFAULT now(),
  detected_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (regulation_id IS NOT NULL OR standard_id IS NOT NULL)
);

CREATE INDEX idx_regulation_updates_regulation ON regulation_updates(regulation_id);
CREATE INDEX idx_regulation_updates_standard ON regulation_updates(standard_id);
CREATE INDEX idx_regulation_updates_severity ON regulation_updates(severity);
CREATE INDEX idx_regulation_updates_detected ON regulation_updates(detected_at DESC);

-- =============================================================================
-- 4. Extend notifications with regulation_update_id
-- =============================================================================

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS regulation_update_id uuid REFERENCES regulation_updates(id) ON DELETE SET NULL;

-- =============================================================================
-- 5. RLS Policies (global read-only for authenticated users)
-- =============================================================================

ALTER TABLE regulations ENABLE ROW LEVEL SECURITY;
ALTER TABLE standards ENABLE ROW LEVEL SECURITY;
ALTER TABLE regulation_updates ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read
CREATE POLICY regulations_select ON regulations FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY standards_select ON standards FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY regulation_updates_select ON regulation_updates FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- No INSERT/UPDATE/DELETE policies — only service role can write

-- =============================================================================
-- 6. last_updated_at triggers
-- These tables use last_updated_at instead of updated_at, so we need a
-- separate trigger function.
-- =============================================================================

CREATE OR REPLACE FUNCTION update_last_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.last_updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER regulations_updated_at BEFORE UPDATE ON regulations
  FOR EACH ROW EXECUTE FUNCTION update_last_updated_at_column();

CREATE TRIGGER standards_updated_at BEFORE UPDATE ON standards
  FOR EACH ROW EXECUTE FUNCTION update_last_updated_at_column();

-- =============================================================================
-- 7. Seed Data — Regulations (~25)
-- =============================================================================

INSERT INTO regulations (jurisdiction, jurisdiction_type, name, short_code, version, effective_date, summary, source_authority, affected_domains) VALUES
  ('United States', 'federal', 'General Data Protection Regulation (as referenced in US operations)', 'GDPR', '2016/679', '2018-05-25', 'EU regulation on data protection and privacy, applicable to US companies handling EU citizen data.', 'European Parliament', ARRAY['data_privacy', 'information_security']),
  ('United States', 'federal', 'Health Insurance Portability and Accountability Act', 'HIPAA', 'Public Law 104-191', '1996-08-21', 'Protects sensitive patient health information from being disclosed without consent.', 'US Congress', ARRAY['healthcare', 'data_privacy']),
  ('United States', 'federal', 'Sarbanes-Oxley Act', 'SOX', 'Public Law 107-204', '2002-07-30', 'Protects investors from fraudulent accounting activities by corporations.', 'US Congress', ARRAY['financial', 'corporate_governance', 'audit']),
  ('United States', 'federal', 'Gramm-Leach-Bliley Act', 'GLBA', 'Public Law 106-102', '1999-11-12', 'Requires financial institutions to explain information-sharing practices and safeguard sensitive data.', 'US Congress', ARRAY['financial', 'data_privacy']),
  ('United States', 'federal', 'Federal Information Security Modernization Act', 'FISMA', 'Public Law 113-283', '2014-12-18', 'Defines framework for protecting government information systems.', 'US Congress', ARRAY['information_security', 'government']),
  ('United States', 'federal', 'Fair Credit Reporting Act', 'FCRA', '15 U.S.C. § 1681', '1970-10-26', 'Regulates collection, dissemination, and use of consumer credit information.', 'US Congress', ARRAY['financial', 'consumer_protection']),
  ('United States', 'federal', 'Children''s Online Privacy Protection Act', 'COPPA', '15 U.S.C. §§ 6501–6506', '2000-04-21', 'Imposes requirements on operators of websites directed to children under 13.', 'FTC', ARRAY['data_privacy', 'consumer_protection']),
  ('United States', 'federal', 'Americans with Disabilities Act', 'ADA', 'Public Law 101-336', '1990-07-26', 'Prohibits discrimination against individuals with disabilities in all areas of public life.', 'US Congress', ARRAY['human_resources', 'accessibility']),
  ('United States', 'federal', 'Family and Medical Leave Act', 'FMLA', '29 U.S.C. §§ 2601–2654', '1993-02-05', 'Entitles eligible employees to take unpaid, job-protected leave.', 'US Department of Labor', ARRAY['human_resources', 'employment']),
  ('United States', 'federal', 'Federal Trade Commission Act Section 5', 'FTC-Act-S5', '15 U.S.C. § 45', '1914-09-26', 'Prohibits unfair or deceptive acts or practices in commerce.', 'FTC', ARRAY['consumer_protection', 'trade']),
  ('California', 'state', 'California Consumer Privacy Act', 'CCPA', 'AB-375', '2020-01-01', 'Gives California consumers more control over personal information collected by businesses.', 'California Legislature', ARRAY['data_privacy', 'consumer_protection']),
  ('California', 'state', 'California Privacy Rights Act', 'CPRA', 'Proposition 24', '2023-01-01', 'Amends and expands CCPA, creating the California Privacy Protection Agency.', 'California Voters', ARRAY['data_privacy', 'consumer_protection']),
  ('New York', 'state', 'New York SHIELD Act', 'NY-SHIELD', 'S.5575B', '2020-03-21', 'Broadens data breach notification requirements and requires reasonable security safeguards.', 'New York Legislature', ARRAY['data_privacy', 'information_security']),
  ('Virginia', 'state', 'Virginia Consumer Data Protection Act', 'VCDPA', 'SB 1392', '2023-01-01', 'Provides Virginia consumers rights regarding personal data collected by businesses.', 'Virginia General Assembly', ARRAY['data_privacy', 'consumer_protection']),
  ('Colorado', 'state', 'Colorado Privacy Act', 'CPA', 'SB 21-190', '2023-07-01', 'Gives Colorado residents rights over their personal data.', 'Colorado General Assembly', ARRAY['data_privacy', 'consumer_protection']),
  ('Texas', 'state', 'Texas Data Privacy and Security Act', 'TDPSA', 'HB 4', '2024-07-01', 'Establishes data privacy rights for Texas consumers.', 'Texas Legislature', ARRAY['data_privacy', 'consumer_protection']),
  ('International', 'international', 'General Data Protection Regulation', 'EU-GDPR', '2016/679', '2018-05-25', 'Comprehensive data protection law for the European Union and EEA.', 'European Parliament', ARRAY['data_privacy', 'information_security']),
  ('International', 'international', 'UK Data Protection Act 2018', 'UK-DPA-2018', 'c. 12', '2018-05-23', 'UK implementation of GDPR, supplemented by UK GDPR post-Brexit.', 'UK Parliament', ARRAY['data_privacy', 'information_security']),
  ('International', 'international', 'Brazil General Data Protection Law', 'LGPD', 'Law 13,709', '2020-09-18', 'Brazil''s comprehensive data protection regulation.', 'Brazilian National Congress', ARRAY['data_privacy', 'information_security']),
  ('International', 'international', 'Personal Information Protection Law (China)', 'PIPL', 'Standing Committee Decision', '2021-11-01', 'China''s comprehensive data privacy law regulating personal information processing.', 'National People''s Congress', ARRAY['data_privacy', 'information_security']),
  ('International', 'international', 'Digital Operational Resilience Act', 'DORA', 'Regulation 2022/2554', '2025-01-17', 'EU regulation on digital operational resilience for the financial sector.', 'European Parliament', ARRAY['financial', 'information_security', 'operational_resilience']),
  ('Industry', 'industry', 'Payment Card Industry Data Security Standard', 'PCI-DSS', 'v4.0.1', '2024-03-31', 'Security standard for organizations that handle branded credit cards.', 'PCI Security Standards Council', ARRAY['financial', 'information_security', 'payment']),
  ('Industry', 'industry', 'NIST Cybersecurity Framework', 'NIST-CSF', 'v2.0', '2024-02-26', 'Voluntary framework for reducing cybersecurity risks.', 'NIST', ARRAY['information_security', 'risk_management']),
  ('Industry', 'industry', 'CIS Controls', 'CIS-Controls', 'v8.1', '2024-06-25', 'Prioritized set of actions to protect organizations from cyberattacks.', 'Center for Internet Security', ARRAY['information_security', 'risk_management']),
  ('Industry', 'industry', 'COBIT', 'COBIT-2019', '2019', '2019-04-01', 'Framework for the governance and management of enterprise IT.', 'ISACA', ARRAY['information_security', 'corporate_governance', 'it_management'])
ON CONFLICT (short_code) DO NOTHING;

-- =============================================================================
-- 8. Seed Data — Standards (~12)
-- =============================================================================

INSERT INTO standards (framework, version, name, short_code, issuing_body, summary, domains) VALUES
  ('ISO 27001', '2022', 'Information Security Management Systems', 'ISO-27001-2022', 'ISO/IEC', 'International standard for establishing, implementing, maintaining, and continually improving an ISMS.', ARRAY['information_security', 'risk_management']),
  ('ISO 27002', '2022', 'Information Security Controls', 'ISO-27002-2022', 'ISO/IEC', 'Reference set of information security controls including implementation guidance.', ARRAY['information_security']),
  ('ISO 27701', '2019', 'Privacy Information Management', 'ISO-27701-2019', 'ISO/IEC', 'Extension to ISO 27001 for privacy information management.', ARRAY['data_privacy', 'information_security']),
  ('ISO 9001', '2015', 'Quality Management Systems', 'ISO-9001-2015', 'ISO', 'International standard for quality management systems.', ARRAY['quality_management']),
  ('ISO 31000', '2018', 'Risk Management', 'ISO-31000-2018', 'ISO', 'Guidelines and principles for managing risk.', ARRAY['risk_management']),
  ('SOC 2', 'Type II', 'Service Organization Control 2', 'SOC2-TypeII', 'AICPA', 'Report on controls relevant to security, availability, processing integrity, confidentiality, and privacy.', ARRAY['information_security', 'audit']),
  ('SOC 1', 'Type II', 'Service Organization Control 1', 'SOC1-TypeII', 'AICPA', 'Report on controls relevant to user entities'' internal control over financial reporting.', ARRAY['financial', 'audit']),
  ('NIST SP 800-53', 'Rev 5', 'Security and Privacy Controls for Information Systems', 'NIST-800-53-R5', 'NIST', 'Catalog of security and privacy controls for federal information systems.', ARRAY['information_security', 'government']),
  ('NIST SP 800-171', 'Rev 3', 'Protecting Controlled Unclassified Information', 'NIST-800-171-R3', 'NIST', 'Recommended security requirements for protecting CUI in nonfederal systems.', ARRAY['information_security', 'government']),
  ('CSA STAR', 'v4', 'Cloud Security Alliance STAR', 'CSA-STAR-V4', 'Cloud Security Alliance', 'Framework for cloud security assurance.', ARRAY['information_security', 'cloud_security']),
  ('HITRUST CSF', 'v11', 'HITRUST Common Security Framework', 'HITRUST-CSF-V11', 'HITRUST Alliance', 'Certifiable framework for healthcare information security.', ARRAY['healthcare', 'information_security']),
  ('CMMC', 'v2.0', 'Cybersecurity Maturity Model Certification', 'CMMC-V2', 'US Department of Defense', 'Framework for assessing cybersecurity maturity of defense contractors.', ARRAY['information_security', 'government', 'defense'])
ON CONFLICT (short_code) DO NOTHING;
