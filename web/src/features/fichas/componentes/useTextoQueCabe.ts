import { useCallback } from 'react'

const MINIMO_PX = 9

/**
 * Texto de botão que não cabe vai diminuindo a fonte (até 9 px), sem cortar. Devolve um ref
 * para o botão; ele se ajusta de novo quando muda de tamanho ou de texto.
 */
export function useTextoQueCabe<T extends HTMLElement>() {
  return useCallback((el: T | null) => {
    if (!el) return
    const ajustar = () => {
      el.style.fontSize = ''
      let tamanho = parseFloat(getComputedStyle(el).fontSize)
      while (el.scrollWidth > el.clientWidth + 0.5 && tamanho > MINIMO_PX) {
        tamanho = Math.max(MINIMO_PX, tamanho - 0.5)
        el.style.fontSize = `${tamanho}px`
      }
    }
    ajustar()
    const ro = new ResizeObserver(ajustar)
    ro.observe(el)
    const mo = new MutationObserver(ajustar)
    mo.observe(el, { childList: true, characterData: true, subtree: true })
    return () => {
      ro.disconnect()
      mo.disconnect()
    }
  }, [])
}
