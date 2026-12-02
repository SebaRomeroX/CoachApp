import { useEffect, useState } from 'react';
import { load, save } from './storage';

/**
 * A list backed by localStorage. Hydrates on first render, writes on change.
 */
export function usePersistentList<T>(key: string) {
  const [items, setItems] = useState<T[]>(() => load<T>(key));

  useEffect(() => {
    save(key, items);
  }, [key, items]);

  return [items, setItems] as const;
}
