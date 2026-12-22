import { useCallback } from 'react'

const MINIMO_PX = 9

/**
 * Texto de botão ou número de campo que não cabe vai diminuindo a fonte (até 9 px, ou o `minimo`), sem cortar.
 * Devolve um ref para o elemento; ele se ajusta de novo quando muda de tamanho ou de texto.
 */
export function useTextoQueCabe<T extends HTMLElement>(minimo = MINIMO_PX) {
  return useCallback(
    (el: T | null) => {
      if (!el) return
      const ajustar = () => {
        el.style.fontSize = ''
        // Mede sem partir palavra: o título que quebraria um nome no meio diminui antes.
        el.style.overflowWrap = 'normal'
        let tamanho = parseFloat(getComputedStyle(el).fontSize)
        while (el.scrollWidth > el.clientWidth + 0.5 && tamanho > minimo) {
          tamanho = Math.max(minimo, tamanho - 0.5)
          el.style.fontSize = `${tamanho}px`
        }
        el.style.overflowWrap = ''
      }
      ajustar()
      const ro = new ResizeObserver(ajustar)
      ro.observe(el)
      const mo = new MutationObserver(ajustar)
      // `value`: nos campos o texto não é filho do elemento (o React espelha o valor no atributo).
      mo.observe(el, {
        childList: true,
        characterData: true,
        subtree: true,
        attributeFilter: ['value'],
      })
      return () => {
        ro.disconnect()
        mo.disconnect()
        document.fonts?.removeEventListener('loadingdone', ajustar)
      }
    },
    [minimo],
  )
}
