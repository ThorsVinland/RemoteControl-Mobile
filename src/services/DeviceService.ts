import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';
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
   * Retrieves the system hardware/user-friendly phone name when available.
   */
  static async getSystemDeviceName(): Promise<string> {
    try {
      if (Platform.OS === 'android' && NativeModules.FileTransfer?.getSystemDeviceName) {
        const nativeName = await NativeModules.FileTransfer.getSystemDeviceName();
        if (nativeName && String(nativeName).trim().length > 0) {
          return String(nativeName).trim();
        }
      }
    } catch {
      // fallback below
    }
    return DEFAULT_DEVICE_NAME;
  }

  /**
   * Retrieves the device name from AsyncStorage, falling back to the system phone name.
   */
  static async getDeviceName(): Promise<string> {
    try {
      const name = await AsyncStorage.getItem(STORAGE_KEY_DEVICE_NAME);
      if (name !== null && name.trim().length > 0 && name !== DEFAULT_DEVICE_NAME) {
        return name;
      }
      return await this.getSystemDeviceName();
    } catch (error) {
      console.error('Failed to get device name from AsyncStorage:', error);
      return await this.getSystemDeviceName();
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
