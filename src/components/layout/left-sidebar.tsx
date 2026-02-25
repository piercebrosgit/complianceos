"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  FolderOpen,
  FileText,
  BookTemplate,
  Settings,
  PanelLeftClose,
  PanelLeft,
  PenLine,
  Shield,
  ClipboardCheck,
  Radar,
  FileSignature,
  Scale,
  ClipboardList,
  Building2,
  ShieldAlert,
  ScrollText,
  ShieldCheck,
  Wrench,
  ChevronDown,
  ChevronRight,
  Rss,
  Wand2,
  SearchCheck,
  GraduationCap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useSidebarStore } from "@/lib/stores/sidebar-store";
import { useDocumentStore } from "@/lib/stores/document-store";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/lib/hooks/use-auth";
import type { LucideIcon } from "lucide-react";

/* ─── nav item type ─── */
interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/* ─── collapsible group definition ─── */
interface NavGroupDef {
  label: string;
  icon: LucideIcon;
  basePaths: string[];
  items: NavItem[];
}

/* ─── grouped navigation structure ─── */
const collapsibleGroups: NavGroupDef[] = [
  {
    label: "Policies & Documents",
    icon: FolderOpen,
    basePaths: ["/policies", "/documents", "/editor", "/templates"],
    items: [
      { href: "/policies", label: "Policies", icon: Shield },
      { href: "/documents", label: "Documents", icon: FolderOpen },
      { href: "/editor", label: "Document Editor", icon: PenLine },
      { href: "/templates", label: "Templates", icon: BookTemplate },
    ],
  },
  {
    label: "Compliance",
    icon: ClipboardCheck,
    basePaths: ["/compliance", "/regulations", "/standards"],
    items: [
      { href: "/compliance", label: "Compliance Overview", icon: ClipboardCheck },
      { href: "/compliance/gaps", label: "Gap Analysis", icon: SearchCheck },
      { href: "/regulations", label: "Regulations & Standards", icon: Scale },
    ],
  },
  {
    label: "Third Party",
    icon: Building2,
    basePaths: ["/vendors", "/contracts", "/questionnaires"],
    items: [
      { href: "/vendors", label: "Vendors", icon: Building2 },
      { href: "/contracts", label: "Contracts", icon: FileSignature },
      { href: "/questionnaires", label: "Questionnaires", icon: ClipboardList },
    ],
  },
  {
    label: "Risk & Monitoring",
    icon: ShieldAlert,
    basePaths: ["/risks", "/compliance/feeds", "/monitor", "/settings/audit"],
    items: [
      { href: "/risks", label: "Risk Register", icon: ShieldAlert },
      { href: "/compliance/feeds", label: "Regulatory Feeds", icon: Rss },
      { href: "/monitor", label: "Change Monitor", icon: Radar },
      { href: "/settings/audit", label: "Audit Trail", icon: ScrollText },
    ],
  },
  {
    label: "Training",
    icon: GraduationCap,
    basePaths: ["/training"],
    items: [
      { href: "/training", label: "Training Dashboard", icon: GraduationCap },
      { href: "/training/courses", label: "Courses", icon: BookTemplate },
      { href: "/training/assignments", label: "Assignments", icon: ClipboardList },
    ],
  },
];

