import { useSyncExternalStore } from 'react';
const subscribe = (notify: () => void) => {
  window.addEventListener('resize', notify);
  return () => window.removeEventListener('resize', notify);
};
const snapshot = () => window.innerWidth;
// RN Web's server dimensions are zero. Match that during hydration, then update.
const serverSnapshot = () => 0;
export function useResponsiveWidth(): number {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
