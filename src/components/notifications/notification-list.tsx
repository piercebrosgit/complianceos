'use client';

import Link from 'next/link';
import { useNotificationStore } from '@/lib/stores/notification-store';
import { api } from '@/lib/utils/api-client';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Bell, CheckCheck } from 'lucide-react';

function getNotificationHref(n: { policy_id: string | null; document_id: string | null; change_event_id: string | null; review_id: string | null }) {
  if (n.policy_id) return `/policies/${n.policy_id}`;
  if (n.document_id) return `/editor?doc=${n.document_id}`;
  if (n.change_event_id) return `/monitor`;
  return '/notifications';
}

export function NotificationList({ compact = false }: { compact?: boolean }) {
  const { notifications, isLoading, markAsRead, markAllAsRead, unreadCount } = useNotificationStore();

  async function handleMarkRead(id: string) {
    await api.patch(`/notifications/${id}/read`);
    markAsRead(id);
  }

  async function handleMarkAllRead() {
    await api.post('/notifications/mark-all-read');
    markAllAsRead();
  }

  const items = compact ? notifications.slice(0, 10) : notifications;

  return (
    <div>
      <div className="flex items-center justify-between p-3 border-b">
        <span className="font-medium text-sm">Notifications</span>
        {unreadCount > 0 && (
          <Button variant="ghost" size="sm" onClick={handleMarkAllRead} className="text-xs h-7">
            <CheckCheck className="h-3 w-3 mr-1" />Mark all read
          </Button>
        )}
      </div>
      <ScrollArea className={compact ? 'max-h-80' : ''}>
        {isLoading ? (
          <p className="text-sm text-muted-foreground text-center py-6">Loading...</p>
        ) : items.length === 0 ? (
          <div className="text-center py-8">
            <Bell className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No notifications</p>
          </div>
        ) : (
          <div>
            {items.map((n) => (
              <Link
                key={n.id}
                href={getNotificationHref(n)}
                onClick={() => !n.is_read && handleMarkRead(n.id)}
                className={cn(
                  'block px-3 py-3 border-b last:border-0 hover:bg-accent transition-colors',
                  !n.is_read && 'bg-brand-subtle-bg/30'
                )}
              >
                <div className="flex items-start gap-2">
                  {!n.is_read && <div className="h-2 w-2 rounded-full bg-brand mt-1.5 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className={cn('text-sm', !n.is_read && 'font-medium')}>{n.title}</p>
                    <p className="text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">{new Date(n.created_at).toLocaleString()}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </ScrollArea>
      {compact && notifications.length > 10 && (
        <div className="p-2 border-t">
          <Link href="/notifications">
            <Button variant="ghost" size="sm" className="w-full text-xs">View all notifications</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
