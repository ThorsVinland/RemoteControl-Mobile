import { useRef, useCallback, useEffect } from 'react';
import { AppState } from 'react-native';

export function useHoldRepeat(callback: () => Promise<void> | void, intervalMs: number = 100) {
  const isPressedRef = useRef(false);
  const sessionRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbackRef = useRef(callback);

  // Keep callback up to date without triggering re-renders
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const stop = useCallback(() => {
    isPressedRef.current = false;
    sessionRef.current += 1;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const executeLoop = useCallback(async (sessionId: number) => {
    if (!isPressedRef.current || sessionRef.current !== sessionId) return;

    try {
      await callbackRef.current();
    } catch (e) {
      // ignore errors
    }

    // Schedule next execution only if still pressed in the same press session
    if (isPressedRef.current && sessionRef.current === sessionId) {
      timeoutRef.current = setTimeout(() => executeLoop(sessionId), intervalMs);
    }
  }, [intervalMs]);

  const onPressIn = useCallback(() => {
    stop();
    isPressedRef.current = true;
    const sessionId = sessionRef.current;
    executeLoop(sessionId);
  }, [executeLoop, stop]);

  const onPressOut = useCallback(() => {
    stop();
  }, [stop]);

  // Clear timer on unmount or app backgrounding
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        stop();
      }
    });
    return () => {
      sub.remove();
      stop();
    };
  }, [stop]);

  return { onPressIn, onPressOut, stop };
}
