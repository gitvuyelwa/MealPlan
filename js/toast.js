/**
 * toast.js - short status messages announced to screen readers (#toast has role="status").
 */
let timer;

/** Show a message at the bottom of the screen for a few seconds. */
export function showToast(message, duration = 2600) {
  const toast = document.querySelector('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(timer);
  timer = setTimeout(() => toast.classList.remove('visible'), duration);
}
