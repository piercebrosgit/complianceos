"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { WizardProgress } from "@/components/policies/wizard/wizard-progress";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { COMPLIANCE_FRAMEWORKS } from "@/lib/constants/compliance-frameworks";
import { loadWizardData, saveWizardData, POLICY_WIZARD_STORAGE_KEY, POLICY_WIZARD_LABELS } from "@/lib/utils/wizard-persistence";

export default function CreatePolicyPhase2Page() {
  const router = useRouter();

  const [selectedFrameworks, setSelectedFrameworks] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const data = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    if (Array.isArray(data.compliance_frameworks)) {
      setSelectedFrameworks(data.compliance_frameworks as string[]);
    }
    setLoaded(true);
  }, []);

  function toggleFramework(id: string) {
    setSelectedFrameworks((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  }

  function handleBack() {
    const existing = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    saveWizardData(POLICY_WIZARD_STORAGE_KEY, { ...existing, compliance_frameworks: selectedFrameworks });
    router.push("/policies/new/phase-1");
  }

  function handleNext() {
    const existing = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    saveWizardData(POLICY_WIZARD_STORAGE_KEY, { ...existing, compliance_frameworks: selectedFrameworks });
    router.push("/policies/new/phase-3");
  }

  if (!loaded) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Create Policy</h1>
        <p className="text-muted-foreground">
          Step 2 of 6: Compliance & Regulatory
        </p>
      </div>

      <WizardProgress
        currentStep={1}
        totalSteps={6}
        labels={POLICY_WIZARD_LABELS}
      />

      <Card>
        <CardHeader>
          <CardTitle>Compliance Frameworks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Select the compliance frameworks your organization needs to adhere
            to. This helps determine which policy domains are required.
          </p>

          <div className="grid gap-3">
            {COMPLIANCE_FRAMEWORKS.map((fw) => (
              <label
                key={fw.id}
                className="flex items-start gap-3 rounded-lg border p-4 cursor-pointer transition-colors hover:bg-muted/50"
              >
                <Checkbox
                  checked={selectedFrameworks.includes(fw.id)}
                  onCheckedChange={() => toggleFramework(fw.id)}
                  className="mt-0.5"
                />
                <div className="space-y-1">
                  <Label className="cursor-pointer font-medium">
                    {fw.label}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {fw.description}
                  </p>
                </div>
              </label>
            ))}
          </div>

          <div className="flex justify-between pt-4">
            <Button variant="outline" onClick={handleBack}>
              Back
            </Button>
            <Button onClick={handleNext}>Next</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
