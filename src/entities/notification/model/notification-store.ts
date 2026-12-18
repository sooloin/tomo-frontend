import { create } from 'zustand';

export type NotificationData = {
  id: string;
  type: 'todo' | 'system';
  message: string;
  time: string;
  read: boolean;
  important?: boolean;
};

type NotificationState = {
  notifications: NotificationData[];
  markRead: (id: string) => void;
  markAllRead: () => void;
};

export const useNotificationStore = create<NotificationState>()((set) => ({
  notifications: [],
  markRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((item) =>
        item.id === id ? { ...item, read: true } : item,
      ),
    })),
  markAllRead: () =>
    set((state) => ({
      notifications: state.notifications.map((item) => ({ ...item, read: true })),
    })),
}));
