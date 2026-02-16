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

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderOpen },
  { href: "/documents", label: "Documents", icon: FolderOpen },
  { href: "/documents/new/phase-1", label: "New Document", icon: FileText },
  { href: "/templates", label: "Templates", icon: BookTemplate },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/help", label: "Help", icon: HelpCircle },
];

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
              "flex items-center gap-3 rounded-lg rounded-r-none px-3 py-2 text-sm font-medium transition-colors min-h-[48px] flex-1",
              "hover:bg-accent hover:text-accent-foreground",
              isActive
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground",
              collapsed && "justify-center px-2 rounded-r-lg"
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
                  "flex items-center justify-center rounded-lg rounded-l-none px-1.5 min-h-[48px] transition-colors",
                  "hover:bg-accent hover:text-accent-foreground",
                  isActive
                    ? "bg-accent text-accent-foreground"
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

function SidebarContent({ collapsed = false }: { collapsed?: boolean }) {
  const pathname = usePathname();
  const { setOpen } = useSidebarStore();
  const isMobile = useIsMobile();
  const currentDocument = useDocumentStore((s) => s.currentDocument);
  const editorHref = currentDocument ? `/documents/${currentDocument.id}` : null;

  return (
    <div className="flex h-full flex-col">
      <ScrollArea className="flex-1 min-h-0 py-2">
        <nav className="flex flex-col gap-1 px-2">
          {navItems.slice(0, 3).map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              // Documents list: active on /documents but not on a specific doc or /new
              (item.href === "/documents" &&
                pathname.startsWith("/documents") &&
                !pathname.startsWith("/documents/new") &&
                (!editorHref || !pathname.startsWith(editorHref)));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (isMobile) setOpen(false);
                }}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors min-h-[48px]",
                  "hover:bg-accent hover:text-accent-foreground",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground",
                  collapsed && "justify-center px-2"
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Document Editor with switcher */}
        <div className="mt-1 mb-1">
          <DocumentSwitcher collapsed={!!collapsed} />
        </div>

        {/* Layout & Widget Manager (visible when on document editor page) */}
        <div className="mb-1">
          <SidebarLayoutSection collapsed={!!collapsed} />
        </div>

        <nav className="flex flex-col gap-1 px-2">
          {navItems.slice(3).map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                item.href !== "/documents" &&
                pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (isMobile) setOpen(false);
                }}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors min-h-[48px]",
                  "hover:bg-accent hover:text-accent-foreground",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground",
                  collapsed && "justify-center px-2"
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>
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
            <FileText className="h-6 w-6 text-blue-600 mr-2" />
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
        "hidden md:flex flex-col border-r bg-sidebar transition-all duration-200",
        isCollapsed ? "w-16" : "w-60"
      )}
    >
      <SidebarContent collapsed={isCollapsed} />
      <div className="border-t p-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!isCollapsed)}
          className="w-full min-h-[48px]"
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
