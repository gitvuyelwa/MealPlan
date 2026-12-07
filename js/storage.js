/**
 * storage.js - safe wrappers around localStorage.
 * Storage can be full or blocked, so every call is wrapped in try/catch.
 */
const PREFIX = 'plateplan.';

/** Read a saved value, or return the fallback. */
export function loadData(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/** Save a value as JSON. Failures are ignored so the app keeps working. */
export function saveData(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage unavailable: the data just will not persist.
  }
}