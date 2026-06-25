import { StateCreator } from 'zustand';
import { Appearance } from 'react-native';

export interface ThemeSlice {
  mode: 'dark' | 'light' | 'system';
  isDark: boolean;
  setMode: (mode: 'dark' | 'light' | 'system') => void;
  toggleTheme: () => void;
  updateSystemTheme: () => void;
}

const resolveIsDark = (mode: 'dark' | 'light' | 'system'): boolean => {
  if (mode === 'system') {
    return Appearance.getColorScheme() === 'dark';
  }
  return mode === 'dark';
};

export const createThemeSlice: StateCreator<ThemeSlice, [], [], ThemeSlice> = (set, get) => {
  // Listen for platform color scheme changes
  Appearance.addChangeListener(({ colorScheme }) => {
    if (get().mode === 'system') {
      set({ isDark: colorScheme === 'dark' });
    }
  });

  return {
    mode: 'system',
    isDark: resolveIsDark('system'),
    setMode: (mode) => {
      const isDark = resolveIsDark(mode);
      set({ mode, isDark });
    },
    toggleTheme: () => {
      const currentMode = get().mode;
      let newMode: 'dark' | 'light' | 'system';
      if (currentMode === 'dark') {
        newMode = 'light';
      } else if (currentMode === 'light') {
        newMode = 'dark';
      } else {
        // Toggle system to opposite of current actual state
        newMode = get().isDark ? 'light' : 'dark';
      }
      set({ mode: newMode, isDark: resolveIsDark(newMode) });
    },
    updateSystemTheme: () => {
      if (get().mode === 'system') {
        set({ isDark: Appearance.getColorScheme() === 'dark' });
      }
    },
  };
};
