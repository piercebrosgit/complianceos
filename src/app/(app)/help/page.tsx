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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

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

const articleContent: Record<string, string> = {
  'Choosing a document type':
    'Documentor supports 6 document types: Business Reports, PRDs, Books, Legal Documents, Research Papers, and Custom. Each type comes with tailored questions and generation templates.',
  'Using templates':
    'Templates provide pre-configured outlines, prompts, and section structures. Select a template in Phase 1 to get a head start on your document.',
  'Adding context sources':
    'Upload files, paste URLs, or add notes as context sources. These inform the AI during generation and help produce more relevant content.',
  'Guided Q&A':
    'In Phase 2, answer guided questions specific to your document type. Your answers become facts that ensure consistency across the generated document.',
  'Understanding the generation pipeline':
    'Documents are generated section-by-section. Each section goes through planning, research, drafting, validation, and continuity checking.',
  'Facts and continuity':
    'Facts extracted from your answers and context are enforced across all sections. The continuity checker ensures no contradictions between sections.',
  'Chapter lanes and parallel processing':
    'Sections without dependencies can be generated in parallel using chapter lanes, significantly speeding up generation for large documents.',
  'Resuming failed generations':
    'If generation fails partway through, you can resume from the last successful section without re-generating completed content.',
  'Editor toolbar overview':
    'The toolbar provides formatting options including headings, bold, italic, lists, tables, and more. All standard rich text features are available.',
  'Inline AI bar':
    'Select text in the editor to reveal the AI bar. Use it to rewrite, expand, shorten, or change the tone of selected content.',
  'Slash commands':
    'Type "/" in the editor to access slash commands for inserting headings, lists, tables, dividers, and AI-powered content generation.',
  'Side-by-side comparison':
    'Compare different versions of your sections side-by-side to review AI-suggested changes before accepting them.',
  'Version history':
    'Every edit creates a new version. Browse and restore previous versions of any section from the version history panel.',
  'Deterministic checks':
    'Validation includes schema compliance, negative constraints, token integrity, and required terms checking - all rule-based with no AI variance.',
  'LLM continuity checking':
    'An AI reviewer reads each section in context of the full document to catch logical inconsistencies, tone shifts, and factual contradictions.',
  'Cross-document review':
    'For related documents, cross-document review ensures consistency of shared facts, terminology, and references.',
  'Fixing validation issues':
    'Validation issues appear as inline annotations. Click any annotation to see details and apply suggested fixes.',
  'Markdown export': 'Export your document as clean Markdown with all formatting preserved.',
  'PDF export': 'Generate a professionally formatted PDF with headers, footers, and page numbers.',
  'DOCX export': 'Export to Word format for further editing in Microsoft Word or Google Docs.',
  'Token resolution': 'Tokens like {{company_name}} are resolved to their fact values during export.',
  'API key configuration':
    'Go to Settings > API Keys to add your Google Gemini and Tavily API keys. These are required for document generation and web research.',
  'Trusted sources':
    'Configure trusted domains in Settings > Trusted Sources. Sources with higher reliability scores are prioritized during research.',
  'Theme and appearance':
    'Switch between Light, Dark, and System themes in Settings > Appearance.',
  'Organization management':
    'Invite team members and manage roles in Settings > Organization. Roles include Owner, Admin, Editor, and Viewer.',
};

export default function HelpPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<string | null>(null);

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
        {/* Article dialog */}
        <Dialog open={!!selectedArticle} onOpenChange={(open) => !open && setSelectedArticle(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selectedArticle}</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {selectedArticle ? articleContent[selectedArticle] || 'Article content coming soon.' : ''}
            </p>
          </DialogContent>
        </Dialog>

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
                      <button
                        className="text-sm text-muted-foreground hover:text-blue-600 hover:underline text-left w-full min-h-[32px]"
                        onClick={() => setSelectedArticle(article)}
                      >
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
