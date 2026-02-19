"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  FolderOpen,
  FileText,
  BookTemplate,
  Settings,
  HelpCircle,
  PanelLeftClose,
  PanelLeft,
  PenLine,
  ChevronsUpDown,
  Shield,
  ClipboardCheck,
  Radar,
  FileSignature,
  Scale,
  BookLock,
  ClipboardList,
  ListChecks,
  Building2,
  ShieldAlert,
  ScrollText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useSidebarStore } from "@/lib/stores/sidebar-store";
import { SidebarLayoutSection } from "@/components/layout/sidebar-layout-section";
import { useDocumentStore } from "@/lib/stores/document-store";
import { useIsMobile } from "@/hooks/use-mobile";
import { api } from "@/lib/utils/api-client";

interface DocListItem {
  id: string;
  title: string;
  doc_type?: string;
  updated_at?: string;
}

const navGroups = {
  core: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/projects", label: "Projects", icon: FolderOpen },
    { href: "/documents", label: "Documents", icon: FolderOpen },
    { href: "/documents/new/phase-1", label: "New Document", icon: FileText },
  ],
  grc: [
    { href: "/policies", label: "Policies", icon: Shield },
    { href: "/compliance", label: "Compliance", icon: ClipboardCheck },
    { href: "/monitor", label: "Change Monitor", icon: Radar },
    { href: "/contracts", label: "Contracts", icon: FileSignature },
    { href: "/regulations", label: "Regulations", icon: Scale },
    { href: "/standards", label: "Standards", icon: BookLock },
    { href: "/questionnaires", label: "Questionnaires", icon: ClipboardList },
    { href: "/processes", label: "Processes", icon: ListChecks },
    { href: "/vendors", label: "Vendors", icon: Building2 },
    { href: "/risks", label: "Risk Register", icon: ShieldAlert },
    { href: "/settings/audit", label: "Audit Trail", icon: ScrollText },
  ],
  system: [
    { href: "/templates", label: "Templates", icon: BookTemplate },
    { href: "/settings", label: "Settings", icon: Settings },
    { href: "/help", label: "Help", icon: HelpCircle },
  ],
};

