import { useEffect, useState } from 'react';
import { load, save } from './storage';

/**
 * A list backed by localStorage. Hydrates on first render, writes on change.
 */
export function usePersistentList<T>(key: string, migrate?: (item: unknown) => T) {
  const [items, setItems] = useState<T[]>(() => {
    const stored = load<unknown>(key);
    return migrate ? stored.map(migrate) : (stored as T[]);
  });

  useEffect(() => {
    save(key, items);
  }, [key, items]);

  return [items, setItems] as const;
}
