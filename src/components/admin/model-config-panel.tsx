'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Bot } from 'lucide-react';

interface ModelConfig {
  function_name: string;
  display_name: string;
  model_id: string;
  temperature: number;
  max_tokens: number;
}

interface AvailableModel {
  id: string;
  name: string;
  context_length: number;
  pricing: { prompt: string; completion: string };
}

const FUNCTION_DESCRIPTIONS: Record<string, string> = {
  policy_generation: 'Generates full policy documents and individual sections. Primary content generation model.',
  website_scan: 'Extracts company info from website HTML during onboarding. Lightweight extraction task.',
  questionnaire_answer: 'Answers security questionnaire questions using policy context.',
  contract_analysis: 'Analyzes contracts for compliance and risk issues.',
  gap_analysis: 'Identifies gaps between current policies and framework requirements.',
  compliance_screen: 'T1 fast screening for compliance relevance.',
  compliance_analysis: 'T2 detailed compliance analysis.',
  compliance_review: 'T3 senior compliance review.',
  feed_classification: 'Classifies regulatory feed items.',
  requirement_extraction: 'Extracts requirements from regulatory feeds.',
  inline_edit: 'Rewrites, expands, shortens, or applies custom edits to selected text in the editor.',
  document_chat: 'AI chat assistant in the editor. Answers questions and provides direction on document content.',
};

function formatPrice(perToken: string): string {
  const val = parseFloat(perToken);
  if (!val || val === 0) return 'Free';
  const perMillion = val * 1_000_000;
  if (perMillion < 0.01) return '<$0.01/M';
  return `$${perMillion.toFixed(2)}/M`;
}

export function ModelConfigPanel() {
  const [configs, setConfigs] = useState<ModelConfig[]>([]);
  const [availableModels, setAvailableModels] = useState<AvailableModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [searchTerms, setSearchTerms] = useState<Record<string, string>>({});

  useEffect(() => {
    Promise.all([
      fetch('/api/v1/admin/models').then(r => r.json()),
      fetch('/api/v1/admin/models/available').then(r => r.json()),
    ]).then(([configsRes, modelsRes]) => {
      setConfigs(configsRes.data || []);
      setAvailableModels(modelsRes.data || []);
    }).catch(err => {
      setError(err.message);
    }).finally(() => {
      setLoading(false);
    });
  }, []);

  async function updateModel(functionName: string, modelId: string) {
    setSaving(functionName);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch('/api/v1/admin/models', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ function_name: functionName, model_id: modelId }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Failed to update');

      setConfigs(prev => prev.map(c =>
        c.function_name === functionName ? { ...c, model_id: modelId } : c
      ));
      setSuccess(`Updated ${functionName} → ${modelId}`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(null);
    }
  }

  function filteredModels(functionName: string) {
    const term = (searchTerms[functionName] || '').toLowerCase();
    if (!term) return availableModels;
    return availableModels.filter(m =>
      m.id.toLowerCase().includes(term) || m.name.toLowerCase().includes(term)
    );
  }

  if (loading) {
    return <div className="text-center py-8 text-muted-foreground">Loading model configs...</div>;
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold">AI Model Configuration</h3>
        <p className="text-sm text-muted-foreground">
          Choose which OpenRouter model to use for each AI function.
          {availableModels.length > 0 && ` ${availableModels.length} models available.`}
        </p>
      </div>

      {error && (
        <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive rounded text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-700 dark:text-green-400 rounded text-sm">
          {success}
        </div>
      )}

      <div className="space-y-4">
        {configs.map(config => {
          const filtered = filteredModels(config.function_name);
          const currentModel = availableModels.find(m => m.id === config.model_id);

          return (
            <Card key={config.function_name}>
              <CardContent className="pt-4 space-y-3">
                <div className="flex items-start gap-3">
                  <Bot className="h-5 w-5 mt-0.5 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium">{config.display_name}</h4>
                    <p className="text-xs text-muted-foreground font-mono">{config.function_name}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {FUNCTION_DESCRIPTIONS[config.function_name] || ''}
                    </p>
                  </div>
                  {saving === config.function_name && (
                    <Badge variant="secondary" className="shrink-0">Saving...</Badge>
                  )}
                </div>

                <div className="space-y-1">
                  <Input
                    type="text"
                    placeholder="Search models..."
                    value={searchTerms[config.function_name] || ''}
                    onChange={e => setSearchTerms(prev => ({ ...prev, [config.function_name]: e.target.value }))}
                    className="text-sm h-8"
                  />
                  <select
                    value={config.model_id}
                    onChange={e => updateModel(config.function_name, e.target.value)}
                    disabled={saving === config.function_name}
                    className="w-full px-3 py-2 text-sm border border-input rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                    size={searchTerms[config.function_name] ? Math.min(filtered.length + 1, 8) : 1}
                  >
                    {!filtered.find(m => m.id === config.model_id) && (
                      <option value={config.model_id}>
                        {config.model_id} (current)
                      </option>
                    )}
                    {filtered.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.id} — {m.name} ({(m.context_length / 1000).toFixed(0)}K ctx, {formatPrice(m.pricing.prompt)} in)
                      </option>
                    ))}
                  </select>
                </div>

                {currentModel && (
                  <div className="text-xs text-muted-foreground">
                    Current: {currentModel.name} | {(currentModel.context_length / 1000).toFixed(0)}K context | Input: {formatPrice(currentModel.pricing.prompt)} | Output: {formatPrice(currentModel.pricing.completion)}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {configs.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No model configs found. The grc_model_configs table may need to be seeded.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
