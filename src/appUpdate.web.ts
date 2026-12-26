import { useSyncExternalStore } from 'react';

let ready = false;
const listeners = new Set<() => void>();

// sw.js only exists in production builds (see scripts/make-service-worker.js).
if (!__DEV__ && 'serviceWorker' in navigator) {
  const worker = navigator.serviceWorker;
  let installed = worker.controller !== null;
  // A new version takes over as soon as it has downloaded, but this page still runs the old code.
  worker.addEventListener('controllerchange', () => {
    ready = installed;
    // The very first install also ends up here, and is not an update.
    installed = true;
    listeners.forEach((listener) => listener());
  });
  worker.register('sw.js').then(
    (registration) => {
      // An app on the home screen can stay open for days, so look again whenever it is reopened.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      });
    },
    (error) => console.warn('Offline support is unavailable:', error.message),
  );
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Whether a new version has downloaded and needs only a reload. */
export const useUpdateReady = () => useSyncExternalStore(subscribe, () => ready, () => false);
export const applyUpdate = () => window.location.reload();
