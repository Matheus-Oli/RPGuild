import { useEffect, useRef, useState, type RefObject } from 'react'

const MINIMO = 1
const MAXIMO = 4
const PASSO = 1.5

/** Abaixo daqui é celular: só lá há zoom. */
const CELULAR = '(max-width: 1023.98px)'

interface Vista {
  escala: number
  x: number
  y: number
}

const INTEIRO: Vista = { escala: 1, x: 0, y: 0 }

/** O deslocamento não deixa a imagem sair da moldura. */
function presa(vista: Vista, largura: number, altura: number): Vista {
  const escala = Math.min(MAXIMO, Math.max(MINIMO, vista.escala))
  return {
    escala,
    x: Math.min(0, Math.max(largura * (1 - escala), vista.x)),
    y: Math.min(0, Math.max(altura * (1 - escala), vista.y)),
  }
}

/** Amplia ou reduz mantendo o ponto (px, py) da moldura no mesmo lugar. */
function zoomNoPonto(vista: Vista, fator: number, px: number, py: number): Vista {
  const escala = Math.min(MAXIMO, Math.max(MINIMO, vista.escala * fator))
  const k = escala / vista.escala
  return { escala, x: px - (px - vista.x) * k, y: py - (py - vista.y) * k }
}

/**
 * Zoom do mapa no celular: pinça com dois dedos, arrastar com um dedo quando ampliado e os botões
 * +/- e tamanho inteiro. Com o mapa inteiro, um dedo rola a página. Toques que começam num alfinete
 * ficam com ele (arrastar o alfinete). No PC não há zoom.
 */
export function useZoomDoMapa(moldura: RefObject<HTMLElement | null>) {
  const [vista, setVista] = useState<Vista>(INTEIRO)
  // Os gestos leem a vista mais recente sem recriar os ouvintes.
  const recente = useRef(vista)
  useEffect(() => {
    recente.current = vista
  }, [vista])

  const noCentro = (fator: number) => {
    const el = moldura.current
    if (!el) return
    const { clientWidth: largura, clientHeight: altura } = el
    setVista((v) => presa(zoomNoPonto(v, fator, largura / 2, altura / 2), largura, altura))
  }

  useEffect(() => {
    const el = moldura.current
    if (!el) return
    let pinca: { distancia: number; vista: Vista; meio: { x: number; y: number } } | null = null
    let arrasto: { x: number; y: number; vista: Vista } | null = null
    const mostrar = (v: Vista) => {
      recente.current = v
      setVista(v)
    }

    const local = (t: Touch) => {
      const caixa = el.getBoundingClientRect()
      return { x: t.clientX - caixa.left, y: t.clientY - caixa.top }
    }
    const distancia = (a: Touch, b: Touch) =>
      Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)

    const inicio = (e: TouchEvent) => {
      if (!window.matchMedia(CELULAR).matches) return
      if (e.touches.length === 2) {
        e.preventDefault()
        const [a, b] = [local(e.touches[0]), local(e.touches[1])]
        pinca = {
          distancia: distancia(e.touches[0], e.touches[1]),
          vista: recente.current,
          meio: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        }
        arrasto = null
      } else if (
        e.touches.length === 1 &&
        recente.current.escala > 1 &&
        !(e.target as Element).closest('.mp-pino')
      ) {
        const p = local(e.touches[0])
        arrasto = { x: p.x, y: p.y, vista: recente.current }
      }
    }

    const movimento = (e: TouchEvent) => {
      if (pinca && e.touches.length === 2) {
        e.preventDefault()
        const fator = distancia(e.touches[0], e.touches[1]) / pinca.distancia
        const { vista: v0, meio } = pinca
        mostrar(presa(zoomNoPonto(v0, fator, meio.x, meio.y), el.clientWidth, el.clientHeight))
      } else if (arrasto && e.touches.length === 1) {
        e.preventDefault()
        const p = local(e.touches[0])
        const { vista: v0 } = arrasto
        mostrar(
          presa(
            { ...v0, x: v0.x + p.x - arrasto.x, y: v0.y + p.y - arrasto.y },
            el.clientWidth,
            el.clientHeight,
          ),
        )
      }
    }

    const fim = (e: TouchEvent) => {
      if (e.touches.length < 2) pinca = null
      if (e.touches.length === 0) arrasto = null
    }

    el.addEventListener('touchstart', inicio, { passive: false })
    el.addEventListener('touchmove', movimento, { passive: false })
    el.addEventListener('touchend', fim)
    el.addEventListener('touchcancel', fim)
    return () => {
      el.removeEventListener('touchstart', inicio)
      el.removeEventListener('touchmove', movimento)
      el.removeEventListener('touchend', fim)
      el.removeEventListener('touchcancel', fim)
    }
  }, [moldura])

  // Virou PC (ou voltou a ser celular): volta ao inteiro.
  useEffect(() => {
    const consulta = window.matchMedia(CELULAR)
    const voltar = () => setVista(INTEIRO)
    consulta.addEventListener('change', voltar)
    return () => consulta.removeEventListener('change', voltar)
  }, [])

  return {
    vista,
    ampliar: () => noCentro(PASSO),
    reduzir: () => noCentro(1 / PASSO),
    inteiro: () => setVista(INTEIRO),
    noMinimo: vista.escala <= MINIMO,
    noMaximo: vista.escala >= MAXIMO,
  }
}
