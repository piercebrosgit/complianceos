// ---------------------------------------------------------------------------
// Onboarding Types
// ---------------------------------------------------------------------------

export interface OnboardingProfile {
  // Step 1: Organization
  companyName: string
  website: string
  additionalWebsites: string[]
  industry: string
  employeeCount: string
  description: string
  productsServices: string

  // Step 2: Frameworks
  frameworks: string[]
  currentCertifications: string[]
  targetCertifications: string[]

  // Step 3: Geography
  headquartersCountry: string
  operatingCountries: string
  dataStorageLocations: string
  remoteWorkforce: boolean
  remotePercentage: string

  // Step 4: Data & Tech
  dataTypes: string[]
  hasClassificationScheme: boolean
  sensitiveDataVolume: string
  retentionRequirements: string
  infrastructureType: string
  cloudProviders: string[]
  hasEncryption: boolean
  hasSIEM: boolean
  hasSegmentation: boolean
  hasMobileDevices: boolean
  hasIoT: boolean

  // Step 5: People & Ops
  hasCISO: boolean
  securityTeamSize: string
  hasDPO: boolean
  hasGovernanceCommittee: boolean
  reportingStructure: string
  facilityTypes: string
  hasPhysicalAccess: boolean
  hasBCP: boolean
  hasDRP: boolean
  rtoRpo: string
  hasIncidentResponse: boolean
  hasSecurityTraining: boolean
  hasBackgroundChecks: boolean
  hasAcceptableUse: boolean
  hasNDA: boolean
  hasRiskRegister: boolean
  riskAssessmentFrequency: string

  // Step 6: Third Parties
  usesThirdPartyProcessors: boolean
  vendorCount: string
  hasVendorAssessment: boolean
  criticalVendors: string

  // Step 7: Control Assessment
  controlAssessmentResponses: Record<string, any>

  // Step 8: Policy Selection
  selectedDomains: string[]

  // Document uploads per step
  uploadedDocumentIds: Record<string, string[]>
}

export const initialProfile: OnboardingProfile = {
  companyName: '',
  website: '',
  additionalWebsites: [],
  industry: '',
  employeeCount: '',
  description: '',
  productsServices: '',
  frameworks: [],
  currentCertifications: [],
  targetCertifications: [],
  headquartersCountry: '',
  operatingCountries: '',
  dataStorageLocations: '',
  remoteWorkforce: false,
  remotePercentage: '',
  dataTypes: [],
  hasClassificationScheme: false,
  sensitiveDataVolume: '',
  retentionRequirements: '',
  infrastructureType: 'cloud',
  cloudProviders: [],
  hasEncryption: false,
  hasSIEM: false,
  hasSegmentation: false,
  hasMobileDevices: false,
  hasIoT: false,
  hasCISO: false,
  securityTeamSize: '',
  hasDPO: false,
  hasGovernanceCommittee: false,
  reportingStructure: '',
  facilityTypes: '',
  hasPhysicalAccess: false,
  hasBCP: false,
  hasDRP: false,
  rtoRpo: '',
  hasIncidentResponse: false,
  hasSecurityTraining: false,
  hasBackgroundChecks: false,
  hasAcceptableUse: false,
  hasNDA: false,
  hasRiskRegister: false,
  riskAssessmentFrequency: '',
  usesThirdPartyProcessors: false,
  vendorCount: '',
  hasVendorAssessment: false,
  criticalVendors: '',
  controlAssessmentResponses: {},
  selectedDomains: [],
  uploadedDocumentIds: {},
}
