import { ToastAndroid, Platform } from 'react-native';
import { useAlertStore } from '../hooks/useCustomAlert';

/**
 * Displays a cross-platform toast or alert dialog on the screen.
 */
export function showToast(message: string) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    useAlertStore.getState().showAlert('PC Server', message, [{ text: 'OK' }]);
  }
}
