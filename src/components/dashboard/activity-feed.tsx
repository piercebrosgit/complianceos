'use client';

import { useState, useEffect } from 'react';
import { Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/utils/api-client';

interface DocItem {
  id: string;
  title: string;
  status: string;
  updated_at: string;
}

interface ActivityItem {
  id: string;
  type: string;
  title: string;
  message: string;
  created_at: string;
}

const statusMessages: Record<string, string> = {
  draft: 'Created as draft',
  generating: 'Generation in progress',
  review: 'Ready for review',
  complete: 'Completed',
};

export function ActivityFeed({ className }: { className?: string }) {
  const [activities, setActivities] = useState<ActivityItem[]>([]);

  useEffect(() => {
    api.get<DocItem[]>('/documents').then(({ data }) => {
      if (data) {
        setActivities(
          data.slice(0, 10).map((doc) => ({
            id: doc.id,
            type: 'document',
            title: doc.title,
            message: statusMessages[doc.status] || doc.status,
            created_at: new Date(doc.updated_at).toLocaleDateString(),
          }))
        );
      }
    });
  }, []);

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Activity className="h-4 w-4 text-blue-600" />
          Activity Feed
        </CardTitle>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Activity className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground">No activity yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Your document generation and editing activity will appear here
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {activities.map((activity) => (
              <div
                key={activity.id}
                className="flex gap-3 text-sm border-l-2 border-blue-600 pl-3 py-1"
              >
                <div>
                  <p className="font-medium">{activity.title}</p>
                  <p className="text-muted-foreground text-xs">{activity.message}</p>
                  <p className="text-muted-foreground text-xs mt-1">
                    {activity.created_at}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