function DocumentSwitcher({ collapsed }: { collapsed: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const isMobile = useIsMobile();
  const { setOpen: setSidebarOpen } = useSidebarStore();
  const currentDocument = useDocumentStore((s) => s.currentDocument);
  const [open, setOpen] = useState(false);
  const [docs, setDocs] = useState<DocListItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const editorHref = currentDocument ? `/documents/${currentDocument.id}` : null;
  const isActive =
    !!editorHref &&
    (pathname === editorHref || pathname.startsWith(editorHref + "/"));

  // Fetch documents when popover opens
  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api.get<DocListItem[]>("/documents").then(({ data }) => {
      setDocs(data ?? []);
      setLoading(false);
    });
  }, [open]);

  // Focus search input when popover opens
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      setSearch("");
    }
  }, [open]);

  const filtered = search
    ? docs.filter((d) =>
        d.title.toLowerCase().includes(search.toLowerCase())
      )
    : docs;

  function selectDoc(doc: DocListItem) {
    setOpen(false);
    if (isMobile) setSidebarOpen(false);
    router.push(`/documents/${doc.id}`);
  }

  return (
    <div className="px-2">
      <Popover open={open} onOpenChange={setOpen}>
        <div className="flex items-center gap-0">
          {/* Main editor link */}
          <Link
            href={editorHref ?? "/documents"}
            onClick={() => {
              if (isMobile) setSidebarOpen(false);
            }}
            className={cn(
              "flex items-center gap-3 rounded-lg rounded-r-none px-3 py-2 text-sm font-medium transition-all duration-150 min-h-[48px] flex-1",
              "hover:bg-brand/10 hover:text-foreground hover:scale-[1.01]",
              isActive
                ? "bg-brand/10 text-foreground border-l-[3px] border-l-brand pl-[9px]"
                : "text-muted-foreground",
              collapsed && "justify-center px-2 rounded-r-lg border-l-0 pl-2"
            )}
            title={collapsed ? "Document Editor" : undefined}
          >
            <PenLine className="h-5 w-5 shrink-0" />
            {!collapsed && <span className="truncate">Document Editor</span>}
          </Link>

          {/* Switcher button */}
          {!collapsed && (
            <PopoverTrigger asChild>
              <button
                className={cn(
                  "flex items-center justify-center rounded-lg rounded-l-none px-1.5 min-h-[48px] transition-all duration-150",
                  "hover:bg-brand/10 hover:text-foreground",
                  isActive
                    ? "bg-brand/10 text-foreground"
                    : "text-muted-foreground"
                )}
                title="Switch document"
              >
                <ChevronsUpDown className="h-4 w-4" />
              </button>
            </PopoverTrigger>
          )}
        </div>

        <PopoverContent side="right" align="start" className="w-72 p-0">
          <div className="p-2 border-b">
            <input
              ref={inputRef}
              type="text"
              placeholder="Search documents..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-2 py-1.5 text-sm bg-transparent border rounded-md outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div className="max-h-64 overflow-y-auto p-1">
            {loading ? (
              <p className="text-sm text-muted-foreground px-2 py-3 text-center">
                Loading...
              </p>
            ) : filtered.length === 0 ? (
              <p className="text-sm text-muted-foreground px-2 py-3 text-center">
                {search ? "No documents found" : "No documents yet"}
              </p>
            ) : (
              filtered.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => selectDoc(doc)}
                  className={cn(
                    "w-full flex flex-col items-start gap-0.5 rounded-md px-2 py-2 text-sm transition-colors",
                    "hover:bg-accent hover:text-accent-foreground",
                    currentDocument?.id === doc.id && "bg-accent/50"
                  )}
                >
                  <span className="font-medium truncate w-full text-left">
                    {doc.title}
                  </span>
                  {doc.doc_type && (
                    <span className="text-xs text-muted-foreground">
                      {doc.doc_type}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function NavGroup({
  items,
  label,
  collapsed,
  pathname,
  editorHref,
  onNavigate,
}: {
  items: typeof navGroups.core;
  label?: string;
  collapsed: boolean;
  pathname: string;
  editorHref: string | null;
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
            (item.href === "/documents" &&
              pathname.startsWith("/documents") &&
              !pathname.startsWith("/documents/new") &&
              (!editorHref || !pathname.startsWith(editorHref))) ||
            (item.href !== "/dashboard" &&
              item.href !== "/documents" &&
              item.href !== "/documents/new/phase-1" &&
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

function SidebarContent({ collapsed = false }: { collapsed?: boolean }) {
  const pathname = usePathname();
  const { setOpen } = useSidebarStore();
  const isMobile = useIsMobile();
  const currentDocument = useDocumentStore((s) => s.currentDocument);
  const editorHref = currentDocument ? `/documents/${currentDocument.id}` : null;

  const handleNavigate = () => {
    if (isMobile) setOpen(false);
  };

  return (
    <div className="flex h-full flex-col">
      <ScrollArea className="flex-1 min-h-0 py-2">
        {/* Core section */}
        <NavGroup
          items={navGroups.core}
          collapsed={!!collapsed}
          pathname={pathname}
          editorHref={editorHref}
          onNavigate={handleNavigate}
        />

        {/* Document Editor with switcher */}
        <div className="mt-1 mb-1">
          <DocumentSwitcher collapsed={!!collapsed} />
        </div>

        {/* Layout & Widget Manager (visible when on document editor page) */}
        <div className="mb-1">
          <SidebarLayoutSection collapsed={!!collapsed} />
        </div>

        {/* GRC section */}
        <NavGroup
          items={navGroups.grc}
          label="GRC"
          collapsed={!!collapsed}
          pathname={pathname}
          editorHref={editorHref}
          onNavigate={handleNavigate}
        />

        {/* System section */}
        <NavGroup
          items={navGroups.system}
          label="System"
          collapsed={!!collapsed}
          pathname={pathname}
          editorHref={editorHref}
          onNavigate={handleNavigate}
        />
      </ScrollArea>
    </div>
  );
}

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
            <span className="text-lg font-bold">Documentor</span>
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
