import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { useStore } from '../store';
import { ClipboardSyncService } from '../services/ClipboardSyncService';
import { FileTransferService } from '../services/FileTransferService';
import { showToast } from '../utils/toast';

export function useKeepAlive() {
  const connectedPC = useStore((state) => state.connectedPC);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // On Android, RemoteNotificationCleanupService handles /poll continuously in foreground & background.
    if (!connectedPC || Platform.OS === 'android') {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = setInterval(async () => {
      if (AppState.currentState !== 'active') return;
      try {
        const response = await fetch(`http://${connectedPC.ip}:5000/poll`);
        if (response.ok) {
          const command = await response.text();
          const alertsEnabled = useStore.getState().incomingAlertsEnabled;
          if (command === 'PULL_FROM_PC') {
            await ClipboardSyncService.pullFromPc(connectedPC.ip);
          } else if (command === 'PUSH_TO_PC') {
            await ClipboardSyncService.pushToPc(connectedPC.ip);
          } else if (command === 'PULL_TEXT_FROM_PC') {
            const ok = await ClipboardSyncService.pullTextFromPc(connectedPC.ip);
            if (alertsEnabled) {
              showToast(ok ? 'Text received from PC' : 'No text on PC clipboard');
            }
          } else if (command === 'PULL_IMAGE_FROM_PC') {
            const ok = await ClipboardSyncService.pullImageFromPc(connectedPC.ip);
            if (alertsEnabled) {
              showToast(ok ? 'Image received from PC' : 'No image on PC clipboard');
            }
          } else if (command === 'PUSH_TEXT_TO_PC') {
            const ok = await ClipboardSyncService.pushTextToPc(connectedPC.ip);
            showToast(ok ? 'Text sent to PC' : 'No text in phone clipboard');
          } else if (command === 'PUSH_IMAGE_TO_PC') {
            const ok = await ClipboardSyncService.pushImageToPc(connectedPC.ip);
            showToast(ok ? 'Image sent to PC' : 'No image in phone clipboard');
          } else if (command === 'PULL_FILE_FROM_PC') {
            const res = await FileTransferService.downloadPendingFile(connectedPC.ip);
            if (res.status === 'success' && alertsEnabled) {
              showToast(`Saved ${res.fileName || 'file'}`);
            }
          }
        }
      } catch {
        // Silently ignore polling errors; useAutoRetry handles disconnects
      }
    }, 2000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [connectedPC]);
}
