import { create } from 'zustand';
import { AlertButton } from '../components/CustomAlert';

interface AlertState {
  visible: boolean;
  title: string;
  message: string;
  buttons: AlertButton[];
  showAlert: (title: string, message: string, buttons?: AlertButton[]) => void;
  hideAlert: () => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  visible: false,
  title: '',
  message: '',
  buttons: [],
  showAlert: (title, message, buttons = [{ text: 'OK', onPress: () => set({ visible: false }) }]) => {
    // Intercept button presses to also hide the alert
    const wrappedButtons = buttons.map(btn => ({
      ...btn,
      onPress: () => {
        if (btn.onPress) btn.onPress();
        set({ visible: false });
      }
    }));
    set({ visible: true, title, message, buttons: wrappedButtons });
  },
  hideAlert: () => set({ visible: false }),
}));

export function useCustomAlert() {
  const alertState = useAlertStore();
  return alertState;
}
