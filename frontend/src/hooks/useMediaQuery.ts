import { useCallback, useSyncExternalStore } from 'react';

/** Theo dõi 1 media query (VD '(min-width: 768px)') — đổi kích thước / xoay máy thì tự cập nhật. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    [query]
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
