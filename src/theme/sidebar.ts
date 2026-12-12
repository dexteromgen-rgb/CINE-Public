import { useSyncExternalStore } from 'react';

/**
 * Desktop sidebar state (>=1200px): collapsed to the rail by default,
 * expands while the mouse hovers over it, collapses when it leaves.
 * Owner's choice: hover, not a toggle button.
 */
let collapsed = true;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function setSidebarCollapsed(value: boolean) {
  if (collapsed === value) return;
  collapsed = value;
  emit();
}

export function useSidebarCollapsed(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => collapsed,
    () => collapsed,
  );
}
