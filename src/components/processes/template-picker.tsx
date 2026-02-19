"use client";

import { useState } from "react";
import { api } from "@/lib/utils/api-client";
import { GRC_PROCESS_TEMPLATES } from "@/lib/constants/grc-process-templates";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

const frequencyLabels: Record<string, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  semi_annual: 'Semi-Annual',
  annual: 'Annual',
};

interface TemplatePickerProps {
  onCreated: () => void;
  onCancel: () => void;
}

export function TemplatePicker({ onCreated, onCancel }: TemplatePickerProps) {
  const [creating, setCreating] = useState<string | null>(null);

  const createFromTemplate = async (template: typeof GRC_PROCESS_TEMPLATES[0]) => {
    setCreating(template.title);
    await api.post("/processes", {
      title: template.title,
      frequency: template.frequency,
      category: template.category,
      checklist_template: template.checklist_template,
    });
    setCreating(null);
    onCreated();
  };

  // Group by frequency
  const grouped: Record<string, typeof GRC_PROCESS_TEMPLATES> = {};
  for (const t of GRC_PROCESS_TEMPLATES) {
    if (!grouped[t.frequency]) grouped[t.frequency] = [];
    grouped[t.frequency].push(t);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Choose a Template</CardTitle>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6 max-h-[60vh] overflow-y-auto">
          {Object.entries(grouped).map(([freq, templates]) => (
            <div key={freq}>
              <h3 className="font-semibold text-sm text-muted-foreground mb-2">
                {frequencyLabels[freq] ?? freq}
              </h3>
              <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
                {templates.map((t) => (
                  <button
                    key={t.title}
                    onClick={() => createFromTemplate(t)}
                    disabled={creating !== null}
                    className="text-left border rounded-lg p-3 hover:border-brand/50 transition-colors disabled:opacity-50"
                  >
                    <div className="font-medium text-sm mb-1">{t.title}</div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">{t.category}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {t.checklist_template.length} items
                      </span>
                    </div>
                    {creating === t.title && (
                      <span className="text-xs text-brand mt-1 block">Creating...</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
