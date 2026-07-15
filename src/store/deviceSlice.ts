import { StateCreator } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceService } from '../services/DeviceService';

export interface DeviceSlice {
  uuid: string;
  deviceName: string;
  soundsEnabled: boolean;
  setUUID: (uuid: string) => void;
  setDeviceName: (name: string) => Promise<void>;
  setSoundsEnabled: (value: boolean) => Promise<void>;
  setClipboardSyncEnabled: (value: boolean) => Promise<void>;
  clipboardSyncEnabled: boolean;
  initializeDevice: () => Promise<void>;
}

export const createDeviceSlice: StateCreator<DeviceSlice, [], [], DeviceSlice> = (set) => ({
  uuid: '',
  deviceName: 'My Phone',
  soundsEnabled: true,
  clipboardSyncEnabled: false,
  setUUID: (uuid) => set({ uuid }),
  setDeviceName: async (name) => {
    await DeviceService.setDeviceName(name);
    set({ deviceName: name });
  },
  setSoundsEnabled: async (value) => {
    try {
      await AsyncStorage.setItem('sounds_enabled', value ? 'true' : 'false');
    } catch (error) {
      console.error('Failed to save sounds_enabled in AsyncStorage:', error);
    }
    set({ soundsEnabled: value });
  },
  setClipboardSyncEnabled: async (value) => {
    try {
      await AsyncStorage.setItem('clipboard_sync_enabled', value ? 'true' : 'false');
    } catch (error) {
      console.error('Failed to save clipboard_sync_enabled in AsyncStorage:', error);
    }
    set({ clipboardSyncEnabled: value });
  },
  initializeDevice: async () => {
    const uuid = await DeviceService.getUUID();
    const deviceName = await DeviceService.getDeviceName();

    let soundsEnabled = true;
    try {
      const storedSounds = await AsyncStorage.getItem('sounds_enabled');
      if (storedSounds !== null) {
        soundsEnabled = storedSounds === 'true';
      }
    } catch (error) {
      console.error('Failed to read sounds_enabled from AsyncStorage:', error);
    }

    let clipboardSyncEnabled = false;
    try {
      const storedClipboard = await AsyncStorage.getItem('clipboard_sync_enabled');
      if (storedClipboard !== null) {
        clipboardSyncEnabled = storedClipboard === 'true';
      }
    } catch (error) {
      console.error('Failed to read clipboard_sync_enabled from AsyncStorage:', error);
    }

    set({ uuid, deviceName, soundsEnabled, clipboardSyncEnabled });
  },
});
