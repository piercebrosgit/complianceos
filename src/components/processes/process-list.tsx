"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/utils/api-client";
import type { GrcProcess } from "@/types/grc-process";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TemplatePicker } from "./template-picker";
import { Plus, Calendar } from "lucide-react";

const frequencyOrder = ['daily', 'weekly', 'monthly', 'quarterly', 'semi_annual', 'annual'];
const frequencyLabels: Record<string, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  semi_annual: 'Semi-Annual',
  annual: 'Annual',
};

export function ProcessList() {
  const [processes, setProcesses] = useState<GrcProcess[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPicker, setShowPicker] = useState(false);

  const load = () => {
    api.get<GrcProcess[]>("/processes").then(({ data }) => {
      setProcesses(data ?? []);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  const grouped = frequencyOrder.reduce((acc, freq) => {
    const items = processes.filter((p) => p.frequency === freq);
    if (items.length > 0) acc[freq] = items;
    return acc;
  }, {} as Record<string, GrcProcess[]>);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">GRC Processes</h1>
        <Button onClick={() => setShowPicker(true)}>
          <Plus className="h-4 w-4 mr-2" /> New Process
        </Button>
      </div>

      {showPicker && (
        <div className="mb-6">
          <TemplatePicker onCreated={() => { setShowPicker(false); load(); }} onCancel={() => setShowPicker(false)} />
        </div>
      )}

      {loading ? (
        <p className="text-muted-foreground text-center py-8">Loading...</p>
      ) : processes.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">
          No processes yet. Create one from a template to get started.
        </p>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([freq, items]) => (
            <div key={freq}>
              <h2 className="text-lg font-semibold mb-3">{frequencyLabels[freq] ?? freq}</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {items.map((p) => (
                  <Link key={p.id} href={`/processes/${p.id}`}>
                    <Card className="hover:border-brand/50 transition-colors cursor-pointer">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">{p.title}</CardTitle>
                          <Badge variant="outline">{frequencyLabels[p.frequency]}</Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          {p.category && <span>{p.category}</span>}
                          {p.next_due_at && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Due: {new Date(p.next_due_at).toLocaleDateString()}
                            </span>
                          )}
                          <span>{(p.checklist_template as unknown[]).length} items</span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
