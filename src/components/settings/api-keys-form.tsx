'use client';

import { useState, useEffect } from 'react';
import { Key, Eye, EyeOff, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { api } from '@/lib/utils/api-client';

interface ApiKeyField {
  id: string;
  label: string;
  description: string;
  placeholder: string;
}

const apiKeyFields: ApiKeyField[] = [
  {
    id: 'gemini_api_key',
    label: 'Google Gemini API Key',
    description: 'Required for document generation and AI features',
    placeholder: 'AIza...',
  },
  {
    id: 'tavily_api_key',
    label: 'Tavily API Key',
    description: 'Required for live regulation/standard scanning and change monitoring',
    placeholder: 'tvly-...',
  },
];

export function ApiKeysForm() {
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [hasKeys, setHasKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    const { data } = await api.get<{
      has_gemini_api_key: boolean;
      has_tavily_api_key: boolean;
    }>('/users/settings');
    if (data) {
      setHasKeys({
        gemini_api_key: data.has_gemini_api_key,
        tavily_api_key: data.has_tavily_api_key,
      });
    }
  }

  async function handleSave() {
    setSaving(true);
    const updates: Record<string, string> = {};
    for (const field of apiKeyFields) {
      if (keys[field.id]) {
        updates[field.id] = keys[field.id];
      }
    }

    const { error } = await api.patch('/users/settings', updates);
    if (!error) {
      setSaved(true);
      setKeys({});
      setTimeout(() => setSaved(false), 3000);
      loadSettings();
    }
    setSaving(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Key className="h-5 w-5" />
          API Keys
        </CardTitle>
        <CardDescription>
          Your API keys are encrypted at rest and never exposed to the client.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {apiKeyFields.map((field) => (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.id}>{field.label}</Label>
            <p className="text-xs text-muted-foreground">{field.description}</p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Input
                  id={field.id}
                  type={visible[field.id] ? 'text' : 'password'}
                  placeholder={
                    hasKeys[field.id]
                      ? '••••••••••••• (key saved)'
                      : field.placeholder
                  }
                  value={keys[field.id] || ''}
                  onChange={(e) =>
                    setKeys({ ...keys, [field.id]: e.target.value })
                  }
                  className="min-h-[48px] pr-10"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() =>
                    setVisible({ ...visible, [field.id]: !visible[field.id] })
                  }
                >
                  {visible[field.id] ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        ))}

        <Button
          onClick={handleSave}
          disabled={saving || Object.values(keys).every((k) => !k)}
          className="min-h-[48px]"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : saved ? (
            <Check className="h-4 w-4 mr-2" />
          ) : null}
          {saved ? 'Saved!' : 'Save API Keys'}
        </Button>
      </CardContent>
    </Card>
  );
}
