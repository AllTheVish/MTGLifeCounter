import { useEffect, useRef } from 'react';

const REPEAT_MS = 500;

/** Pressable props that call `step` on a long press and keep calling it until release. */
export function useHold(step: () => void, disabled = false) {
  const latest = useRef(step);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const stop = () => clearInterval(timer.current);

  useEffect(() => {
    latest.current = step;
  });
  // Also stop when the button goes away or is disabled mid-hold, as no release may follow.
  useEffect(() => () => clearInterval(timer.current), [disabled]);

  return {
    onLongPress: () => {
      stop();
      step();
      timer.current = setInterval(() => latest.current(), REPEAT_MS);
    },
    onPressOut: stop,
  };
}
