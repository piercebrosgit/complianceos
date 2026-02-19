'use client';

import { useEffect } from 'react';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useNotificationStore } from '@/lib/stores/notification-store';
import { api } from '@/lib/utils/api-client';
import { NotificationList } from './notification-list';

export function NotificationBell() {
  const { unreadCount, setNotifications, setLoading } = useNotificationStore();

  useEffect(() => {
    setLoading(true);
    api.get<Array<{
      id: string; type: string; title: string; message: string;
      policy_id: string | null; document_id: string | null;
      change_event_id: string | null; review_id: string | null;
      is_read: boolean; created_at: string;
    }>>('/notifications?limit=20').then(({ data }) => {
      setNotifications(data ?? []);
      setLoading(false);
    });
  }, [setNotifications, setLoading]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative min-h-[48px] min-w-[48px]">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-5 w-5 rounded-full bg-destructive text-white text-xs flex items-center justify-center font-medium">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
          <span className="sr-only">Notifications</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <NotificationList compact />
      </PopoverContent>
    </Popover>
  );
}
