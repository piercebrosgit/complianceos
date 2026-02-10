'use client';

import { Check, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCreationStore } from '@/lib/stores/creation-store';
import { DEFAULT_TEMPLATES } from '@/lib/constants/default-templates';

export function TemplatePicker() {
  const { docType, templateId, setTemplate } = useCreationStore();

  const templates = DEFAULT_TEMPLATES.filter((t) => t.doc_type === docType);

  if (templates.length === 0) return null;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Template (Optional)</h2>
      <p className="text-sm text-muted-foreground">
        Choose a template for a pre-built outline, or skip to create from scratch.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* No template option */}
        <button
          onClick={() => setTemplate(null)}
          className={cn(
            'flex items-start gap-3 rounded-lg border-2 p-4 text-left transition-all min-h-[48px]',
            'hover:border-blue-600/50 hover:bg-accent',
            templateId === null
              ? 'border-blue-600 bg-blue-600/5'
              : 'border-border'
          )}
        >
          <FileText className="h-5 w-5 text-muted-foreground mt-0.5" />
          <div>
            <h3 className="font-medium">Start from scratch</h3>
            <p className="text-sm text-muted-foreground">
              Create your own outline during the planning phase
            </p>
          </div>
          {templateId === null && (
            <Check className="h-5 w-5 text-blue-600 ml-auto" />
          )}
        </button>

        {/* Template options */}
        {templates.map((template) => (
          <button
            key={template.id}
            onClick={() => setTemplate(template.id)}
            className={cn(
              'flex items-start gap-3 rounded-lg border-2 p-4 text-left transition-all min-h-[48px]',
              'hover:border-blue-600/50 hover:bg-accent',
              templateId === template.id
                ? 'border-blue-600 bg-blue-600/5'
                : 'border-border'
            )}
          >
            <FileText className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h3 className="font-medium">{template.name}</h3>
              <p className="text-sm text-muted-foreground">
                {template.description}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {template.sections.length} sections
              </p>
            </div>
            {templateId === template.id && (
              <Check className="h-5 w-5 text-blue-600 ml-auto" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
