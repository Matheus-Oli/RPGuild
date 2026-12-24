import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { gravarJson, lerJson } from '@/lib/armazenamento'

/** No cabeçalho, o que não arrasta a janela: controles e o que se abre por cima dela. */
const SEM_ARRASTE = 'button, a, input, select, [role="radio"], [data-sem-arraste]'

/** Posição (canto superior esquerdo) e tamanho da janela, em px da tela. */
interface Caixa {
  x: number
  y: number
  w: number
  h: number
}

/** De onde se puxa: as bordas e os cantos. */
export type Borda = 'n' | 's' | 'l' | 'o' | 'nl' | 'no' | 'sl' | 'so'

export const BORDAS: Borda[] = ['n', 's', 'l', 'o', 'nl', 'no', 'sl', 'so']

/** Espaço mínimo entre a janela e a borda da tela. */
const MARGEM = 8

export interface OpcoesDaJanela {
  /** Onde a posição e o tamanho ficam no navegador. */
  chave: string
  larguraMinima: number
  alturaMinima: number
  /** Chamado (no máximo uma vez por quadro) enquanto o tamanho muda, e ao soltar. */
  aoRedimensionar?: () => void
}

/** A bandeja: menor que isso, o pote e a coluna da direita não cabem. */
const DA_BANDEJA: OpcoesDaJanela = {
  chave: 'rpguild.bandeja.janela',
  larguraMinima: 600,
  alturaMinima: 400,
  aoRedimensionar: avisarODado,
}

function limitar(c: Caixa, larguraMinima: number, alturaMinima: number): Caixa {
  const larguraMax = window.innerWidth - MARGEM * 2
  const alturaMax = window.innerHeight - MARGEM * 2
  const w = Math.max(Math.min(c.w, larguraMax), Math.min(larguraMinima, larguraMax))
  const h = Math.max(Math.min(c.h, alturaMax), Math.min(alturaMinima, alturaMax))
  const x = Math.min(Math.max(c.x, MARGEM), window.innerWidth - MARGEM - w)
  const y = Math.min(Math.max(c.y, MARGEM), window.innerHeight - MARGEM - h)
  return { x, y, w, h }
}

/** A tela toda, menos a margem. */
const tudo = (): Caixa => ({
  x: MARGEM,
  y: MARGEM,
  w: window.innerWidth - MARGEM * 2,
  h: window.innerHeight - MARGEM * 2,
})

/**
 * O dado 3D (a biblioteca do pote) só se ajusta no `resize` da janela do navegador: ao mudar o
 * tamanho da bandeja, avisamos uma vez por quadro.
 */
function avisarODado() {
  window.dispatchEvent(new Event('resize'))
}

/**
 * Janela flutuante que se move pelo cabeçalho e muda de tamanho pelas bordas e cantos, sempre
 * dentro da tela. Enquanto ninguém mexe, fica onde o CSS a põe (canto inferior direito). A última
 * posição e o tamanho ficam no navegador. Maximizar (o botão ou o duplo clique no cabeçalho) ocupa
 * a tela toda; de novo, volta para onde estava. Mover ou redimensionar a maximizada sai dela.
 */
