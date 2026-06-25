import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateUUID } from '../utils/generateUUID';
import {
  STORAGE_KEY_DEVICE_NAME,
  SECURE_KEY_DEVICE_UUID,
  DEFAULT_DEVICE_NAME,
} from '../utils/constants';

export class DeviceService {
  /**
   * Retrieves the secure device UUID. If it does not exist, generates a new one,
   * stores it, and returns it.
   */
  static async getUUID(): Promise<string> {
    try {
      let uuid = await SecureStore.getItemAsync(SECURE_KEY_DEVICE_UUID);
      if (!uuid) {
        uuid = generateUUID();
        await SecureStore.setItemAsync(SECURE_KEY_DEVICE_UUID, uuid);
      }
      return uuid;
    } catch (error) {
      console.error('Failed to get/generate device UUID from SecureStore:', error);
      // Fallback
      return 'err-secure-uuid-fallback';
    }
  }

  /**
   * Retrieves the device name from AsyncStorage, falling back to the default name.
   */
  static async getDeviceName(): Promise<string> {
    try {
      const name = await AsyncStorage.getItem(STORAGE_KEY_DEVICE_NAME);
      return name !== null ? name : DEFAULT_DEVICE_NAME;
    } catch (error) {
      console.error('Failed to get device name from AsyncStorage:', error);
      return DEFAULT_DEVICE_NAME;
    }
  }

  /**
   * Saves the device name to AsyncStorage.
   */
  static async setDeviceName(name: string): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY_DEVICE_NAME, name);
    } catch (error) {
      console.error('Failed to set device name in AsyncStorage:', error);
      throw error;
    }
  }
}
