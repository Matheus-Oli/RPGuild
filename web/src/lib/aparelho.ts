/** iPhone, iPod e iPad (que se apresenta como Mac, mas tem toque). */
export const ehIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
