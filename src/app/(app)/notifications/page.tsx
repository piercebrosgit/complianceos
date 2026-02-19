"use client";

import { useEffect } from 'react';
import { NotificationList } from '@/components/notifications/notification-list';
import { useNotificationStore } from '@/lib/stores/notification-store';
import { api } from '@/lib/utils/api-client';

export default function NotificationsPage() {
  const { setNotifications, setLoading } = useNotificationStore();

  useEffect(() => {
    setLoading(true);
    api.get<Array<{
      id: string; type: string; title: string; message: string;
      policy_id: string | null; document_id: string | null;
      change_event_id: string | null; review_id: string | null;
      is_read: boolean; created_at: string;
    }>>('/notifications?limit=100').then(({ data }) => {
      setNotifications(data ?? []);
      setLoading(false);
    });
  }, [setNotifications, setLoading]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
        <p className="text-muted-foreground">View all notifications.</p>
      </div>
      <div className="border rounded-lg">
        <NotificationList />
      </div>
    </div>
  );
}
