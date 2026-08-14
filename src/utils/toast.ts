import { useToastStore } from '../hooks/useCustomToast';

/**
 * Displays a custom toast on the screen respecting the theme.
 */
export function showToast(message: string) {
  useToastStore.getState().showToast(message);
}
