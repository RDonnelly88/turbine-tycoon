import { useSyncExternalStore } from "react";

import { load, save, watch, type Store } from "@/lib/store";

/** A piece of what's kept in the browser, and how to change it. Null on the server, which can't see it. */
export function useStored<T>(store: Store<T>) {
  const value = useSyncExternalStore(
    watch,
    () => load(store),
    () => undefined,
  );
  return {
    ready: value !== undefined,
    value: value ?? store.initial,
    set: (next: T) => save(store, next),
  };
}
