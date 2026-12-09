import { useEffect } from 'react'

/** Quantos pixels o mouse anda antes de virar arrasto (abaixo disso, ainda é um clique). */
const LIMIAR = 6

/**
 * Faixa com rolagem horizontal que dá para arrastar com o mouse (segurar e puxar), além do
 * Shift + roda e do toque. Depois de um arrasto, o clique que viria a seguir é engolido, para
 * não abrir o card em que o mouse soltou. No toque e na caneta, fica a rolagem nativa.
 * Recebe o elemento (de um `ref` de callback), porque a faixa pode aparecer depois da montagem.
 */
export function useArrastarParaRolar(el: HTMLElement | null) {
  useEffect(() => {
    if (!el) return
    let inicioX = 0
    let rolagemInicial = 0
    let ponteiro: number | null = null
    let arrastando = false

    const descer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      if (el.scrollWidth <= el.clientWidth) return
      ponteiro = e.pointerId
      inicioX = e.clientX
      rolagemInicial = el.scrollLeft
      arrastando = false
    }

    const mover = (e: PointerEvent) => {
      if (ponteiro !== e.pointerId) return
      const dx = e.clientX - inicioX
      if (!arrastando) {
        if (Math.abs(dx) < LIMIAR) return
        arrastando = true
        el.setPointerCapture(e.pointerId)
        el.classList.add('arrastando')
      }
      e.preventDefault()
      el.scrollLeft = rolagemInicial - dx
    }

    const soltar = (e: PointerEvent) => {
      if (ponteiro !== e.pointerId) return
      ponteiro = null
      if (!arrastando) return
      el.classList.remove('arrastando')
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
      // O clique sai logo depois do pointerup: engole só esse.
      const engolir = (c: MouseEvent) => {
        c.preventDefault()
        c.stopPropagation()
      }
      el.addEventListener('click', engolir, { capture: true, once: true })
      setTimeout(() => el.removeEventListener('click', engolir, { capture: true }), 0)
      arrastando = false
    }

    // Sem isso, arrastar por cima de uma imagem ou link puxa o "fantasma" nativo do navegador.
    const semArrastoNativo = (e: DragEvent) => e.preventDefault()

    el.addEventListener('pointerdown', descer)
    el.addEventListener('pointermove', mover)
    el.addEventListener('pointerup', soltar)
    el.addEventListener('pointercancel', soltar)
    el.addEventListener('dragstart', semArrastoNativo)
    return () => {
      el.removeEventListener('pointerdown', descer)
      el.removeEventListener('pointermove', mover)
      el.removeEventListener('pointerup', soltar)
      el.removeEventListener('pointercancel', soltar)
      el.removeEventListener('dragstart', semArrastoNativo)
    }
  }, [el])
}
