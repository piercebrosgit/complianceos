'use client';

import Link from 'next/link';
import { Plus, BarChart3, FileText, BookOpen, Scale, GraduationCap, Pencil } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const quickTypes = [
  { id: 'business_report', label: 'Report', icon: BarChart3 },
  { id: 'prd', label: 'PRD', icon: FileText },
  { id: 'book', label: 'Book', icon: BookOpen },
  { id: 'research', label: 'Research', icon: GraduationCap },
];

export function QuickCreate() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Plus className="h-4 w-4 text-blue-600" />
          Quick Create
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-2">
        {quickTypes.map((type) => {
          const Icon = type.icon;
          return (
            <Link key={type.id} href={`/documents/new/phase-1?type=${type.id}`}>
              <Button
                variant="outline"
                className="w-full h-auto flex-col gap-1 py-3 min-h-[48px]"
              >
                <Icon className="h-5 w-5 text-blue-600" />
                <span className="text-xs">{type.label}</span>
              </Button>
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
