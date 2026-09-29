import { useSyncExternalStore } from "react";

let version = 0;
const listeners = new Set<() => void>();

export function bumpRefresh() {
  version += 1;
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useRefreshVersion() {
  return useSyncExternalStore(subscribe, () => version, () => 0);
}
