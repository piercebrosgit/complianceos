"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { WizardProgress } from "@/components/policies/wizard/wizard-progress";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { loadWizardData, saveWizardData, POLICY_WIZARD_STORAGE_KEY, POLICY_WIZARD_LABELS } from "@/lib/utils/wizard-persistence";

const CLOUD_PROVIDERS = ["AWS", "Azure", "GCP", "Other"];
const INFRASTRUCTURE_TYPES = [
  { value: "cloud", label: "Cloud" },
  { value: "hybrid", label: "Hybrid" },
  { value: "on-prem", label: "On-Premises" },
];

export default function CreatePolicyPhase4Page() {
  const router = useRouter();

  const [cloudProviders, setCloudProviders] = useState<string[]>([]);
  const [infrastructureType, setInfrastructureType] = useState("");
  const [keySystems, setKeySystems] = useState("");
  const [encryptionStandards, setEncryptionStandards] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const data = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    if (Array.isArray(data.cloud_providers)) {
      setCloudProviders(data.cloud_providers as string[]);
    }
    if (data.infrastructure_type)
      setInfrastructureType(data.infrastructure_type as string);
    if (data.key_systems) setKeySystems(data.key_systems as string);
    if (data.encryption_standards)
      setEncryptionStandards(data.encryption_standards as string);
    setLoaded(true);
  }, []);

  function toggleCloudProvider(provider: string) {
    setCloudProviders((prev) =>
      prev.includes(provider)
        ? prev.filter((p) => p !== provider)
        : [...prev, provider]
    );
  }

  function handleBack() {
    const existing = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    saveWizardData(POLICY_WIZARD_STORAGE_KEY, {
      ...existing,
      cloud_providers: cloudProviders,
      infrastructure_type: infrastructureType,
      key_systems: keySystems,
      encryption_standards: encryptionStandards,
    });
    router.push("/policies/new/phase-3");
  }

  function handleNext() {
    const existing = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    saveWizardData(POLICY_WIZARD_STORAGE_KEY, {
      ...existing,
      cloud_providers: cloudProviders,
      infrastructure_type: infrastructureType,
      key_systems: keySystems,
      encryption_standards: encryptionStandards,
    });
    router.push("/policies/new/phase-5");
  }

  if (!loaded) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Create Policy</h1>
        <p className="text-muted-foreground">
          Step 4 of 6: Technology & Infrastructure
        </p>
      </div>

      <WizardProgress
        currentStep={3}
        totalSteps={6}
        labels={POLICY_WIZARD_LABELS}
      />

      <Card>
        <CardHeader>
          <CardTitle>Technology & Infrastructure</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-sm text-muted-foreground">
            This section is most relevant for security and IT-related policy
            domains. Fill in what applies to your organization.
          </p>

          <div className="space-y-3">
            <Label>Cloud Providers</Label>
            <div className="flex flex-wrap gap-2">
              {CLOUD_PROVIDERS.map((provider) => (
                <button
                  key={provider}
                  type="button"
                  onClick={() => toggleCloudProvider(provider)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                    cloudProviders.includes(provider)
                      ? "bg-brand text-white border-brand"
                      : "bg-transparent border-border text-muted-foreground hover:border-brand/50"
                  }`}
                >
                  {provider}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="infrastructure_type">Infrastructure Type</Label>
            <Select
              value={infrastructureType}
              onValueChange={setInfrastructureType}
            >
              <SelectTrigger id="infrastructure_type">
                <SelectValue placeholder="Select infrastructure type" />
              </SelectTrigger>
              <SelectContent>
                {INFRASTRUCTURE_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="key_systems">Key Systems</Label>
            <Textarea
              id="key_systems"
              value={keySystems}
              onChange={(e) => setKeySystems(e.target.value)}
              placeholder="e.g. ERP (SAP), CRM (Salesforce), HRIS (Workday), custom microservices..."
              rows={3}
            />
            <p className="text-xs text-muted-foreground">
              List your critical business systems and applications
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="encryption_standards">Encryption Standards</Label>
            <Input
              id="encryption_standards"
              value={encryptionStandards}
              onChange={(e) => setEncryptionStandards(e.target.value)}
              placeholder="e.g. AES-256, TLS 1.3, RSA-2048"
            />
            <p className="text-xs text-muted-foreground">
              Current or required encryption standards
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
