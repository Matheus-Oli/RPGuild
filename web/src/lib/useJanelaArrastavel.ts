import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'

/** O canto superior esquerdo da janela, em px da tela. */
export interface Posicao {
  x: number
  y: number
}

/** Espaço mínimo entre a janela e a borda da tela. */
const MARGEM = 8
/** Quanto o ponteiro anda, em px, até virar arrasto. */
const LIMIAR = 4

interface Medidas {
  largura: number
  altura: number
  tela: { largura: number; altura: number }
}

const limitar = ({ x, y }: Posicao, m: Medidas): Posicao => ({
  x: Math.max(MARGEM, Math.min(x, m.tela.largura - MARGEM - m.largura)),
  y: Math.max(MARGEM, Math.min(y, m.tela.altura - MARGEM - m.altura)),
})

const medir = (janela: HTMLElement): Medidas => ({
  largura: janela.offsetWidth,
  altura: janela.offsetHeight,
  tela: { largura: document.documentElement.clientWidth, altura: window.innerHeight },
})

/**
 * Arrasta uma janelinha solta na página (a do YouTube, a da chamada de voz), sempre inteira na tela, também quando a
 * tela ou ela mudam de tamanho. Sem `posicao`, vale o canto do CSS. Os `eventos` vão na parte que arrasta; um
 * link dentro dela abre com um clique e arrasta como o resto.
 */
export function useJanelaArrastavel({
  posicao,
  mover,
  guardar,
}: {
  posicao: Posicao | null
  /** Enquanto arrasta. */
  mover: (posicao: Posicao) => void
  /** Ao soltar. */
  guardar: () => void
}) {
  const ref = useRef<HTMLElement>(null)
  const [medidas, setMedidas] = useState<Medidas | null>(null)
  const gesto = useRef<{
    dx: number
    dy: number
    /** Onde o ponteiro desceu: até `LIMIAR`, ainda é um clique. */
    inicio: Posicao
    moveu: boolean
    link: HTMLAnchorElement | null
  } | null>(null)

  useEffect(() => {
    const janela = ref.current!
    const atualizar = () => setMedidas(medir(janela))
    const observador = new ResizeObserver(atualizar)
    observador.observe(janela)
    window.addEventListener('resize', atualizar)
    return () => {
      observador.disconnect()
      window.removeEventListener('resize', atualizar)
      document.body.classList.remove('arrastando-janela')
    }
  }, [])

  const soltar = () => {
    const g = gesto.current
    gesto.current = null
    document.body.classList.remove('arrastando-janela')
    if (g?.moveu) guardar()
    return g
  }

  const lugar = posicao && medidas ? limitar(posicao, medidas) : null

  return {
    ref,
    estilo: lugar ? { left: lugar.x, top: lugar.y, right: 'auto', bottom: 'auto' } : undefined,
    /** O meio da janela está na metade direita da tela; null enquanto ela está no canto do CSS. */
    naDireita: lugar && medidas ? lugar.x + medidas.largura / 2 > medidas.tela.largura / 2 : null,
    eventos: {
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        if (e.button !== 0 || (e.target as Element).closest('button')) return
        // Sem isto, o navegador começa a arrastar o link que estava debaixo da janela.
        e.preventDefault()
        const r = ref.current!.getBoundingClientRect()
        gesto.current = {
          dx: e.clientX - r.left,
          dy: e.clientY - r.top,
          inicio: { x: e.clientX, y: e.clientY },
          moveu: false,
          link: (e.target as Element).closest('a'),
        }
        e.currentTarget.setPointerCapture(e.pointerId)
        document.body.classList.add('arrastando-janela')
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const g = gesto.current
        if (!g) return
        // O botão foi solto fora do navegador, sem aviso.
        if (!e.buttons) return void soltar()
        if (!g.moveu && Math.hypot(e.clientX - g.inicio.x, e.clientY - g.inicio.y) < LIMIAR) return
        g.moveu = true
        mover(limitar({ x: e.clientX - g.dx, y: e.clientY - g.dy }, medir(ref.current!)))
      },
      onPointerUp: () => {
        const g = soltar()
        if (g && !g.moveu) g.link?.click()
      },
      onPointerCancel: () => void soltar(),
      // Com o ponteiro preso na janela, o clique do navegador num link dela varia: vale só o do `onPointerUp`.
      onClickCapture: (e: MouseEvent<HTMLElement>) => {
        if (!e.isTrusted || !e.detail || !(e.target as Element).closest('a')) return
        e.preventDefault()
        e.stopPropagation()
      },
    },
  }
}
