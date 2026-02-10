'use client';

import { useState } from 'react';
import {
  Search,
  BookOpen,
  FileText,
  Sparkles,
  ShieldCheck,
  Download,
  HelpCircle,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const helpTopics = [
  {
    icon: FileText,
    title: 'Creating Documents',
    description: 'Learn how to create documents using the 3-phase wizard',
    articles: [
      'Choosing a document type',
      'Using templates',
      'Adding context sources',
      'Guided Q&A',
    ],
  },
  {
    icon: Sparkles,
    title: 'AI Generation',
    description: 'How the AI generates your document sections',
    articles: [
      'Understanding the generation pipeline',
      'Facts and continuity',
      'Chapter lanes and parallel processing',
      'Resuming failed generations',
    ],
  },
  {
    icon: BookOpen,
    title: 'Editor',
    description: 'Using the document editor and inline AI',
    articles: [
      'Editor toolbar overview',
      'Inline AI bar',
      'Slash commands',
      'Side-by-side comparison',
      'Version history',
    ],
  },
  {
    icon: ShieldCheck,
    title: 'Validation',
    description: 'How validation ensures document quality',
    articles: [
      'Deterministic checks',
      'LLM continuity checking',
      'Cross-document review',
      'Fixing validation issues',
    ],
  },
  {
    icon: Download,
    title: 'Export',
    description: 'Exporting your documents',
    articles: [
      'Markdown export',
      'PDF export',
      'DOCX export',
      'Token resolution',
    ],
  },
  {
    icon: HelpCircle,
    title: 'Account & Settings',
    description: 'Managing your account and preferences',
    articles: [
      'API key configuration',
      'Trusted sources',
      'Theme and appearance',
      'Organization management',
    ],
  },
];

export default function HelpPage() {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = searchQuery
    ? helpTopics.filter(
        (t) =>
          t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.articles.some((a) =>
            a.toLowerCase().includes(searchQuery.toLowerCase())
          )
      )
    : helpTopics;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Help Center</h1>
        <p className="text-muted-foreground">
          Find answers and learn how to use Documentor effectively.
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search help articles..."
          className="pl-10 min-h-[48px]"
        />
      </div>

      {/* Topics grid */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
        {filtered.map((topic) => {
          const Icon = topic.icon;
          return (
            <Card key={topic.title} className="hover:border-blue-600/50 transition-colors cursor-pointer">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Icon className="h-5 w-5 text-blue-600" />
                  {topic.title}
                </CardTitle>
                <CardDescription>{topic.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1">
                  {topic.articles.map((article) => (
                    <li key={article}>
                      <button className="text-sm text-muted-foreground hover:text-blue-600 hover:underline text-left w-full min-h-[32px]">
                        {article}
                      </button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
