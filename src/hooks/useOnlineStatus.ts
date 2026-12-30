/**
 * Lightweight hook tracking browser online/offline connectivity via window events.
 * Safe in non-DOM environments (defaults to true when navigator is unavailable).
 */

import { useEffect, useState } from 'react';

const getInitialStatus = (): boolean =>
  typeof navigator !== 'undefined' ? navigator.onLine !== false : true;

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(getInitialStatus);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
