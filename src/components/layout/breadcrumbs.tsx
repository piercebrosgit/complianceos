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

const routeLabels: Record<string, string> = {
  dashboard: "Dashboard",
  projects: "Projects",
  documents: "Documents",
  new: "New Document",
  "phase-1": "Choose Type",
  "phase-2": "Details & Context",
  "phase-3": "Review & Generate",
  templates: "Templates",
  settings: "Settings",
  help: "Help",
};

/**
 * Some breadcrumb segments don't have their own page. Map them to
 * a real route so users don't land on a 404.
 */
const hrefOverrides: Record<string, string> = {
  "/documents/new": "/documents/new/phase-1",
};

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null;

  const breadcrumbs = segments.map((segment, index) => {
    const rawHref = "/" + segments.slice(0, index + 1).join("/");
    const href = hrefOverrides[rawHref] ?? rawHref;
    const label = routeLabels[segment] || decodeURIComponent(segment);
    const isLast = index === segments.length - 1;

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