export function useJanelaMovel(ativa: boolean, opcoes: OpcoesDaJanela = DA_BANDEJA) {
  const { chave, larguraMinima, alturaMinima, aoRedimensionar } = opcoes
  const ref = useRef<HTMLElement>(null)
  const [caixa, setCaixa] = useState<Caixa | null>(() => {
    const guardada = lerJson<Caixa | null>(chave, null)
    return guardada ? limitar(guardada, larguraMinima, alturaMinima) : null
  })
  const gesto = useRef<{ borda: Borda | 'mover'; x0: number; y0: number; inicio: Caixa } | null>(
    null,
  )
  const quadro = useRef(0)
  /** A caixa do último movimento, para guardar ao soltar. */
  const ultima = useRef<Caixa | null>(null)
  /** Maximizada: a caixa de antes (null se ainda estava onde o CSS põe). */
  const [antes, setAntes] = useState<{ caixa: Caixa | null } | null>(null)
  const maximizada = antes !== null

  const atual = useCallback((): Caixa | null => {
    const el = ref.current
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: r.left, y: r.top, w: r.width, h: r.height }
  }, [])

  // Tela menor (ou maior): a janela continua inteira à vista.
  useEffect(() => {
    if (!ativa) return
    const ajustar = () =>
      setCaixa((c) => (c && maximizada ? tudo() : c ? limitar(c, larguraMinima, alturaMinima) : c))
    window.addEventListener('resize', ajustar)
    return () => window.removeEventListener('resize', ajustar)
  }, [ativa, larguraMinima, alturaMinima, maximizada])

  /** Depois de trocar o tamanho de uma vez (maximizar e voltar), o dado 3D se ajusta. */
  const avisarDepois = () => {
    if (!aoRedimensionar) return
    cancelAnimationFrame(quadro.current)
    quadro.current = requestAnimationFrame(aoRedimensionar)
  }

  const alternarMaximizada = () => {
    if (!ativa) return
    if (antes) {
      setCaixa(antes.caixa ? limitar(antes.caixa, larguraMinima, alturaMinima) : null)
      setAntes(null)
    } else {
      setAntes({ caixa })
      setCaixa(tudo())
    }
    avisarDepois()
  }

  /** Duplo clique no cabeçalho (fora dos botões) maximiza ou volta. */
  const duploClique = (e: MouseEvent<HTMLElement>) => {
    if ((e.target as Element).closest(SEM_ARRASTE)) return
    alternarMaximizada()
  }

  // A alça diz o que faz no `data-borda` (o cabeçalho é "mover").
  const apertar = (e: PointerEvent<HTMLElement>) => {
    const borda = e.currentTarget.dataset.borda as Borda | 'mover' | undefined
    if (!ativa || !borda || e.button !== 0) return
    if (borda === 'mover' && (e.target as Element).closest(SEM_ARRASTE)) return
    const inicio = atual()
    if (!inicio) return
    e.preventDefault()
    // Mexer na maximizada sai dela: o que vale agora é o novo lugar.
    if (maximizada) setAntes(null)
    gesto.current = { borda, x0: e.clientX, y0: e.clientY, inicio }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // sem captura, o gesto para quando o ponteiro sai do elemento
    }
    document.body.classList.add('bj-arrastando')
  }

  const mover = (e: PointerEvent<HTMLElement>) => {
    const g = gesto.current
    if (!g) return
    const dx = e.clientX - g.x0
    const dy = e.clientY - g.y0
    const { x, y, w, h } = g.inicio
    if (g.borda === 'mover') {
      ultima.current = limitar({ x: x + dx, y: y + dy, w, h }, larguraMinima, alturaMinima)
      setCaixa(ultima.current)
      return
    }
    let nova = { x, y, w, h }
    if (g.borda.includes('l')) nova = { ...nova, w: w + dx }
    if (g.borda.includes('o')) nova = { ...nova, x: x + dx, w: w - dx }
    if (g.borda.includes('s')) nova = { ...nova, h: h + dy }
    if (g.borda.includes('n')) nova = { ...nova, y: y + dy, h: h - dy }
    // Puxando pela esquerda ou por cima, o outro lado fica parado mesmo no tamanho mínimo.
    const limitada = limitar(nova, larguraMinima, alturaMinima)
    if (g.borda.includes('o')) limitada.x = Math.min(limitada.x, x + w - limitada.w)
    if (g.borda.includes('n')) limitada.y = Math.min(limitada.y, y + h - limitada.h)
    ultima.current = limitada
    setCaixa(limitada)
    if (!aoRedimensionar) return
    cancelAnimationFrame(quadro.current)
    quadro.current = requestAnimationFrame(aoRedimensionar)
  }

  const soltar = () => {
    if (!gesto.current) return
    gesto.current = null
    document.body.classList.remove('bj-arrastando')
    if (ultima.current) gravarJson(chave, ultima.current)
    aoRedimensionar?.()
  }

  useEffect(
    () => () => {
      cancelAnimationFrame(quadro.current)
      document.body.classList.remove('bj-arrastando')
    },
    [],
  )

  const estilo: CSSProperties | undefined =
    ativa && caixa
      ? {
          left: caixa.x,
          top: caixa.y,
          width: caixa.w,
          height: caixa.h,
          right: 'auto',
          bottom: 'auto',
        }
      : undefined

  return {
    ref,
    estilo,
    maximizada: ativa && maximizada,
    alternarMaximizada,
    /** No cabeçalho, junto com os `eventos`. */
    aoDuploClique: duploClique,
    /** No cabeçalho (`data-borda="mover"`) e em cada alça de borda (`data-borda` com a `Borda`). */
    eventos: {
      onPointerDown: apertar,
      onPointerMove: mover,
      onPointerUp: soltar,
      onPointerCancel: soltar,
    },
  }
}
