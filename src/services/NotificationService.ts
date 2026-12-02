import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

interface RemoteNotificationNative {
  prepare?: () => void;
  show?: (title: string, body: string, pcIp: string | null) => void;
  dismiss?: () => void;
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

  async show(pcName?: string, pcIp?: string): Promise<void> {
    if (Platform.OS !== 'android') return;
    try {
      const native = getNativeModule();
      const title = pcName ? `Connected to ${pcName}` : 'Remote PC is running';
      const body = pcName
        ? pcIp
          ? `${pcIp} • Tap to return or use quick controls`
          : 'Tap to return to controls'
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
};
