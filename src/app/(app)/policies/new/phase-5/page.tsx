"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { WizardProgress } from "@/components/policies/wizard/wizard-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadWizardData, saveWizardData, POLICY_WIZARD_STORAGE_KEY, POLICY_WIZARD_LABELS } from "@/lib/utils/wizard-persistence";

export default function CreatePolicyPhase5Page() {
  const router = useRouter();

  const [securityTeamSize, setSecurityTeamSize] = useState("");
  const [keyRoles, setKeyRoles] = useState("");
  const [existingProcedures, setExistingProcedures] = useState("");
  const [trainingRequirements, setTrainingRequirements] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const data = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    if (data.security_team_size)
      setSecurityTeamSize(data.security_team_size as string);
    if (data.key_roles) setKeyRoles(data.key_roles as string);
    if (data.existing_procedures)
      setExistingProcedures(data.existing_procedures as string);
    if (data.training_requirements)
      setTrainingRequirements(data.training_requirements as string);
    setLoaded(true);
  }, []);

  function handleBack() {
    const existing = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    saveWizardData(POLICY_WIZARD_STORAGE_KEY, {
      ...existing,
      security_team_size: securityTeamSize,
      key_roles: keyRoles,
      existing_procedures: existingProcedures,
      training_requirements: trainingRequirements,
    });
    router.push("/policies/new/phase-4");
  }

  function handleNext() {
    const existing = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    saveWizardData(POLICY_WIZARD_STORAGE_KEY, {
      ...existing,
      security_team_size: securityTeamSize,
      key_roles: keyRoles,
      existing_procedures: existingProcedures,
      training_requirements: trainingRequirements,
    });
    router.push("/policies/new/phase-6");
  }

  if (!loaded) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Create Policy</h1>
        <p className="text-muted-foreground">
          Step 5 of 6: People & Processes
        </p>
      </div>

      <WizardProgress
        currentStep={4}
        totalSteps={6}
        labels={POLICY_WIZARD_LABELS}
      />

      <Card>
        <CardHeader>
          <CardTitle>People & Processes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="security_team_size">
              Security / Compliance Team Size
            </Label>
            <Input
              id="security_team_size"
              value={securityTeamSize}
              onChange={(e) => setSecurityTeamSize(e.target.value)}
              placeholder="e.g. 5, 10-15, 20+"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="key_roles">Key Roles</Label>
            <Textarea
              id="key_roles"
              value={keyRoles}
              onChange={(e) => setKeyRoles(e.target.value)}
              placeholder="e.g. CISO, DPO, Compliance Officer, IT Director, Security Analyst..."
              rows={3}
            />
            <p className="text-xs text-muted-foreground">
              List the key security and compliance roles in your organization
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="existing_procedures">Existing Procedures</Label>
            <Textarea
              id="existing_procedures"
              value={existingProcedures}
              onChange={(e) => setExistingProcedures(e.target.value)}
              placeholder="Describe any existing security or compliance procedures already in place..."
              rows={4}
            />
            <p className="text-xs text-muted-foreground">
              Brief summary of current procedures the new policies should
              complement
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="training_requirements">
              Training Requirements
            </Label>
            <Textarea
              id="training_requirements"
              value={trainingRequirements}
              onChange={(e) => setTrainingRequirements(e.target.value)}
              placeholder="e.g. Annual security awareness, GDPR training for data handlers, incident response drills..."
              rows={3}
            />
            <p className="text-xs text-muted-foreground">
              Training or awareness programs that need to be addressed in
              policies
            </p>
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
