/** A pessoa pediu menos movimento no sistema. */
export function reduzMovimento(): boolean {
  if (typeof window === 'undefined') return false // prerender do build
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}
