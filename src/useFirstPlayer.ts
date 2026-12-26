import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

const RESULT_MS = 4000;

export type Spotlight = { player: number; chosen: boolean };

/** Picks a player at random, moving a spotlight around the table until it settles. */
export function useFirstPlayer() {
  const [spotlight, setSpotlight] = useState<Spotlight | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reduceMotion = useRef(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => { reduceMotion.current = enabled; },
      () => {},
    );
    return () => clearTimeout(timer.current);
  }, []);

  const clear = () => {
    clearTimeout(timer.current);
    setSpotlight(null);
  };

  /** `order` lists the players as they sit around the table. */
  const pick = (order: number[]) => {
    clearTimeout(timer.current);
    const target = Math.floor(Math.random() * order.length);
    const laps = Math.ceil(12 / order.length);
    const last = laps * order.length + target;
    const visit = (step: number) => {
      const chosen = step === last;
      setSpotlight({ player: order[step % order.length], chosen });
      // Slows down towards the end, like a wheel.
      const wait = 60 + 300 * (step / last) ** 3;
      timer.current = chosen
        ? setTimeout(() => setSpotlight(null), RESULT_MS)
        : setTimeout(() => visit(step + 1), wait);
    };
    visit(reduceMotion.current ? last : 0);
  };

  return { spotlight, pick, clear };
}