/* ─── CollapsibleNavGroup ─── */
function CollapsibleNavGroup({
  group,
  collapsed,
  pathname,
  editorHref,
  onNavigate,
}: {
  group: NavGroupDef;
  collapsed: boolean;
  pathname: string;
  editorHref: string | null;
  onNavigate: () => void;
}) {
  const isInGroup = group.basePaths.some(
    (bp) => pathname === bp || pathname.startsWith(bp + "/")
  );

  const [expanded, setExpanded] = useState(isInGroup);

  // Auto-expand when navigating into this group's area
  useEffect(() => {
    if (isInGroup) setExpanded(true);
  }, [isInGroup]);

  // Build items — replace Document Editor href with actual editor link
  const items = group.items.map((item) =>
    item.label === "Document Editor"
      ? { ...item, href: editorHref ?? "/editor" }
      : item
  );

  const GroupIcon = group.icon;

  // Collapsed sidebar: just show the group icon linking to first item
  if (collapsed) {
    return (
      <div className="px-2">
        <Link
          href={items[0].href}
          onClick={onNavigate}
          className={cn(
            "flex items-center justify-center rounded-lg px-2 py-2 text-sm font-medium transition-all duration-150 min-h-[48px]",
            "hover:bg-brand/10 hover:text-foreground hover:scale-[1.01]",
            isInGroup
              ? "bg-brand/10 text-foreground"
              : "text-muted-foreground"
          )}
          title={group.label}
        >
          <GroupIcon className="h-5 w-5 shrink-0" />
        </Link>
      </div>
    );
  }

  return (
    <div className="px-2">
      {/* Parent row */}
      <div className="flex items-center gap-0">
        <button
          onClick={() => setExpanded(!expanded)}
          className={cn(
            "flex items-center gap-3 rounded-lg rounded-r-none px-3 py-2 text-sm font-medium transition-all duration-150 min-h-[40px] flex-1 text-left",
            "hover:bg-brand/10 hover:text-foreground",
            isInGroup
              ? "bg-brand/10 text-foreground border-l-[3px] border-l-brand pl-[9px]"
              : "text-muted-foreground"
          )}
        >
          <GroupIcon className="h-4 w-4 shrink-0" />
          <span className="truncate text-xs font-semibold uppercase tracking-wider">
            {group.label}
          </span>
        </button>
        <button
          onClick={() => setExpanded(!expanded)}
          className={cn(
            "flex items-center justify-center rounded-lg rounded-l-none px-1.5 min-h-[40px] transition-all duration-150",
            "hover:bg-brand/10 hover:text-foreground",
            isInGroup
              ? "bg-brand/10 text-foreground"
              : "text-muted-foreground"
          )}
          title={expanded ? "Collapse" : "Expand"}
        >
          {expanded ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Sub-items */}
      {expanded && (
        <nav className="flex flex-col gap-0.5 mt-0.5 ml-4">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/documents" &&
                !item.href.startsWith("/documents?") &&
                !item.href.startsWith("/compliance/") &&
                pathname.startsWith(item.href)) ||
              (item.href === "/compliance" && pathname === "/compliance") ||
              (item.href === "/compliance/gaps" && pathname.startsWith("/compliance/gaps")) ||
              (item.href === "/regulations" &&
                (pathname.startsWith("/regulations") || pathname.startsWith("/standards")));

            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-all duration-150 min-h-[36px]",
                  "hover:bg-brand/10 hover:text-foreground",
                  isActive
                    ? "text-foreground bg-brand/5"
                    : "text-muted-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

/* ─── Simple flat NavGroup for core / setup / system ─── */
function NavGroup({
  items,
  label,
  collapsed,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  label?: string;
  collapsed: boolean;
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <div>
      {label && !collapsed && (
        <p className="px-4 pt-3 pb-1 text-xs font-semibold uppercase tracking-wider text-brand">
          {label}
        </p>
      )}
      {label && collapsed && (
        <div className="mx-auto my-2 h-px w-6 bg-border" />
      )}
      <nav className="flex flex-col gap-1 px-2">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" &&
              pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 min-h-[48px]",
                "hover:bg-brand/10 hover:text-foreground hover:scale-[1.01]",
                isActive
                  ? "bg-brand/10 text-foreground border-l-[3px] border-l-brand pl-[9px]"
                  : "text-muted-foreground",
                collapsed && "justify-center px-2 border-l-0 pl-2"
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

/* ─── SidebarContent ─── */
function SidebarContent({ collapsed = false }: { collapsed?: boolean }) {
  const pathname = usePathname();
  const { setOpen } = useSidebarStore();
  const isMobile = useIsMobile();
  const currentDocument = useDocumentStore((s) => s.currentDocument);
  const { isOrgAdmin, isAppAdmin } = useAuth();
  const editorHref = currentDocument ? `/editor?doc=${currentDocument.id}` : null;

  const handleNavigate = () => {
    if (isMobile) setOpen(false);
  };

  // Build system nav items with conditional admin links
  const systemItems: NavItem[] = [
    ...(isAppAdmin() ? [{ href: "/system-admin", label: "System Admin", icon: Wrench }] : []),
    ...(isOrgAdmin() ? [{ href: "/admin", label: "Org Admin", icon: ShieldCheck }] : []),
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex h-full flex-col">
      <ScrollArea className="flex-1 min-h-0 py-2">
        {/* Dashboard */}
        <NavGroup
          items={[{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }]}
          collapsed={!!collapsed}
          pathname={pathname}
          onNavigate={handleNavigate}
        />

        {/* Collapsible workflow groups */}
        <div className="mt-1 space-y-0.5">
          {collapsibleGroups.map((group) => (
            <CollapsibleNavGroup
              key={group.label}
              group={group}
              collapsed={!!collapsed}
              pathname={pathname}
              editorHref={editorHref}
              onNavigate={handleNavigate}
            />
          ))}
        </div>

        {/* Setup section */}
        <NavGroup
          items={[{ href: "/onboarding", label: "Onboarding", icon: Wand2 }]}
          label="Setup"
          collapsed={!!collapsed}
          pathname={pathname}
          onNavigate={handleNavigate}
        />

        {/* System section */}
        <NavGroup
          items={systemItems}
          label="System"
          collapsed={!!collapsed}
          pathname={pathname}
          onNavigate={handleNavigate}
        />
      </ScrollArea>
    </div>
  );
}

/* ─── LeftSidebar (exported) ─── */
export function LeftSidebar() {
  const { isOpen, isCollapsed, setOpen, setCollapsed } = useSidebarStore();
  const isMobile = useIsMobile();

  // Mobile: Sheet overlay
  if (isMobile) {
    return (
      <Sheet open={isOpen} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <div className="flex h-14 items-center border-b px-4">
            <FileText className="h-6 w-6 text-brand mr-2" />
            <span className="text-lg font-bold">ComplianceOS</span>
          </div>
          <SidebarContent />
        </SheetContent>
      </Sheet>
    );
  }

  // Desktop: Persistent sidebar
  return (
    <aside
      className={cn(
        "hidden md:flex flex-col border-r bg-sidebar transition-all duration-200 relative",
        isCollapsed ? "w-16" : "w-60"
      )}
    >
      {/* Gradient top accent bar */}
      <div className="h-[3px] bg-gradient-animated shrink-0" />
      <SidebarContent collapsed={isCollapsed} />
      <div className="border-t p-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!isCollapsed)}
          className="w-full min-h-[48px] hover:text-brand"
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? (
            <PanelLeft className="h-5 w-5" />
          ) : (
            <PanelLeftClose className="h-5 w-5" />
          )}
        </Button>
      </div>
    </aside>
  );
}
