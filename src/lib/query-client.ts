import { QueryClient } from '@tanstack/react-query';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';

// Bump this when releasing breaking changes to cached data structure.
// Old caches are automatically discarded.
const CACHE_BUSTER = 1;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 1000 * 60 * 30,    // 30 minutes
      staleTime: 1000 * 60 * 2,  // 2 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

// Clear old cache keys from previous versions
try {
  const oldKeys = ['finset-query-cache', 'tyrion-query-cache-v2'];
  oldKeys.forEach(key => {
    if (localStorage.getItem(key)) localStorage.removeItem(key);
  });
} catch {}

export const persister = createSyncStoragePersister({
  storage: localStorage,
  key: `tyrion-query-cache-v3-b${CACHE_BUSTER}`,
  throttleTime: 3000,
  // Safe deserialization: if cache is corrupted, return undefined (cache is skipped)
  deserialize: (data) => {
    try {
      return JSON.parse(data);
    } catch {
      console.warn('[query-client] Cache corrompido detectado — descartando e começando limpo.');
      try { localStorage.removeItem(`tyrion-query-cache-v3-b${CACHE_BUSTER}`); } catch {}
      return undefined;
    }
  },
});
