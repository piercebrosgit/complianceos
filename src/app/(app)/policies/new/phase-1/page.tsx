"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { WizardProgress } from "@/components/policies/wizard/wizard-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { loadWizardData, saveWizardData, POLICY_WIZARD_STORAGE_KEY, POLICY_WIZARD_LABELS } from "@/lib/utils/wizard-persistence";

const INDUSTRIES = [
  "Technology",
  "Healthcare",
  "Finance & Banking",
  "Insurance",
  "Government",
  "Education",
  "Manufacturing",
  "Retail & E-commerce",
  "Energy & Utilities",
  "Telecommunications",
  "Legal Services",
  "Consulting",
  "Non-profit",
  "Other",
];

const EMPLOYEE_COUNTS = ["1-50", "51-200", "201-1000", "1000+"];

export default function CreatePolicyPhase1Page() {
  const router = useRouter();

  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [employeeCount, setEmployeeCount] = useState("");
  const [countries, setCountries] = useState("");
  const [website, setWebsite] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const data = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    if (data.company_name) setCompanyName(data.company_name as string);
    if (data.industry) setIndustry(data.industry as string);
    if (data.employee_count) setEmployeeCount(data.employee_count as string);
    if (data.countries) setCountries(data.countries as string);
    if (data.website) setWebsite(data.website as string);
    setLoaded(true);
  }, []);

  function handleNext() {
    const existing = loadWizardData(POLICY_WIZARD_STORAGE_KEY);
    saveWizardData(POLICY_WIZARD_STORAGE_KEY, {
      ...existing,
      company_name: companyName,
      industry,
      employee_count: employeeCount,
      countries,
      website: website || undefined,
    });
    router.push("/policies/new/phase-2");
  }

  const canProceed = companyName.trim() && industry && employeeCount && countries.trim();

  if (!loaded) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Create Policy</h1>
        <p className="text-muted-foreground">
          Step 1 of 6: Organization Profile
        </p>
      </div>

      <WizardProgress
        currentStep={0}
        totalSteps={6}
        labels={POLICY_WIZARD_LABELS}
      />

      <Card>
        <CardHeader>
          <CardTitle>Organization Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="company_name">Company Name</Label>
            <Input
              id="company_name"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme Corp"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="industry">Industry</Label>
            <Select value={industry} onValueChange={setIndustry}>
              <SelectTrigger id="industry">
                <SelectValue placeholder="Select industry" />
              </SelectTrigger>
              <SelectContent>
                {INDUSTRIES.map((ind) => (
                  <SelectItem key={ind} value={ind}>
                    {ind}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="employee_count">Employee Count</Label>
            <Select value={employeeCount} onValueChange={setEmployeeCount}>
              <SelectTrigger id="employee_count">
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                {EMPLOYEE_COUNTS.map((count) => (
                  <SelectItem key={count} value={count}>
                    {count}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="countries">
              Countries of Operation
            </Label>
            <Input
              id="countries"
              value={countries}
              onChange={(e) => setCountries(e.target.value)}
              placeholder="US, UK, Germany (comma-separated)"
            />
            <p className="text-xs text-muted-foreground">
              Comma-separated list of countries where you operate
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="website">Website (optional)</Label>
            <Input
              id="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://example.com"
              type="url"
            />
          </div>

          <div className="flex justify-end pt-4">
            <Button onClick={handleNext} disabled={!canProceed}>
              Next
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
