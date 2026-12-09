import { useEffect, useState, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import { useStore } from '../store';
import { ApiService } from '../services/ApiService';
import { showToast } from '../utils/toast';

export function useAutoRetry() {
  const connectedPC = useStore((state) => state.connectedPC);
  const [isConnected, setIsConnected] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const appStateRef = useRef(AppState.currentState);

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
      // Ignore failures caused while transitioning out to background
      if (AppState.currentState !== 'active') return;
      setPingMs(null);
      setIsConnected(false);
    } finally {
      setIsChecking(false);
    }
  }, [connectedPC]);

  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  useEffect(() => {
    let resumeTimer: ReturnType<typeof setTimeout> | null = null;
    const sub = AppState.addEventListener('change', (nextState) => {
      const prev = appStateRef.current;
      appStateRef.current = nextState;
      if (resumeTimer) {
        clearTimeout(resumeTimer);
        resumeTimer = null;
      }
      if (prev !== 'active' && nextState === 'active' && connectedPC) {
        resumeTimer = setTimeout(() => {
          if (appStateRef.current === 'active') {
            checkConnection();
          }
        }, 250);
      }
    });
    return () => {
      if (resumeTimer) clearTimeout(resumeTimer);
      sub.remove();
    };
  }, [connectedPC, checkConnection]);

  // Live ping every 2.5s while app is active, or fast retry every 1.5s when disconnected
  useEffect(() => {
    if (!connectedPC) return;

    if (!isConnected) {
      const retryInterval = setInterval(() => {
        if (AppState.currentState !== 'active') return;
        if (!isChecking) {
          checkConnection();
        }
      }, 1500);
      return () => clearInterval(retryInterval);
    }

    let cancelled = false;
    const pingInterval = setInterval(async () => {
      if (cancelled || AppState.currentState !== 'active') return;
      try {
        const res = await ApiService.ping(connectedPC.ip, 2000);
        if (cancelled || AppState.currentState !== 'active') return;
        setPingMs(res.pingMs);
      } catch {
        if (cancelled || AppState.currentState !== 'active') return;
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
