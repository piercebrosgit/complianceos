'use client';

import { useState } from 'react';
import { Search, Book, FileText, Zap, Settings, Shield, HelpCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

interface HelpArticle {
  id: string;
  title: string;
  category: string;
  content: string;
  icon: typeof Book;
}

const helpArticles: HelpArticle[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    category: 'Basics',
    icon: Zap,
    content:
      'Welcome to Documentor! Start by creating your first document. Choose a document type, answer a few questions, and let AI generate a comprehensive document for you.',
  },
  {
    id: 'document-types',
    title: 'Document Types',
    category: 'Basics',
    icon: FileText,
    content:
      'Documentor supports 6 document types: Business Reports, PRDs, Books, Legal Documents, Research Papers, and Custom. Each type comes with tailored questions and templates.',
  },
  {
    id: 'generation',
    title: 'How Generation Works',
    category: 'Generation',
    icon: Zap,
    content:
      'Documents are generated section-by-section using AI. Each section goes through research, drafting, validation, and continuity checking. You can close your browser during generation - it runs on the server.',
  },
  {
    id: 'editor',
    title: 'Using the Editor',
    category: 'Editor',
    icon: Book,
    content:
      'The editor supports rich text formatting, tables, images, and more. Select text to access the AI bar for rewriting, expanding, or shortening content. Use "/" for slash commands.',
  },
  {
    id: 'validation',
    title: 'Validation System',
    category: 'Quality',
    icon: Shield,
    content:
      'Every section undergoes 7 validation checks: schema compliance, negative constraints, token integrity, citation integrity, required terms, fact integrity, and LLM continuity. This ensures consistency across your entire document.',
  },
  {
    id: 'api-keys',
    title: 'API Key Setup',
    category: 'Settings',
    icon: Settings,
    content:
      'Go to Settings > API Keys to add your Google Gemini and Tavily API keys. These are required for document generation and web research. Keys are encrypted at rest.',
  },
  {
    id: 'research',
    title: 'Web Research',
    category: 'Generation',
    icon: Search,
    content:
      'During generation, Documentor searches the web for relevant information using Tavily. Results are scored for reliability based on trusted sources. You can configure trusted sources in Settings.',
  },
  {
    id: 'export',
    title: 'Exporting Documents',
    category: 'Export',
    icon: FileText,
    content:
      'Export your documents in Markdown, PDF, or Word (DOCX) format. All formatting, tables, and citations are preserved in the export.',
  },
];

interface HelpDialogProps {
  trigger?: React.ReactNode;
}

export function HelpDialog({ trigger }: HelpDialogProps) {
  const [search, setSearch] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<HelpArticle | null>(null);

  const filtered = search
    ? helpArticles.filter(
        (a) =>
          a.title.toLowerCase().includes(search.toLowerCase()) ||
          a.content.toLowerCase().includes(search.toLowerCase()) ||
          a.category.toLowerCase().includes(search.toLowerCase())
      )
    : helpArticles;

  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger || (
          <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <HelpCircle className="h-4 w-4" />
            Help
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Help Center</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search help articles..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setSelectedArticle(null);
              }}
              className="pl-10 min-h-[48px]"
            />
          </div>

          <ScrollArea className="h-[400px]">
            {selectedArticle ? (
              <div className="space-y-4">
                <button
                  onClick={() => setSelectedArticle(null)}
                  className="text-sm text-blue-600 hover:underline"
                >
                  &larr; Back to articles
                </button>
                <div className="flex items-center gap-2">
                  <selectedArticle.icon className="h-5 w-5 text-blue-600" />
                  <h3 className="text-lg font-semibold">{selectedArticle.title}</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {selectedArticle.content}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map((article) => (
                  <button
                    key={article.id}
                    onClick={() => setSelectedArticle(article)}
                    className="flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50"
                  >
                    <article.icon className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="font-medium text-sm">{article.title}</p>
                      <p className="text-xs text-muted-foreground">{article.category}</p>
                    </div>
                  </button>
                ))}
                {filtered.length === 0 && (
                  <p className="text-center text-sm text-muted-foreground py-8">
                    No articles found for &quot;{search}&quot;
                  </p>
                )}
              </div>
            )}
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
