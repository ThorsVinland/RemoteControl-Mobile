import { DeviceEventEmitter, NativeModules, PermissionsAndroid, Platform } from 'react-native';

export interface SyncEventPayload {
  type: 'text' | 'file' | 'image';
  fileName?: string;
  text?: string;
}

export interface PermissionItem {
  id: string;
  title: string;
  description: string;
  granted: boolean;
  actionType:
    | 'runtime_permission'
    | 'notification_settings'
    | 'battery_optimization'
    | 'background_data'
    | 'app_settings';
  manifestPermission: string | null;
}

export interface SyncDiagnostics {
  serviceRunning: boolean;
  pollRunning: boolean;
  pcIp: string | null;
  pollCount: number;
  lastPollAgeMs: number;
  lastError: string | null;
}

interface RemoteNotificationNative {
  prepare?: () => void;
  setSession?: (pcName: string | null, pcIp: string | null) => void;
  clearSession?: () => void;
  show?: (title: string, body: string, pcIp: string | null) => void;
  dismiss?: () => void;
  isIgnoringBatteryOptimizations?: () => Promise<boolean>;
  requestIgnoreBatteryOptimizations?: () => void;
  getPermissionsStatus?: () => Promise<PermissionItem[]>;
  getSyncDiagnostics?: () => Promise<SyncDiagnostics>;
  openNotificationSettings?: () => void;
  openBackgroundDataSettings?: () => void;
  openAppSettings?: () => void;
  setIncomingAlertsEnabled?: (enabled: boolean) => void;
  isIncomingAlertsEnabled?: () => Promise<boolean>;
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

  async getPermissionsStatus(): Promise<PermissionItem[]> {
    if (Platform.OS !== 'android') return [];
    try {
      const fn = getNativeModule()?.getPermissionsStatus;
      if (!fn) return [];
      return await fn();
    } catch {
      return [];
    }
  },

  async requestPermissionItem(item: PermissionItem): Promise<void> {
    if (Platform.OS !== 'android') return;
    const native = getNativeModule();
    try {
      if (item.actionType === 'battery_optimization') {
        native?.requestIgnoreBatteryOptimizations?.();
        return;
      }
      if (item.actionType === 'notification_settings') {
        native?.openNotificationSettings?.();
        return;
      }
      if (item.actionType === 'background_data') {
        native?.openBackgroundDataSettings?.();
        return;
      }
      if (item.actionType === 'app_settings') {
        native?.openAppSettings?.();
        return;
      }

      if (item.actionType === 'runtime_permission' && item.manifestPermission) {
        if (item.id === 'storage' && Number(Platform.Version) < 29) {
          const res = await PermissionsAndroid.requestMultiple([
            PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
            PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
          ]);
          const ok =
            res[PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE] === PermissionsAndroid.RESULTS.GRANTED &&
            res[PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE] === PermissionsAndroid.RESULTS.GRANTED;
          if (!ok) {
            native?.openAppSettings?.();
          }
          return;
        }

        const result = await PermissionsAndroid.request(item.manifestPermission as any);
        if (result !== PermissionsAndroid.RESULTS.GRANTED) {
          if (item.id === 'notifications') {
            native?.openNotificationSettings?.();
          } else if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
            native?.openAppSettings?.();
          }
        }
        return;
      }

      native?.openAppSettings?.();
    } catch {
      native?.openAppSettings?.();
    }
  },

  async getSyncDiagnostics(): Promise<SyncDiagnostics | null> {
    if (Platform.OS !== 'android') return null;
    try {
      const fn = getNativeModule()?.getSyncDiagnostics;
      if (!fn) return null;
      return await fn();
    } catch {
      return null;
    }
  },

  openAppSettings(): void {
    if (Platform.OS !== 'android') return;
    try {
      getNativeModule()?.openAppSettings?.();
    } catch {}
  },

  openNotificationSettings(): void {
    if (Platform.OS !== 'android') return;
    try {
      getNativeModule()?.openNotificationSettings?.();
    } catch {}
  },

  setIncomingAlertsEnabled(enabled: boolean): void {
    if (Platform.OS !== 'android') return;
    try {
      getNativeModule()?.setIncomingAlertsEnabled?.(enabled);
    } catch {}
  },

  async isIncomingAlertsEnabled(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;
    try {
      const fn = getNativeModule()?.isIncomingAlertsEnabled;
      if (!fn) return true;
      return await fn();
    } catch {
      return true;
    }
  },
};
