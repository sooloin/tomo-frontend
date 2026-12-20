import type { Notification } from '@/entities/notification';
import { isSameDay } from '@/shared/lib';

export type NotificationGroup = {
  label: '오늘' | '이전';
  notifications: Notification[];
};

/**
 * 최신순 알림을 기기 날짜 기준 '오늘'과 '이전'으로 나눈다(피그마 IA-046 페이지). 빈 묶음은 뺀다.
 */
export function groupNotifications(notifications: Notification[], now = new Date()) {
  const today: Notification[] = [];
  const earlier: Notification[] = [];
  for (const notification of notifications) {
    (isSameDay(new Date(notification.createdAt), now) ? today : earlier).push(notification);
  }
  const groups: NotificationGroup[] = [
    { label: '오늘', notifications: today },
    { label: '이전', notifications: earlier },
  ];
  return groups.filter((group) => group.notifications.length > 0);
}
