/** A pessoa pediu menos movimento no sistema. */
export function reduzMovimento(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}
