'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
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
import { api } from '@/lib/utils/api-client';
import { WebsiteScanResults } from '@/components/vendors/website-scan-results';
import { cn } from '@/lib/utils';
import { ArrowLeft, ExternalLink, Pencil, Plus, Radar, FileText } from 'lucide-react';
import Link from 'next/link';
import type { Vendor, VendorAssessment, VendorCategory, VendorCriticality, WebsiteScanResults as ScanResultsType } from '@/types/vendor';

const criticalityColors: Record<string, string> = {
  critical: 'bg-destructive/10 text-destructive',
  high: 'bg-warning-subtle-bg text-warning-subtle-text',
  medium: 'bg-brand-subtle-bg text-brand-subtle-text',
  low: 'bg-success-subtle-bg text-success-subtle-text',
};

const riskColors: Record<string, string> = {
  critical: 'bg-destructive/10 text-destructive',
  high: 'bg-warning-subtle-bg text-warning-subtle-text',
  medium: 'bg-brand-subtle-bg text-brand-subtle-text',
  low: 'bg-success-subtle-bg text-success-subtle-text',
};

const categories: string[] = [
  'cloud_infrastructure',
  'saas',
  'security',
  'data_processing',
  'consulting',
  'telecommunications',
  'hardware',
  'software_development',
  'managed_services',
  'other',
];

const criticalities: string[] = ['critical', 'high', 'medium', 'low'];

