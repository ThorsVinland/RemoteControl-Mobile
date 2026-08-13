import { useRef, useCallback, useEffect } from 'react';

export function useHoldRepeat(callback: () => Promise<void> | void, intervalMs: number = 100) {
  const isPressedRef = useRef(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const callbackRef = useRef(callback);

  // Keep callback up to date without triggering re-renders
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const stop = useCallback(() => {
    isPressedRef.current = false;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const executeLoop = useCallback(async () => {
    if (!isPressedRef.current) return;

    try {
      await callbackRef.current();
    } catch (e) {
      // ignore errors
    }

    // Schedule next execution only if still pressed
    if (isPressedRef.current) {
      timeoutRef.current = setTimeout(executeLoop, intervalMs);
    }
  }, [intervalMs]);

  const onPressIn = useCallback(() => {
    stop();
    isPressedRef.current = true;
    executeLoop();
  }, [executeLoop, stop]);

  const onPressOut = useCallback(() => {
    stop();
  }, [stop]);

  // Clear timer on unmount
  useEffect(() => {
    return stop;
  }, [stop]);

  return { onPressIn, onPressOut };
}
