import { ToastAndroid, Platform, Alert } from 'react-native';

/**
 * Displays a cross-platform toast or alert dialog on the screen.
 */
export function showToast(message: string) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert('PC Server', message, [{ text: 'OK' }], { cancelable: true });
  }
}
