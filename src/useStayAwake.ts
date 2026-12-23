import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

const TAG = 'game';

/**
 * Keeps the screen on during a game. Expo's own hook is not enough in a
 * browser: the lock is dropped whenever the page is hidden and never taken
 * again, and it can be refused until the user has touched the page. So this
 * asks again on return, and on the next `activity` after a refusal.
 */
export function useStayAwake(activity: unknown) {
  const refused = useRef(false);
  const request = () =>
    activateKeepAwakeAsync(TAG).then(
      () => { refused.current = false; },
      () => { refused.current = true; },
    );

  useEffect(() => {
    request();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') request();
    });
    return () => {
      subscription.remove();
      deactivateKeepAwake(TAG).catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (refused.current) request();
  }, [activity]);
}
