/** What the player's done, in their own browser: one key for each part of the game. */
export type Store<T> = { key: string; read: (value: unknown) => T | null; initial: T };

const cache = new Map<string, unknown>();
const listeners = new Set<() => void>();

export function load<T>({ key, read, initial }: Store<T>): T {
  if (cache.has(key)) return cache.get(key) as T;
  let value = initial;
  try {
    const raw = window.localStorage.getItem(key);
    value = (raw && read(JSON.parse(raw))) || initial;
  } catch {}
  cache.set(key, value);
  return value;
}

export function save<T>({ key }: Store<T>, value: T) {
  cache.set(key, value);
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {}
  for (const l of listeners) l();
}

export function watch(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}
