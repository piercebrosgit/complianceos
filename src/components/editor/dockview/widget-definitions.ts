import {
  Menu,
  List,
  FileEdit,
  ShieldCheck,
  Sparkles,
  Activity,
  BookOpen,
  Scale,
  AlertTriangle,
  MessageSquare,
  Gavel,
} from 'lucide-react';
import type { WidgetDefinition } from '@/lib/stores/layout-registry-store';

export const WIDGET_DEFINITIONS: WidgetDefinition[] = [
  {
    id: 'toolbar',
    label: 'Toolbar',
    icon: Menu,
    defaultPosition: { referencePanel: 'editor', direction: 'above' },
    alwaysVisible: true,
  },
  {
    id: 'outline',
    label: 'Outline',
    icon: List,
    defaultPosition: { referencePanel: 'editor', direction: 'left' },
  },
  {
    id: 'editor',
    label: 'Editor',
    icon: FileEdit,
    defaultPosition: { referencePanel: 'toolbar', direction: 'below' },
    alwaysVisible: true,
  },
  {
    id: 'validation',
    label: 'Validation',
    icon: ShieldCheck,
    defaultPosition: { referencePanel: 'editor', direction: 'right' },
  },
  {
    id: 'aiAssist',
    label: 'AI Assist',
    icon: Sparkles,
    defaultPosition: { referencePanel: 'validation', direction: 'within' },
  },
  {
    id: 'jobStatus',
    label: 'Jobs',
    icon: Activity,
    defaultPosition: { referencePanel: 'validation', direction: 'within' },
  },
  {
    id: 'policyContext',
    label: 'Policy',
    icon: BookOpen,
    defaultPosition: { referencePanel: 'outline', direction: 'within' },
  },
  {
    id: 'complianceMapping',
    label: 'Compliance',
    icon: Scale,
    defaultPosition: { referencePanel: 'validation', direction: 'within' },
  },
  {
    id: 'changeAlerts',
    label: 'Changes',
    icon: AlertTriangle,
    defaultPosition: { referencePanel: 'validation', direction: 'within' },
  },
  {
    id: 'reviewComments',
    label: 'Comments',
    icon: MessageSquare,
    defaultPosition: { referencePanel: 'validation', direction: 'within' },
  },
  {
    id: 'contractClauses',
    label: 'Clauses',
    icon: Gavel,
    defaultPosition: { referencePanel: 'validation', direction: 'within' },
  },
];
