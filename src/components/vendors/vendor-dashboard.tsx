'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { api } from '@/lib/utils/api-client';
import { VendorCard } from '@/components/vendors/vendor-card';
import { Plus, Search, Building2, AlertTriangle, Clock, ShieldAlert } from 'lucide-react';
import type { Vendor, VendorCategory, VendorCriticality, VENDOR_CATEGORIES } from '@/types/vendor';

export function VendorDashboard() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);

  // New vendor form state
  const [newVendor, setNewVendor] = useState({
    name: '',
    website_url: '',
    category: '' as VendorCategory | '',
    criticality: '' as VendorCriticality | '',
    description: '',
  });

  const fetchVendors = async () => {
    setLoading(true);
    try {
      const { data } = await api.get<Vendor[]>('/vendors');
      setVendors(data ?? []);
    } catch {
      setVendors([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors();
  }, []);

  const filtered = useMemo(() => {
    return vendors.filter((v) => {
      const matchesSearch =
        !search || v.name.toLowerCase().includes(search.toLowerCase());
      const matchesCategory =
        categoryFilter === 'all' || v.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [vendors, search, categoryFilter]);

  const stats = useMemo(() => {
    const now = new Date();
    return {
      total: vendors.length,
      critical: vendors.filter((v) => v.criticality === 'critical').length,
      dueForAssessment: vendors.filter((v) => {
        if (!v.next_assessment_due) return false;
        return new Date(v.next_assessment_due) <= now;
      }).length,
      highRisk: vendors.filter(
        (v) => v.criticality === 'critical' || v.criticality === 'high'
      ).length,
    };
  }, [vendors]);

  const handleAddVendor = async () => {
    if (!newVendor.name || !newVendor.category || !newVendor.criticality) return;
    try {
      await api.post('/vendors', newVendor);
      setDialogOpen(false);
      setNewVendor({ name: '', website_url: '', category: '', criticality: '', description: '' });
      fetchVendors();
    } catch {
      // error handled silently
    }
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

  return (
    <div className="space-y-6">
      {/* Stats Bar */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Vendors</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Critical Vendors</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.critical}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Due for Assessment</CardTitle>
            <Clock className="h-4 w-4 text-warning-subtle-text" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.dueForAssessment}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High Risk Vendors</CardTitle>
            <ShieldAlert className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.highRisk}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search, Filter, Add */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search vendors..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Vendor
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add New Vendor</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Name *</label>
                <Input
                  placeholder="Vendor name"
                  value={newVendor.name}
                  onChange={(e) => setNewVendor((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Website URL</label>
                <Input
                  placeholder="https://example.com"
                  value={newVendor.website_url}
                  onChange={(e) => setNewVendor((p) => ({ ...p, website_url: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Category *</label>
                <Select
                  value={newVendor.category}
                  onValueChange={(val) =>
                    setNewVendor((p) => ({ ...p, category: val as VendorCategory }))
                  }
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
                <label className="text-sm font-medium">Criticality *</label>
                <Select
                  value={newVendor.criticality}
                  onValueChange={(val) =>
                    setNewVendor((p) => ({ ...p, criticality: val as VendorCriticality }))
                  }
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
                  placeholder="Brief description"
                  value={newVendor.description}
                  onChange={(e) => setNewVendor((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddVendor} disabled={!newVendor.name || !newVendor.category || !newVendor.criticality}>
                  Add Vendor
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Vendor Grid */}
      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Loading vendors...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          {vendors.length === 0 ? 'No vendors yet. Add your first vendor to get started.' : 'No vendors match your filters.'}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((vendor) => (
            <VendorCard key={vendor.id} vendor={vendor} />
          ))}
        </div>
      )}
    </div>
  );
}