export function VendorDetail({ vendorId }: { vendorId: string }) {
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [assessments, setAssessments] = useState<VendorAssessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Vendor>>({});
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [selectedScanResults, setSelectedScanResults] = useState<ScanResultsType | null>(null);

  const fetchVendor = async () => {
    try {
      const { data } = await api.get<Vendor>(`/vendors/${vendorId}`);
      setVendor(data ?? null);
    } catch {
      setVendor(null);
    }
  };

  const fetchAssessments = async () => {
    try {
      const { data } = await api.get<VendorAssessment[]>(`/vendors/${vendorId}/assessments`);
      setAssessments(data ?? []);
    } catch {
      setAssessments([]);
    }
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchVendor(), fetchAssessments()]).finally(() => setLoading(false));
  }, [vendorId]);

  const handleEdit = async () => {
    if (!vendor) return;
    try {
      await api.patch(`/vendors/${vendorId}`, editForm);
      setEditOpen(false);
      fetchVendor();
    } catch {
      // error handled silently
    }
  };

  const openEdit = () => {
    if (!vendor) return;
    setEditForm({
      name: vendor.name,
      website_url: vendor.website_url,
      category: vendor.category,
      criticality: vendor.criticality,
      description: vendor.description,
      primary_contact: vendor.primary_contact,
    });
    setEditOpen(true);
  };

  const handleWebsiteScan = async () => {
    setScanMessage(null);
    try {
      await api.post(`/vendors/${vendorId}/scan`, {});
      setScanMessage('Website scan initiated. Results will appear in assessments shortly.');
      setTimeout(() => setScanMessage(null), 5000);
    } catch {
      setScanMessage('Failed to initiate website scan.');
      setTimeout(() => setScanMessage(null), 5000);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-muted-foreground">Loading vendor details...</div>;
  }

  if (!vendor) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Vendor not found.</p>
        <Link href="/vendors" className="text-brand hover:underline mt-2 inline-block">
          Back to vendors
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/vendors">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{vendor.name}</h1>
            <Badge className={cn('text-xs', criticalityColors[vendor.criticality] ?? '')}>
              {vendor.criticality}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            {vendor.category?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
            {vendor.status && ` \u2022 ${vendor.status.replace(/_/g, ' ')}`}
          </p>
        </div>
      </div>

      {scanMessage && (
        <div className="rounded-md border bg-brand-subtle-bg text-brand-subtle-text px-4 py-3 text-sm">
          {scanMessage}
        </div>
      )}

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="assessments">Assessments</TabsTrigger>
          <TabsTrigger value="security-materials">Security Materials</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Vendor Information</CardTitle>
              <Button variant="outline" size="sm" onClick={openEdit}>
                <Pencil className="mr-2 h-3 w-3" />
                Edit
              </Button>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                <div>
                  <dt className="text-muted-foreground font-medium">Name</dt>
                  <dd className="mt-1">{vendor.name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Category</dt>
                  <dd className="mt-1">{vendor.category?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ?? '-'}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Status</dt>
                  <dd className="mt-1 capitalize">{vendor.status?.replace(/_/g, ' ') ?? '-'}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Criticality</dt>
                  <dd className="mt-1">
                    <Badge className={cn('text-xs', criticalityColors[vendor.criticality] ?? '')}>
                      {vendor.criticality}
                    </Badge>
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Website</dt>
                  <dd className="mt-1">
                    {vendor.website_url ? (
                      <a
                        href={vendor.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand hover:underline inline-flex items-center gap-1"
                      >
                        {vendor.website_url}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      '-'
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Department</dt>
                  <dd className="mt-1">{vendor.departments?.name ?? '-'}</dd>
                </div>
                <div className="md:col-span-2">
                  <dt className="text-muted-foreground font-medium">Description</dt>
                  <dd className="mt-1">{vendor.description ?? '-'}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Primary Contact</dt>
                  <dd className="mt-1">
                    {vendor.primary_contact?.name ?? '-'}
                    {vendor.primary_contact?.email && (
                      <span className="text-muted-foreground ml-1">({vendor.primary_contact.email})</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Contract</dt>
                  <dd className="mt-1">
                    {vendor.contract_id ? (
                      <Link href={`/contracts/${vendor.contract_id}`} className="text-brand hover:underline">
                        View Contract
                      </Link>
                    ) : (
                      '-'
                    )}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {/* Edit Dialog */}
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Edit Vendor</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Name</label>
                  <Input
                    value={editForm.name ?? ''}
                    onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Website URL</label>
                  <Input
                    value={editForm.website_url ?? ''}
                    onChange={(e) => setEditForm((p) => ({ ...p, website_url: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Category</label>
                  <Select
                    value={editForm.category ?? ''}
                    onValueChange={(val) => setEditForm((p) => ({ ...p, category: val as VendorCategory }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Criticality</label>
                  <Select
                    value={editForm.criticality ?? ''}
                    onValueChange={(val) => setEditForm((p) => ({ ...p, criticality: val as VendorCriticality }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select criticality" />
                    </SelectTrigger>
                    <SelectContent>
                      {criticalities.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c.charAt(0).toUpperCase() + c.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Description</label>
                  <Input
                    value={editForm.description ?? ''}
                    onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Contact Name</label>
                  <Input
                    value={editForm.primary_contact?.name ?? ''}
                    onChange={(e) => setEditForm((p) => ({ ...p, primary_contact: { ...p.primary_contact, name: e.target.value } as Vendor['primary_contact'] }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Contact Email</label>
                  <Input
                    value={editForm.primary_contact?.email ?? ''}
                    onChange={(e) => setEditForm((p) => ({ ...p, primary_contact: { ...p.primary_contact, name: p.primary_contact?.name ?? '', email: e.target.value } }))}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" onClick={() => setEditOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleEdit}>Save Changes</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Assessments Tab */}
        <TabsContent value="assessments" className="space-y-4 mt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Security Assessments</h2>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={handleWebsiteScan}>
                <Radar className="mr-2 h-4 w-4" />
                Run Website Scan
              </Button>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Assessment
              </Button>
            </div>
          </div>

          {assessments.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No assessments yet. Create an assessment or run a website scan.
            </div>
          ) : (
            <div className="space-y-3">
              {assessments.map((assessment) => (
                <Card key={assessment.id}>
                  <CardContent className="flex items-center justify-between py-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{assessment.assessment_type?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ?? 'Assessment'}</span>
                        <Badge variant="secondary" className="text-xs capitalize">
                          {assessment.status?.replace(/_/g, ' ') ?? 'pending'}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {assessment.created_at ? new Date(assessment.created_at).toLocaleDateString() : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {assessment.risk_level && (
                        <Badge className={cn('text-xs', riskColors[assessment.risk_level] ?? '')}>
                          Risk: {assessment.risk_level}
                        </Badge>
                      )}
                      {assessment.risk_score != null && (
                        <span className="text-sm font-mono font-medium">{assessment.risk_score}/100</span>
                      )}
                      {assessment.website_scan_results && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedScanResults(assessment.website_scan_results!)}
                        >
                          <FileText className="mr-1 h-3 w-3" />
                          Scan Results
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Scan Results Dialog */}
          <Dialog open={!!selectedScanResults} onOpenChange={(open) => !open && setSelectedScanResults(null)}>
            <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Website Scan Results</DialogTitle>
              </DialogHeader>
              {selectedScanResults && <WebsiteScanResults results={selectedScanResults} />}
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Security Materials Tab */}
        <TabsContent value="security-materials" className="space-y-4 mt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Security Materials</h2>
            <Button variant="outline">
              <Plus className="mr-2 h-4 w-4" />
              Upload Material
            </Button>
          </div>
          <div className="text-center py-12 text-muted-foreground">
            No security materials uploaded yet. Upload SOC 2 reports, penetration test results, or other documentation.
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
