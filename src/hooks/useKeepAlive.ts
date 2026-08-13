import { useEffect, useRef } from 'react';
import { useStore } from '../store';
import { ApiService } from '../services/ApiService';
import { ClipboardSyncService } from '../services/ClipboardSyncService';

export function useKeepAlive() {
  const connectedPC = useStore((state) => state.connectedPC);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!connectedPC) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    // Start polling every 3 seconds
    timerRef.current = setInterval(async () => {
      try {
        const response = await fetch(`http://${connectedPC.ip}:5000/poll`);
        if (response.ok) {
          const command = await response.text();
          if (command === 'PULL_FROM_PC') {
            // The PC requested the phone to pull the clipboard from the PC
            await ClipboardSyncService.pullFromPc(connectedPC.ip);
          } else if (command === 'PUSH_TO_PC') {
            // The PC requested the phone to push the clipboard to the PC
            await ClipboardSyncService.pushToPc(connectedPC.ip);
          }
        }
      } catch (error) {
        // Silently ignore polling errors to not spam the console during brief disconnects
      }
    }, 3000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [connectedPC]);
}
