"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/utils/api-client";
import type { Questionnaire } from "@/types/questionnaire";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Upload, Search } from "lucide-react";

const statusColors: Record<string, string> = {
  imported: "bg-muted text-muted-foreground",
  in_progress: "bg-brand/10 text-brand",
  ai_review: "bg-warning-subtle-bg text-warning-subtle-text",
  human_review: "bg-warning-subtle-bg text-warning-subtle-text",
  submitted: "bg-success-subtle-bg text-success-subtle-text",
};

export function QuestionnaireList() {
  const [questionnaires, setQuestionnaires] = useState<Questionnaire[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    api.get<Questionnaire[]>("/questionnaires").then(({ data }) => {
      setQuestionnaires(data ?? []);
      setLoading(false);
    });
  }, []);

  const filtered = search
    ? questionnaires.filter((q) =>
        q.title.toLowerCase().includes(search.toLowerCase()) ||
        q.sender_name?.toLowerCase().includes(search.toLowerCase())
      )
    : questionnaires;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Questionnaires</h1>
        <Link href="/questionnaires/import">
          <Button>
            <Upload className="h-4 w-4 mr-2" />
            Import
          </Button>
        </Link>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search questionnaires..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {loading ? (
        <p className="text-muted-foreground text-center py-8">Loading...</p>
      ) : filtered.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">
          {search ? "No questionnaires match your search" : "No questionnaires yet. Import one to get started."}
        </p>
      ) : (
        <div className="grid gap-4">
          {filtered.map((q) => (
            <Link key={q.id} href={`/questionnaires/${q.id}`}>
              <Card className="hover:border-brand/50 transition-colors cursor-pointer">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{q.title}</CardTitle>
                    <Badge className={statusColors[q.status] ?? "bg-muted"}>
                      {q.status.replace("_", " ")}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    {q.sender_name && <span>From: {q.sender_name}</span>}
                    <span>{q.answered_items}/{q.total_items} answered</span>
                    {q.due_date && (
                      <span>Due: {new Date(q.due_date).toLocaleDateString()}</span>
                    )}
                    <span className="capitalize">{q.source_type}</span>
                  </div>
                  {q.total_items > 0 && (
                    <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-brand rounded-full transition-all"
                        style={{ width: `${Math.round((q.answered_items / q.total_items) * 100)}%` }}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
