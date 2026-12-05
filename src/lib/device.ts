/**
 * Touch / narrow screens (phones, tablets) and Save-Data users get the
 * lightweight experience: no scroll-bound effects, no extra background images.
 * Client-only — returns false during SSR.
 */
export function isLiteDevice(): boolean {
  if (typeof window === "undefined") return false;
  const conn = (navigator as { connection?: { saveData?: boolean } }).connection;
  return window.matchMedia("(max-width: 1023px), (pointer: coarse)").matches || conn?.saveData === true;
}
