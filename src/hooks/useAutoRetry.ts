import { useEffect, useState, useCallback } from 'react';
import { useStore } from '../store';
import { ApiService } from '../services/ApiService';
import { showToast } from '../utils/toast';

export function useAutoRetry() {
  const connectedPC = useStore((state) => state.connectedPC);
  const [isConnected, setIsConnected] = useState(true);
  const [isChecking, setIsChecking] = useState(false);

  const checkConnection = useCallback(async () => {
    if (!connectedPC) {
      setIsConnected(false);
      return;
    }
    setIsChecking(true);
    try {
      await ApiService.ping(connectedPC.ip);
      setIsConnected((prev) => {
        if (!prev) {
          showToast(`Reconnected to ${connectedPC.name}`);
        }
        return true;
      });
    } catch (error) {
      setIsConnected((prev) => {
        if (prev) {
          showToast('Connection lost. Retrying...');
        }
        return false;
      });
    } finally {
      setIsChecking(false);
    }
  }, [connectedPC]);

  // Check connection state when the selected PC changes
  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  // Periodic heartbeat retry only when disconnected
  useEffect(() => {
    if (!connectedPC) return;

    const intervalId = setInterval(() => {
      if (!isConnected && !isChecking) {
        checkConnection();
      }
    }, 5000);

    return () => clearInterval(intervalId);
  }, [connectedPC, isConnected, isChecking, checkConnection]);

  return {
    isConnected,
    isChecking,
    checkConnection,
  };
}
