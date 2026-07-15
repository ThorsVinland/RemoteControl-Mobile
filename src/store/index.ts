import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createThemeSlice, ThemeSlice } from './themeSlice';
import { createPCSlice, PCSlice } from './pcSlice';
import { createDeviceSlice, DeviceSlice } from './deviceSlice';

export type AppStoreState = ThemeSlice & PCSlice & DeviceSlice;

export const useStore = create<AppStoreState>()(
  persist(
    (...a) => ({
      ...createThemeSlice(...a),
      ...createPCSlice(...a),
      ...createDeviceSlice(...a),
    }),
    {
      name: 'pccontroller-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        mode: state.mode,
        activePresetId: state.activePresetId,
      }),
    }
  )
);

export type StoreState = AppStoreState;
export * from './themeSlice';
export * from './pcSlice';
export * from './deviceSlice';
