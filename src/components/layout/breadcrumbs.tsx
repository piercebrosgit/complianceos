"use client";

import { usePathname } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import React from "react";
import { useDocumentStore } from "@/lib/stores/document-store";

const routeLabels: Record<string, string> = {
  // Core
  dashboard: "Dashboard",

  // Policies & Documents
  policies: "Policies",
  documents: "Documents",
  editor: "Editor",
  templates: "Templates",

  // Compliance
  compliance: "Compliance",
  gaps: "Gap Analysis",
  mappings: "Control Mappings",
  assessments: "Assessments",
  feeds: "Regulatory Feeds",

  // Regulations & Standards
  regulations: "Regulations & Standards",
  standards: "Standards",

  // Third Party
  vendors: "Vendors",
  contracts: "Contracts",
  questionnaires: "Questionnaires",
  import: "Import",

  // Risk & Monitoring
  risks: "Risk Register",
  monitor: "Change Monitor",
  audit: "Audit Trail",

  // Training
  training: "Training",
  courses: "Courses",
  assignments: "Assignments",
  take: "Take Course",

  // Setup & System
  onboarding: "Onboarding",
  settings: "Settings",
  admin: "Org Admin",
  "system-admin": "System Admin",
};

const hrefOverrides: Record<string, string> = {
  "/standards": "/regulations?tab=standards",
};

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const currentDocument = useDocumentStore((s) => s.currentDocument);

  if (segments.length === 0) return null;

  const breadcrumbs = segments.map((segment, index) => {
    const rawHref = "/" + segments.slice(0, index + 1).join("/");
    const href = hrefOverrides[rawHref] ?? rawHref;
    const isLast = index === segments.length - 1;

    // Use the document title when the segment is a document ID
    let label = routeLabels[segment];
    if (!label && index > 0 && segments[index - 1] === "documents" && currentDocument?.title) {
      label = currentDocument.title;
    }
    // Standards detail pages — show parent as "Regulations & Standards"
    if (!label && index > 0 && segments[index - 1] === "standards") {
      label = decodeURIComponent(segment);
    }
    label = label || decodeURIComponent(segment);

    return { href, label, isLast, key: rawHref };
  });

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {breadcrumbs.map((crumb, i) => (
          <React.Fragment key={crumb.key}>
            {i > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {crumb.isLast ? (
                <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink href={crumb.href}>{crumb.label}</BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </React.Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
