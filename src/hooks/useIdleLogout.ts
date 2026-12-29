import { useEffect, useRef } from 'react';

export function useIdleLogout({
  enabled,
  timeoutMinutes,
  onTimeout,
}: {
  enabled: boolean;
  timeoutMinutes: number;
  onTimeout: () => void;
}) {
  const timerRef = useRef<number | null>(null);
  const callbackRef = useRef(onTimeout);
  callbackRef.current = onTimeout;

  useEffect(() => {
    if (!enabled || !timeoutMinutes || timeoutMinutes <= 0) return;

    const ms = timeoutMinutes * 60_000;
    const reset = () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        callbackRef.current();
      }, ms);
    };

    const events: (keyof WindowEventMap)[] = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    reset();

    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [enabled, timeoutMinutes]);
}
