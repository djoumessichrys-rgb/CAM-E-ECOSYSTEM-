// Safe Web Storage adapter that gracefully falls back to an in-memory Map
// inside sandboxed / cross-origin preview iframes or private browsing modes
// where window.localStorage throws DOMException (SecurityError).

const memoryStore = new Map<string, string>();

function canUseLocalStorage(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const probeKey = '__cam_e_storage_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export const safeStorage = {
  getItem(key: string): string | null {
    try {
      if (canUseLocalStorage()) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // fall through to memory
    }
    return memoryStore.has(key) ? (memoryStore.get(key) ?? null) : null;
  },

  setItem(key: string, value: string): void {
    memoryStore.set(key, value);
    try {
      if (canUseLocalStorage()) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // ignore quota / iframe security errors
    }
  },

  removeItem(key: string): void {
    memoryStore.delete(key);
    try {
      if (canUseLocalStorage()) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // ignore
    }
  },
};
