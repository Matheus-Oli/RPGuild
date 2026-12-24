import { useEffect, useRef, useState, type RefObject, type SyntheticEvent } from 'react'

const MINIMO = 1
const MAXIMO = 8
const PASSO = 1.5
/** Quanto o mouse precisa andar para virar arrasto (e não clique). */
const LIMIAR_DO_ARRASTO = 4

interface Tamanho {
  width: number
  height: number
}

/** O zoom e o ponto da imagem (de 0 a 1) que fica no meio da moldura: assim ele não muda se a moldura mudar de tamanho. */
interface Foco {
  escala: number
  cx: number
  cy: number
}

const INTEIRO: Foco = { escala: 1, cx: 0.5, cy: 0.5 }

const entre = (min: number, v: number, max: number) => Math.min(max, Math.max(min, v))

/** O meio num eixo: a imagem maior que a moldura não deixa vazio nas bordas; a menor fica centralizada. */
const meioPreso = (c: number, imagem: number, moldura: number) => {
  const meia = moldura / 2 / imagem
  return meia >= 0.5 ? 0.5 : entre(meia, c, 1 - meia)
}

/**
 * O mapa solto no PC (Modo sessão): a imagem cabe inteira na moldura, a roda do mouse amplia no
 * ponto do cursor e arrastar move. Devolve o mesmo que o `useZoomDoMapa`, mais o tamanho da imagem
 * e se o último clique foi, na verdade, o fim de um arrasto.
 */
export function useMapaLivre(moldura: RefObject<HTMLElement | null>, ligado: boolean) {
  const [area, setArea] = useState<Tamanho>({ width: 0, height: 0 })
  const [natural, setNatural] = useState<Tamanho | null>(null)
  const [foco, setFoco] = useState<Foco>(INTEIRO)
  const arrasto = useRef(false)

  useEffect(() => {
    const el = moldura.current
    if (!ligado || !el) return
    const observador = new ResizeObserver(() =>
      setArea({ width: el.clientWidth, height: el.clientHeight }),
    )
    observador.observe(el)
    return () => observador.disconnect()
  }, [moldura, ligado])

  const encaixe = natural ? Math.min(area.width / natural.width, area.height / natural.height) : 0
  const tamanho = {
    width: (natural?.width ?? 0) * encaixe,
    height: (natural?.height ?? 0) * encaixe,
  }

  const prender = (f: Foco): Foco => {
    const escala = entre(MINIMO, f.escala, MAXIMO)
    if (!tamanho.width || !tamanho.height) return { ...f, escala }
    return {
      escala,
      cx: meioPreso(f.cx, tamanho.width * escala, area.width),
      cy: meioPreso(f.cy, tamanho.height * escala, area.height),
    }
  }
  const atual = prender(foco)
  const largura = tamanho.width * atual.escala
  const altura = tamanho.height * atual.escala

  /** Amplia mantendo no lugar o ponto que está a (dx, dy) do meio da moldura. */
  const ampliarNoPonto = (fator: number, dx = 0, dy = 0) => {
    if (!largura || !altura) return
    const escala = entre(MINIMO, atual.escala * fator, MAXIMO)
    const k = atual.escala / escala
    setFoco(
      prender({
        escala,
        cx: atual.cx + (dx / largura) * (1 - k),
        cy: atual.cy + (dy / altura) * (1 - k),
      }),
    )
  }

  // Os ouvintes ficam os mesmos; o que eles usam é sempre o da última tela desenhada.
  const agora = useRef({ atual, largura, altura, prender, ampliarNoPonto })
  useEffect(() => {
    agora.current = { atual, largura, altura, prender, ampliarNoPonto }
  })

  useEffect(() => {
    const el = moldura.current
    if (!ligado || !el) return

    const roda = (e: WheelEvent) => {
      e.preventDefault()
      const caixa = el.getBoundingClientRect()
      agora.current.ampliarNoPonto(
        Math.exp(-entre(-100, e.deltaY, 100) * 0.002),
        e.clientX - caixa.left - caixa.width / 2,
        e.clientY - caixa.top - caixa.height / 2,
      )
    }

    let soltar = () => {}
    const apertar = (e: PointerEvent) => {
      arrasto.current = false
      if (e.button !== 0 || (e.target as Element).closest('.mp-pino, button')) return
      const { atual: inicio, largura: l, altura: a } = agora.current
      if (!l || !a) return
      const mover = (m: PointerEvent) => {
        const dx = m.clientX - e.clientX
        const dy = m.clientY - e.clientY
        if (!arrasto.current && Math.hypot(dx, dy) < LIMIAR_DO_ARRASTO) return
        arrasto.current = true
        el.classList.add('arrastando')
        setFoco(
          agora.current.prender({ ...inicio, cx: inicio.cx - dx / l, cy: inicio.cy - dy / a }),
        )
      }
      soltar = () => {
        el.classList.remove('arrastando')
        window.removeEventListener('pointermove', mover)
        window.removeEventListener('pointerup', soltar)
        window.removeEventListener('pointercancel', soltar)
      }
      window.addEventListener('pointermove', mover)
      window.addEventListener('pointerup', soltar)
      window.addEventListener('pointercancel', soltar)
    }

    el.addEventListener('wheel', roda, { passive: false })
    el.addEventListener('pointerdown', apertar)
    return () => {
      soltar()
      el.removeEventListener('wheel', roda)
      el.removeEventListener('pointerdown', apertar)
    }
  }, [moldura, ligado])

  return {
    vista: {
      escala: atual.escala,
      x: area.width / 2 - atual.cx * largura,
      y: area.height / 2 - atual.cy * altura,
    },
    ampliar: () => ampliarNoPonto(PASSO),
    reduzir: () => ampliarNoPonto(1 / PASSO),
    inteiro: () => setFoco(INTEIRO),
    noMinimo: atual.escala <= MINIMO,
    noMaximo: atual.escala >= MAXIMO,
    tamanho,
    aoCarregar: (e: SyntheticEvent<HTMLImageElement>) =>
      setNatural({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight }),
    arrastou: () => arrasto.current,
  }
}
