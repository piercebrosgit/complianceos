"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { WizardProgress } from "@/components/policies/wizard/wizard-progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sparkles, Loader2 } from "lucide-react";
import { POLICY_DOMAINS } from "@/lib/constants/policy-domains";
import { COMPLIANCE_FRAMEWORKS } from "@/lib/constants/compliance-frameworks";
import { api } from "@/lib/utils/api-client";
import { toast } from "sonner";
import { loadWizardData, clearWizardData, POLICY_WIZARD_STORAGE_KEY, POLICY_WIZARD_LABELS } from "@/lib/utils/wizard-persistence";

interface WizardData {
  company_name?: string;
  industry?: string;
  employee_count?: string;
  countries?: string;
  website?: string;
  compliance_frameworks?: string[];
  department?: string;
  selected_domains?: string[];
  cloud_providers?: string[];
  infrastructure_type?: string;
  key_systems?: string;
  encryption_standards?: string;
  security_team_size?: string;
  key_roles?: string;
  existing_procedures?: string;
  training_requirements?: string;
}

interface Department {
  id: string;
  name: string;
}

interface CreatedPolicy {
  id: string;
  title: string;
  domain: string;
}

function getDomainLabel(domainId: string): string {
  return (
    POLICY_DOMAINS.find((d) => d.id === domainId)?.label ?? domainId
  );
}

function getFrameworkLabel(frameworkId: string): string {
  return (
    COMPLIANCE_FRAMEWORKS.find((f) => f.id === frameworkId)?.label ??
    frameworkId
  );
}

function getFrameworksForDomain(
  domainId: string,
  selectedFrameworkIds: string[]
): string[] {
  return COMPLIANCE_FRAMEWORKS.filter(
    (fw) =>
      selectedFrameworkIds.includes(fw.id) && fw.domains.includes(domainId)
  ).map((fw) => fw.label);
}

