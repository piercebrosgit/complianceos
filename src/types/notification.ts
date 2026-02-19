export type { NotificationType } from '@/lib/constants/notification-types';

export type EmailFrequency = 'immediate' | 'daily_digest' | 'weekly_digest';

export interface NotificationPreference {
  id: string;
  user_id: string;
  notification_type: string;
  in_app: boolean;
  email: boolean;
  email_frequency: EmailFrequency;
  created_at: string;
}
