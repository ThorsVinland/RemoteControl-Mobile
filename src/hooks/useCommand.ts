import { useState } from 'react';
import { useStore } from '../store';
import { ApiService } from '../services/ApiService';
import { showToast } from '../utils/toast';

export { showToast } from '../utils/toast';

export function useCommand() {
  const connectedPC = useStore((state) => state.connectedPC);
  const setConnectedPC = useStore((state) => state.setConnectedPC);
  const [isLoading, setIsLoading] = useState(false);

  const executeCommand = async (command: string) => {
    if (!connectedPC) {
      showToast('No PC connected');
      return;
    }

    setIsLoading(true);
    try {
      await ApiService.sendCommand(connectedPC.ip, command);

      // If the stopserver command is sent, we disconnect locally since the server is stopping
      if (command === 'stopserver') {
        setConnectedPC(null);
      }
    } catch (error: any) {
      console.warn(`Command "${command}" failed:`, error);
    } finally {
      setIsLoading(false);
    }
  };

  return { executeCommand, isLoading };
}