export default function CreatePolicyPhase6Page() {
  const router = useRouter();

  const [wizardData, setWizardData] = useState<WizardData>({});
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");
  const [generating, setGenerating] = useState(false);
  const [createdPolicies, setCreatedPolicies] = useState<CreatedPolicy[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [generatingContentFor, setGeneratingContentFor] = useState<string[]>([]);

  const fetchDepartments = useCallback(async () => {
    const { data } = await api.get<Department[]>("/departments");
    if (data) setDepartments(data);
  }, []);

  useEffect(() => {
    const data = loadWizardData(POLICY_WIZARD_STORAGE_KEY) as WizardData;
    setWizardData(data);
    setLoaded(true);
    fetchDepartments();
  }, [fetchDepartments]);

  async function handleGenerate() {
    if (!selectedDepartmentId) {
      toast.error("Please select a department before generating policies.");
      return;
    }

    const domains = wizardData.selected_domains ?? [];
    if (domains.length === 0) {
      toast.error("No domains selected. Go back to Phase 3 and select domains.");
      return;
    }

    setGenerating(true);
    setErrors([]);
    const created: CreatedPolicy[] = [];
    const errorList: string[] = [];

    const policyProfile: Record<string, unknown> = {
      company_name: wizardData.company_name,
      industry: wizardData.industry,
      employee_count: wizardData.employee_count,
      countries: wizardData.countries,
      website: wizardData.website,
      cloud_providers: wizardData.cloud_providers,
      infrastructure_type: wizardData.infrastructure_type,
      key_systems: wizardData.key_systems,
      encryption_standards: wizardData.encryption_standards,
      security_team_size: wizardData.security_team_size,
      key_roles: wizardData.key_roles,
      existing_procedures: wizardData.existing_procedures,
      training_requirements: wizardData.training_requirements,
    };

    for (const domainId of domains) {
      const title = `${getDomainLabel(domainId)} Policy`;
      const frameworkIds = (wizardData.compliance_frameworks ?? []).filter(
        (fwId) =>
          COMPLIANCE_FRAMEWORKS.find((fw) => fw.id === fwId)?.domains.includes(
            domainId
          )
      );

      const { data, error } = await api.post<CreatedPolicy>("/policies", {
        department_id: selectedDepartmentId,
        domain: domainId,
        title,
        description: `${title} for ${wizardData.company_name || "the organization"}`,
        compliance_frameworks: frameworkIds,
        policy_profile: policyProfile,
      });

      if (error) {
        errorList.push(`${getDomainLabel(domainId)}: ${error}`);
      } else if (data) {
        created.push(data);
      }
    }

    setCreatedPolicies(created);
    setErrors(errorList);
    setGenerating(false);

    if (created.length > 0 && errorList.length === 0) {
      toast.success(`Created ${created.length} policies successfully.`);
    } else if (created.length > 0) {
      toast.warning(
        `Created ${created.length} policies, but ${errorList.length} failed.`
      );
    } else {
      toast.error("Failed to create any policies.");
    }
  }

  function handleStartOver() {
    clearWizardData(POLICY_WIZARD_STORAGE_KEY);
    router.push("/policies/new/phase-1");
  }

  function handleBack() {
    router.push("/policies/new/phase-5");
  }

  if (!loaded) return null;

  const domains = wizardData.selected_domains ?? [];
  const frameworks = wizardData.compliance_frameworks ?? [];
  const hasResults = createdPolicies.length > 0 || errors.length > 0;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Create Policy</h1>
        <p className="text-muted-foreground">
          Step 6 of 6: Review & Generate
        </p>
      </div>

      <WizardProgress
        currentStep={5}
        totalSteps={6}
        labels={POLICY_WIZARD_LABELS}
      />

      {/* Success state */}
      {hasResults && (
        <Card>
          <CardHeader>
            <CardTitle>
              {errors.length === 0 ? "Policies Created" : "Generation Results"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {createdPolicies.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  {createdPolicies.length} policies created successfully:
                </p>
                <div className="space-y-2">
                  {createdPolicies.map((p) => {
                    const isGenContent = generatingContentFor.includes(p.id);
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-lg border p-3"
                      >
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">
                            {getDomainLabel(p.domain)}
                          </Badge>
                          <span className="text-sm font-medium">{p.title}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isGenContent}
                            onClick={async () => {
                              setGeneratingContentFor((prev) => [...prev, p.id]);
                              const { error } = await api.post<{ documentId: string }>(
                                `/policies/${p.id}/generate`
                              );
                              setGeneratingContentFor((prev) =>
                                prev.filter((id) => id !== p.id)
                              );
                              if (error) {
                                toast.error(`${getDomainLabel(p.domain)}: ${error}`);
                              } else {
                                toast.success(`${getDomainLabel(p.domain)} content generation started.`);
                              }
                            }}
                          >
                            {isGenContent ? (
                              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                            ) : (
                              <Sparkles className="h-4 w-4 mr-1" />
                            )}
                            Generate
                          </Button>
                          <Link href={`/policies/${p.id}`}>
                            <Button variant="outline" size="sm">
                              View
                            </Button>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {errors.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-destructive">
                  {errors.length} policies failed to create:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  {errors.map((err, i) => (
                    <li key={i} className="text-sm text-destructive">
                      {err}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-between pt-4">
              <Button variant="outline" onClick={handleStartOver}>
                Start Over
              </Button>
              <Link href="/policies">
                <Button>View All Policies</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Review state */}
      {!hasResults && (
        <>
          {/* Organization summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Organization</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {wizardData.company_name && (
                  <>
                    <dt className="text-muted-foreground">Company</dt>
                    <dd>{wizardData.company_name}</dd>
                  </>
                )}
                {wizardData.industry && (
                  <>
                    <dt className="text-muted-foreground">Industry</dt>
                    <dd>{wizardData.industry}</dd>
                  </>
                )}
                {wizardData.employee_count && (
                  <>
                    <dt className="text-muted-foreground">Employees</dt>
                    <dd>{wizardData.employee_count}</dd>
                  </>
                )}
                {wizardData.countries && (
                  <>
                    <dt className="text-muted-foreground">Countries</dt>
                    <dd>{wizardData.countries}</dd>
                  </>
                )}
                {wizardData.website && (
                  <>
                    <dt className="text-muted-foreground">Website</dt>
                    <dd>{wizardData.website}</dd>
                  </>
                )}
              </dl>
            </CardContent>
          </Card>

          {/* Compliance frameworks */}
          {frameworks.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Compliance Frameworks
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {frameworks.map((fwId) => (
                    <Badge key={fwId} variant="outline">
                      {getFrameworkLabel(fwId)}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tech & People summary */}
          {(wizardData.infrastructure_type ||
            wizardData.cloud_providers?.length ||
            wizardData.security_team_size) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Technology & People
                </CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  {wizardData.cloud_providers &&
                    wizardData.cloud_providers.length > 0 && (
                      <>
                        <dt className="text-muted-foreground">Cloud</dt>
                        <dd>{wizardData.cloud_providers.join(", ")}</dd>
                      </>
                    )}
                  {wizardData.infrastructure_type && (
                    <>
                      <dt className="text-muted-foreground">
                        Infrastructure
                      </dt>
                      <dd className="capitalize">
                        {wizardData.infrastructure_type}
                      </dd>
                    </>
                  )}
                  {wizardData.security_team_size && (
                    <>
                      <dt className="text-muted-foreground">Team Size</dt>
                      <dd>{wizardData.security_team_size}</dd>
                    </>
                  )}
                </dl>
              </CardContent>
            </Card>
          )}

          {/* Department selector */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assign Department</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Select the department that will own these policies. This is
                required to create policies.
              </p>
              <div className="space-y-2">
                <Label htmlFor="department_select">Department</Label>
                {departments.length > 0 ? (
                  <Select
                    value={selectedDepartmentId}
                    onValueChange={setSelectedDepartmentId}
                  >
                    <SelectTrigger id="department_select">
                      <SelectValue placeholder="Select a department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No departments found. Create a department first from the
                    settings page.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Policies to create */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Policies to Create ({domains.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {domains.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No domains selected. Go back to Phase 3 to select policy
                  domains.
                </p>
              ) : (
                <div className="space-y-3">
                  {domains.map((domainId) => {
                    const applicableFrameworks = getFrameworksForDomain(
                      domainId,
                      frameworks
                    );
                    return (
                      <div
                        key={domainId}
                        className="flex items-start justify-between rounded-lg border p-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">
                              {getDomainLabel(domainId)} Policy
                            </span>
                            <Badge variant="secondary" className="text-xs">
                              {getDomainLabel(domainId)}
                            </Badge>
                          </div>
                          {applicableFrameworks.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {applicableFrameworks.map((fw) => (
                                <Badge
                                  key={fw}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {fw}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-between">
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleBack}>
                Back
              </Button>
              <Button variant="ghost" onClick={handleStartOver}>
                Start Over
              </Button>
            </div>
            <Button
              onClick={handleGenerate}
              disabled={
                generating ||
                domains.length === 0 ||
                !selectedDepartmentId
              }
            >
              {generating
                ? "Generating..."
                : `Generate ${domains.length} ${domains.length === 1 ? "Policy" : "Policies"}`}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
