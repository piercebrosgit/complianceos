'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  FileText,
  Plus,
  Loader2,
  Search,
  Shield,
  ClipboardCheck,
  ShieldAlert,
  FileSignature,
  Building2,
  BarChart3,
  MessageSquare,
  GitBranch,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { DEFAULT_TEMPLATES } from '@/lib/constants/default-templates';
import { DOC_TYPES, type DocTypeId } from '@/lib/constants/doc-types';
import { api } from '@/lib/utils/api-client';
import { toast } from 'sonner';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Shield,
  ClipboardCheck,
  ShieldAlert,
  FileSignature,
  Building2,
  BarChart3,
  MessageSquare,
  GitBranch,
  FileText,
};

export default function TemplatesPage() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [docType, setDocType] = useState<string>('general');
  const [search, setSearch] = useState('');

  const filteredTemplates = useMemo(() => {
    if (!search.trim()) return DEFAULT_TEMPLATES;
    const q = search.toLowerCase();
    return DEFAULT_TEMPLATES.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
  }, [search]);

  const templatesByType = useMemo(() => {
    const map: Record<string, typeof DEFAULT_TEMPLATES> = {};
    for (const dt of DOC_TYPES) {
      map[dt.id] = filteredTemplates.filter((t) => t.doc_type === dt.id);
    }
    return map;
  }, [filteredTemplates]);

  async function handleCreate() {
    if (!name.trim()) return;
    setCreating(true);

    const { error } = await api.post<{ id: string }>('/templates', {
      name: name.trim(),
      description: description.trim() || undefined,
      doc_type: docType,
    });

    if (error) {
      toast.error(`Failed to create template: ${error}`);
    } else {
      toast.success(`Template "${name}" created`);
      setOpen(false);
      setName('');
      setDescription('');
      setDocType('general');
    }
    setCreating(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Templates</h1>
          <p className="text-muted-foreground">
            Browse GRC document templates across {DOC_TYPES.length} categories.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="min-h-[48px]">
              <Plus className="mr-2 h-4 w-4" />
              Create Template
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Template</DialogTitle>
              <DialogDescription>
                Create a new reusable document template.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="template-name">Name</Label>
                <Input
                  id="template-name"
                  placeholder="e.g. Information Security Policy"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="template-description">Description</Label>
                <Input
                  id="template-description"
                  placeholder="Brief description of the template"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Document Type</Label>
                <Select value={docType} onValueChange={setDocType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DOC_TYPES.map((dt) => (
                      <SelectItem key={dt.id} value={dt.id}>
                        {dt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                className="w-full"
                onClick={handleCreate}
                disabled={!name.trim() || creating}
              >
                {creating ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-2 h-4 w-4" />
                )}
                Create Template
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search bar */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search templates..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Tabbed categories */}
      <Tabs defaultValue={DOC_TYPES[0].id}>
        <TabsList className="flex flex-wrap h-auto gap-1">
          {DOC_TYPES.map((dt) => {
            const Icon = iconMap[dt.icon] || FileText;
            const count = templatesByType[dt.id]?.length ?? 0;
            return (
              <TabsTrigger
                key={dt.id}
                value={dt.id}
                className="flex items-center gap-1.5"
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{dt.label}</span>
                <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0">
                  {count}
                </Badge>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {DOC_TYPES.map((dt) => (
          <TabsContent key={dt.id} value={dt.id} className="mt-6">
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {(templatesByType[dt.id] ?? []).map((template) => (
                <Card
                  key={template.id}
                  className="cursor-pointer"
                  onClick={() =>
                    router.push(
                      `/documents/new/phase-1?template=${template.id}`
                    )
                  }
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">
                        {template.name}
                      </CardTitle>
                      <Badge variant="secondary" className="shrink-0">
                        {template.sections.length} sections
                      </Badge>
                    </div>
                    <CardDescription>{template.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <FileText className="h-4 w-4" />
                      <span>
                        {template.sections.length} sections
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(templatesByType[dt.id] ?? []).length === 0 && (
                <div className="col-span-full text-center py-12 text-muted-foreground">
                  No templates found{search ? ' matching your search' : ''}.
                </div>
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
