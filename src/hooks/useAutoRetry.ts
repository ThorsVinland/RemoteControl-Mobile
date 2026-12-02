import { useEffect, useState, useCallback } from 'react';
import { useStore } from '../store';
import { ApiService } from '../services/ApiService';
import { showToast } from '../utils/toast';

export function useAutoRetry() {
  const connectedPC = useStore((state) => state.connectedPC);
  const [isConnected, setIsConnected] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [pingMs, setPingMs] = useState<number | null>(null);

  const checkConnection = useCallback(async () => {
    if (!connectedPC) {
      setIsConnected(false);
      setPingMs(null);
      return;
    }
    setIsChecking(true);
    try {
      const res = await ApiService.ping(connectedPC.ip, 2000);
      setPingMs(res.pingMs);
      setIsConnected((prev) => {
        if (!prev) {
          showToast(`Reconnected to ${connectedPC.name}`);
        }
        return true;
      });
    } catch {
      setPingMs(null);
      setIsConnected(false);
    } finally {
      setIsChecking(false);
    }
  }, [connectedPC]);

  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  // Live ping every 2.5s while connected, or fast retry every 1.5s when disconnected
  useEffect(() => {
    if (!connectedPC) return;

    if (!isConnected) {
      const retryInterval = setInterval(() => {
        if (!isChecking) {
          checkConnection();
        }
      }, 1500);
      return () => clearInterval(retryInterval);
    }

    let cancelled = false;
    const pingInterval = setInterval(async () => {
      if (cancelled) return;
      try {
        const res = await ApiService.ping(connectedPC.ip, 2000);
        if (cancelled) return;
        setPingMs(res.pingMs);
      } catch {
        if (cancelled) return;
        setPingMs(null);
        setIsConnected(false);
      }
    }, 2500);

    return () => {
      cancelled = true;
      clearInterval(pingInterval);
    };
  }, [connectedPC, isConnected, isChecking, checkConnection]);

  return {
    isConnected,
    isChecking,
    pingMs,
    checkConnection,
  };
}
