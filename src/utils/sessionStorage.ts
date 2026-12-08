/**
 * Safely reads a boolean flag stored as `'1'` in `window.sessionStorage`.
 */
export function getSessionFlag(key: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

/**
 * Safely writes or removes a `'1'` boolean flag in `window.sessionStorage`.
 */
export function setSessionFlag(key: string, enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.sessionStorage.setItem(key, '1');
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

/**
 * Safely reads and parses a JSON object from `window.sessionStorage`.
 */
export function readSessionJson<T extends object>(key: string): Partial<T> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Partial<T>;
  } catch {
    return null;
  }
}

/**
 * Safely serializes and saves JSON data to `window.sessionStorage`.
 */
export function writeSessionJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

/**
 * Safely removes a key from `window.sessionStorage`.
 */
export function removeSessionKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}
