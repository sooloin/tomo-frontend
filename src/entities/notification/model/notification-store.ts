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
  // 로그아웃·탈퇴 때 비운다. 다음에 로그인한 사람에게 이전 알림이 보이지 않게 하기 위해서다.
  reset: () => void;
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
  reset: () => set({ notifications: [] }),
}));
