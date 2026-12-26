// The browser's storage, which can be blocked, as in some private windows, or full. Nothing in the app may depend on it.

/** Null if it was never saved, or can't be read. */
export function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Null takes it away. */
export function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // It still works until they leave.
  }
}
