/**
 * Shared wizard data persistence utility.
 * Used by policy and contract creation wizards to store/load multi-step form data in localStorage.
 */

export const POLICY_WIZARD_STORAGE_KEY = 'policy_wizard_data';
export const CONTRACT_WIZARD_STORAGE_KEY = 'contract_wizard_data';

export const POLICY_WIZARD_LABELS = [
  'Profile',
  'Compliance',
  'Scope',
  'Tech',
  'People',
  'Review',
];

export const CONTRACT_WIZARD_LABELS = [
  'Details',
  'Terms',
  'Clauses',
  'Review',
];

export function loadWizardData(storageKey: string): Record<string, unknown> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(storageKey) || '{}');
  } catch {
    return {};
  }
}

export function saveWizardData(storageKey: string, data: Record<string, unknown>) {
  localStorage.setItem(storageKey, JSON.stringify(data));
}

export function clearWizardData(storageKey: string) {
  localStorage.removeItem(storageKey);
}
