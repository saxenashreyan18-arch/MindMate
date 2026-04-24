import { create } from 'zustand';

export const useUserStore = create((set) => ({
  isGuest: true,
  locale: 'en',
  userId: null,
  preferences: {
    theme: 'light',
    notifications: true,
  },

  setLocale: (locale) => set({ locale }),

  setTheme: (theme) => {
    set((state) => ({
      preferences: { ...state.preferences, theme },
    }));
  },

  setNotifications: (enabled) => {
    set((state) => ({
      preferences: { ...state.preferences, notifications: enabled },
    }));
  },
}));

export default useUserStore;
