/**
 * utils.js - small shared helpers.
 */

/** Wait until the user stops triggering a function before running it. */
export function debounce(fn, wait = 400) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text so API data is safe to place inside innerHTML. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

/** Shortcut for querySelector. */
export const $ = (selector, root = document) => root.querySelector(selector);