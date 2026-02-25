export interface DocumentCategory {
  key: string
  label: string
  subcategories: { key: string; label: string }[]
}

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  {
    key: 'policy',
    label: 'Policies',
    subcategories: [
      { key: 'it', label: 'IT' },
      { key: 'security', label: 'Security' },
      { key: 'hr', label: 'HR' },
      { key: 'legal', label: 'Legal' },
      { key: 'general', label: 'General' },
    ],
  },
  {
    key: 'contract',
    label: 'Contracts',
    subcategories: [
      { key: 'client', label: 'Clients' },
      { key: 'third_party', label: 'Third-parties' },
      { key: 'employee', label: 'Employee' },
      { key: 'contractor', label: 'Contractors' },
      { key: 'other', label: 'Other' },
    ],
  },
  {
    key: 'audit',
    label: 'Audits & Reports',
    subcategories: [
      { key: 'pci', label: 'PCI' },
      { key: 'soc', label: 'SOC' },
      { key: 'iso', label: 'ISO' },
      { key: 'nist', label: 'NIST' },
      { key: 'internal', label: 'Internal' },
      { key: 'external', label: 'External' },
      { key: 'other', label: 'Other' },
    ],
  },
  {
    key: 'questionnaire',
    label: 'Security Questionnaires',
    subcategories: [
      { key: 'client_audit', label: 'Client Audits' },
      { key: 'vendor', label: 'Vendor Questionnaires' },
    ],
  },
]

export function getCategoryLabel(key: string): string {
  return DOCUMENT_CATEGORIES.find(c => c.key === key)?.label || key
}

export function getSubcategoryLabel(categoryKey: string, subKey: string): string {
  const cat = DOCUMENT_CATEGORIES.find(c => c.key === categoryKey)
  return cat?.subcategories.find(s => s.key === subKey)?.label || subKey
}
