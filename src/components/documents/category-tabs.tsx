"use client";

import { cn } from "@/lib/utils";
import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_LABELS,
  type DocumentCategory,
} from "@/types/folder";

interface CategoryTabsProps {
  selected: string;
  onChange: (category: string) => void;
  counts?: Record<string, number>;
}

export function CategoryTabs({ selected, onChange, counts }: CategoryTabsProps) {
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1">
      <button
        onClick={() => onChange("all")}
        className={cn(
          "px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors",
          selected === "all"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        All
        {counts && (
          <span className="ml-1 text-xs opacity-70">
            ({Object.values(counts).reduce((a, b) => a + b, 0)})
          </span>
        )}
      </button>
      {DOCUMENT_CATEGORIES.map((cat) => (
        <button
          key={cat}
          onClick={() => onChange(cat)}
          className={cn(
            "px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors",
            selected === cat
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          {DOCUMENT_CATEGORY_LABELS[cat as DocumentCategory]}
          {counts && counts[cat] ? (
            <span className="ml-1 text-xs opacity-70">({counts[cat]})</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
