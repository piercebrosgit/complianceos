"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { WizardProgress } from "@/components/policies/wizard/wizard-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { POLICY_DOMAINS, DOMAIN_PRESETS } from "@/lib/constants/policy-domains";
import { loadWizardData, saveWizardData, POLICY_WIZARD_STORAGE_KEY, POLICY_WIZARD_LABELS } from "@/lib/utils/wizard-persistence";

export default function CreatePolicyPhase3Page() {
  const router = useRouter();

  const [department, setDepartment] = useState("");
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const data = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    if (data.department) setDepartment(data.department as string);
    if (Array.isArray(data.selected_domains)) {
      setSelectedDomains(data.selected_domains as string[]);
    }
    setLoaded(true);
  }, []);

  function toggleDomain(id: string) {
    setSelectedDomains((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  }

  function applyPreset(presetKey: string) {
    const preset = DOMAIN_PRESETS[presetKey];
    if (!preset) return;
    setSelectedDomains(preset.domains);
  }

  function handleBack() {
    const existing = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    saveWizardData(POLICY_WIZARD_STORAGE_KEY, {
      ...existing,
      department,
      selected_domains: selectedDomains,
    });
    router.push("/policies/new/phase-2");
  }

  function handleNext() {
    const existing = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    saveWizardData(POLICY_WIZARD_STORAGE_KEY, {
      ...existing,
      department,
      selected_domains: selectedDomains,
    });
    router.push("/policies/new/phase-4");
  }

  const canProceed = selectedDomains.length > 0;

  if (!loaded) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Create Policy</h1>
        <p className="text-muted-foreground">
          Step 3 of 6: Scope & Context
        </p>
      </div>

      <WizardProgress
        currentStep={2}
        totalSteps={6}
        labels={POLICY_WIZARD_LABELS}
      />

      <Card>
        <CardHeader>
          <CardTitle>Scope & Context</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="department">Department</Label>
            <Input
              id="department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Information Security, IT, Legal"
            />
            <p className="text-xs text-muted-foreground">
              The department that will own these policies
            </p>
          </div>

          <div className="space-y-3">
            <Label>Quick Presets</Label>
            <div className="flex flex-wrap gap-2">
              {Object.entries(DOMAIN_PRESETS).map(([key, preset]) => (
                <Button
                  key={key}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPreset(key)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label>
              Policy Domains{" "}
              <span className="text-muted-foreground font-normal">
                ({selectedDomains.length} selected)
              </span>
            </Label>
            <div className="flex flex-wrap gap-2">
              {POLICY_DOMAINS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleDomain(d.id)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                    selectedDomains.includes(d.id)
                      ? "bg-brand text-white border-brand"
                      : "bg-transparent border-border text-muted-foreground hover:border-brand/50"
                  }`}
                  title={d.description}
                >
                  {d.label}
                </button>
              ))}
            </div>
            {selectedDomains.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Select at least one policy domain to continue
              </p>
            )}
          </div>

          <div className="flex justify-between pt-4">
            <Button variant="outline" onClick={handleBack}>
              Back
            </Button>
            <Button onClick={handleNext} disabled={!canProceed}>
              Next
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
