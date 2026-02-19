"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/utils/api-client";
import { NOTIFICATION_TYPE_CONFIGS } from "@/lib/constants/notification-types";
import type {
  NotificationPreference,
  EmailFrequency,
} from "@/types/notification";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface LocalPreference {
  notification_type: string;
  in_app: boolean;
  email: boolean;
  email_frequency: EmailFrequency;
}

const EMAIL_FREQUENCY_OPTIONS: { value: EmailFrequency; label: string }[] = [
  { value: "immediate", label: "Immediate" },
  { value: "daily_digest", label: "Daily Digest" },
  { value: "weekly_digest", label: "Weekly Digest" },
];

function buildDefaults(): LocalPreference[] {
  return NOTIFICATION_TYPE_CONFIGS.map((config) => ({
    notification_type: config.type,
    in_app: true,
    email: config.defaultEmail,
    email_frequency: config.defaultEmailFrequency,
  }));
}

export default function NotificationPreferencesPage() {
  const [preferences, setPreferences] = useState<LocalPreference[]>(
    buildDefaults
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get<NotificationPreference[]>("/notifications/preferences")
      .then(({ data }) => {
        if (data && data.length > 0) {
          // Merge server preferences with defaults so new notification types
          // that don't have a saved preference yet still appear.
          const serverMap = new Map(
            data.map((p) => [p.notification_type, p])
          );

          setPreferences(
            NOTIFICATION_TYPE_CONFIGS.map((config) => {
              const saved = serverMap.get(config.type);
              if (saved) {
                return {
                  notification_type: saved.notification_type,
                  in_app: saved.in_app,
                  email: saved.email,
                  email_frequency: saved.email_frequency,
                };
              }
              return {
                notification_type: config.type,
                in_app: true,
                email: config.defaultEmail,
                email_frequency: config.defaultEmailFrequency,
              };
            })
          );
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const updatePreference = useCallback(
    (type: string, field: keyof LocalPreference, value: boolean | string) => {
      setPreferences((prev) =>
        prev.map((p) =>
          p.notification_type === type ? { ...p, [field]: value } : p
        )
      );
    },
    []
  );

  const handleSave = async () => {
    setSaving(true);
    const { error } = await api.put("/notifications/preferences", preferences);
    setSaving(false);

    if (error) {
      toast.error("Failed to save preferences", { description: error });
    } else {
      toast.success("Preferences saved successfully");
    }
  };

  const configMap = new Map<string, (typeof NOTIFICATION_TYPE_CONFIGS)[number]>(
    NOTIFICATION_TYPE_CONFIGS.map((c) => [c.type, c])
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Notification Preferences
        </h1>
        <p className="text-muted-foreground">
          Control how and when you receive notifications.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notification Channels</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Header row */}
          <div className="hidden sm:grid sm:grid-cols-[1fr_80px_80px_180px] items-center gap-4 pb-3 border-b mb-2">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Type
            </span>
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider text-center">
              In-App
            </span>
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider text-center">
              Email
            </span>
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Email Frequency
            </span>
          </div>

          {/* Preference rows */}
          <div className="divide-y">
            {preferences.map((pref) => {
              const config = configMap.get(pref.notification_type);
              if (!config) return null;

              return (
                <div
                  key={pref.notification_type}
                  className="grid grid-cols-1 sm:grid-cols-[1fr_80px_80px_180px] items-center gap-4 py-4"
                >
                  {/* Label and description */}
                  <div>
                    <Label className="text-sm font-medium">
                      {config.label}
                    </Label>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {config.description}
                    </p>
                  </div>

                  {/* In-app toggle */}
                  <div className="flex items-center sm:justify-center gap-2">
                    <span className="text-xs text-muted-foreground sm:hidden">
                      In-App
                    </span>
                    <Switch
                      checked={pref.in_app}
                      onCheckedChange={(checked) =>
                        updatePreference(
                          pref.notification_type,
                          "in_app",
                          checked
                        )
                      }
                      aria-label={`In-app notifications for ${config.label}`}
                    />
                  </div>

                  {/* Email toggle */}
                  <div className="flex items-center sm:justify-center gap-2">
                    <span className="text-xs text-muted-foreground sm:hidden">
                      Email
                    </span>
                    <Switch
                      checked={pref.email}
                      onCheckedChange={(checked) =>
                        updatePreference(
                          pref.notification_type,
                          "email",
                          checked
                        )
                      }
                      aria-label={`Email notifications for ${config.label}`}
                    />
                  </div>

                  {/* Email frequency */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground sm:hidden">
                      Frequency
                    </span>
                    <Select
                      value={pref.email_frequency}
                      onValueChange={(value) =>
                        updatePreference(
                          pref.notification_type,
                          "email_frequency",
                          value
                        )
                      }
                      disabled={!pref.email}
                    >
                      <SelectTrigger
                        className="w-full"
                        aria-label={`Email frequency for ${config.label}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EMAIL_FREQUENCY_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Preferences
        </Button>
      </div>
    </div>
  );
}
