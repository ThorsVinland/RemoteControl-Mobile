import { DeviceEventEmitter, NativeModules, PermissionsAndroid, Platform } from 'react-native';

export interface SyncEventPayload {
  type: 'text' | 'file' | 'image';
  fileName?: string;
  text?: string;
}

interface RemoteNotificationNative {
  prepare?: () => void;
  setSession?: (pcName: string | null, pcIp: string | null) => void;
  clearSession?: () => void;
  show?: (title: string, body: string, pcIp: string | null) => void;
  dismiss?: () => void;
  isIgnoringBatteryOptimizations?: () => Promise<boolean>;
  requestIgnoreBatteryOptimizations?: () => void;
}

const getNativeModule = (): RemoteNotificationNative | undefined =>
  NativeModules.RemoteNotification as RemoteNotificationNative | undefined;

export const NotificationService = {
  async setup(): Promise<void> {
    if (Platform.OS !== 'android') return;

    try {
      if (Platform.Version >= 33) {
        const alreadyGranted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
        );
        if (!alreadyGranted) {
          await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
          );
        }
      }
      const native = getNativeModule();
      native?.prepare?.();
      native?.dismiss?.();
    } catch (e) {
      console.warn('Notification setup failed:', e);
    }
  },

  setSession(pcName?: string, pcIp?: string): void {
    if (Platform.OS !== 'android') return;
    try {
      getNativeModule()?.setSession?.(pcName ?? null, pcIp ?? null);
    } catch (e) {
      console.warn('Failed to set notification session:', e);
    }
  },

  clearSession(): void {
    if (Platform.OS !== 'android') return;
    try {
      getNativeModule()?.clearSession?.();
    } catch (e) {
      console.warn('Failed to clear notification session:', e);
    }
  },

  async show(pcName?: string, pcIp?: string): Promise<void> {
    if (Platform.OS !== 'android') return;
    try {
      const native = getNativeModule();
      const title = pcName ? `Connected to ${pcName}` : 'Remote PC is running';
      const body = pcName
        ? pcIp
          ? `${pcIp} • Background sync active`
          : 'Background sync active'
        : 'Tap to return to the app';
      native?.show?.(title, body, pcIp ?? null);
    } catch (e) {
      console.warn('Failed to show notification:', e);
    }
  },

  async dismiss(): Promise<void> {
    if (Platform.OS !== 'android') return;
    try {
      getNativeModule()?.dismiss?.();
    } catch (e) {
      console.warn('Failed to dismiss notification:', e);
    }
  },

  subscribeSyncEvents(listener: (event: SyncEventPayload) => void): () => void {
    if (Platform.OS !== 'android') return () => {};
    const sub = DeviceEventEmitter.addListener('RemotePCSyncEvent', listener);
    return () => sub.remove();
  },

  async isIgnoringBatteryOptimizations(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;
    try {
      const fn = getNativeModule()?.isIgnoringBatteryOptimizations;
      if (!fn) return true;
      return await fn();
    } catch {
      return false;
    }
  },

  requestIgnoreBatteryOptimizations(): void {
    if (Platform.OS !== 'android') return;
    try {
      getNativeModule()?.requestIgnoreBatteryOptimizations?.();
    } catch {}
  },
};
