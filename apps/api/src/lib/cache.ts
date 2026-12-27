import NodeCache from "node-cache";

const cache = new NodeCache({ stdTTL: 60, useClones: false });

/**
 * Keeps a result in memory for a minute, for data that is read constantly and rarely changes.
 * Requests that arrive while it loads share the same load. Failures are not kept.
 */
export function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const known = cache.get<Promise<T>>(key);
  if (known) return known;
  const loading = load();
  cache.set(key, loading);
  loading.catch(() => cache.del(key));
  return loading;
}

export const clearCache = () => cache.flushAll();
