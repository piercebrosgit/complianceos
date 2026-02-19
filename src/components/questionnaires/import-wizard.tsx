"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Upload, ArrowRight, ArrowLeft, Check } from "lucide-react";

interface ParsedRow {
  question: string;
  category: string;
}

export function ImportWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [senderName, setSenderName] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setError("");

    try {
      const buffer = await f.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);

      if (json.length === 0) {
        setError("File contains no data rows");
        return;
      }

      const headers = Object.keys(json[0]);
      const questionCol = headers.find((h) => /question/i.test(h)) || headers[0];
      const categoryCol = headers.find((h) => /category|section|group|topic/i.test(h));

      const parsed = json
        .map((row) => ({
          question: String(row[questionCol] || "").trim(),
          category: categoryCol ? String(row[categoryCol] || "").trim() : "",
        }))
        .filter((r) => r.question.length > 0);

      setRows(parsed);
      if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
    } catch {
      setError("Failed to parse file. Ensure it is a valid CSV or XLSX.");
    }
  }, [title]);

  const handleSubmit = async () => {
    if (!file) return;
    setSubmitting(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title || "Imported Questionnaire");
      if (senderName) formData.append("sender_name", senderName);
      if (dueDate) formData.append("due_date", dueDate);

      const res = await fetch("/api/v1/questionnaires/import", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Import failed");
        setSubmitting(false);
        return;
      }

      router.push(`/questionnaires/${json.data.id}`);
    } catch {
      setError("Import failed");
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Step indicators */}
      <div className="flex items-center gap-2 mb-6">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              s <= step ? "bg-brand text-white" : "bg-muted text-muted-foreground"
            }`}>
              {s < step ? <Check className="h-4 w-4" /> : s}
            </div>
            {s < 3 && <div className={`w-12 h-0.5 ${s < step ? "bg-brand" : "bg-muted"}`} />}
          </div>
        ))}
      </div>

      {error && (
        <p className="text-sm text-red-500 bg-red-50 dark:bg-red-950/20 p-3 rounded-md">{error}</p>
      )}

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Upload File</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed rounded-lg p-8 text-center">
              <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mb-4">
                Upload a CSV or XLSX file with your security questionnaire
              </p>
              <Input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileChange}
                className="max-w-xs mx-auto"
              />
            </div>
            {file && (
              <div className="flex justify-end">
                <Button onClick={() => setStep(2)} disabled={rows.length === 0}>
                  Next <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Preview ({rows.length} questions found)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="max-h-64 overflow-y-auto border rounded-md">
              <table className="w-full text-sm">
                <thead className="bg-muted sticky top-0">
                  <tr>
                    <th className="text-left p-2">#</th>
                    <th className="text-left p-2">Category</th>
                    <th className="text-left p-2">Question</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 50).map((row, i) => (
                    <tr key={i} className="border-t">
                      <td className="p-2 text-muted-foreground">{i + 1}</td>
                      <td className="p-2">{row.category || "\u2014"}</td>
                      <td className="p-2">{row.question.slice(0, 100)}{row.question.length > 100 ? "..." : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length > 50 && (
                <p className="p-2 text-center text-muted-foreground text-sm">
                  ...and {rows.length - 50} more
                </p>
              )}
            </div>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4 mr-2" /> Back
              </Button>
              <Button onClick={() => setStep(3)}>
                Next <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Confirm Import</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">Title</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Questionnaire title" />
              </div>
              <div>
                <label className="text-sm font-medium">Sender Name (optional)</label>
                <Input value={senderName} onChange={(e) => setSenderName(e.target.value)} placeholder="Who sent this questionnaire?" />
              </div>
              <div>
                <label className="text-sm font-medium">Due Date (optional)</label>
                <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>
              <p className="text-sm text-muted-foreground">
                {rows.length} questions will be imported from {file?.name}
              </p>
            </div>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft className="h-4 w-4 mr-2" /> Back
              </Button>
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? "Importing..." : "Import Questionnaire"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
