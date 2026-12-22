import { useReactFlow } from '@xyflow/react'
import { useEffect, useRef, useState, type PointerEvent as PonteiroDoReact } from 'react'
import type { EditorDoQuadro } from './EditorDoQuadro'
import { caixaEntre, guardarTraco, type Caixa, type Ponto } from './geometria'
import type { ChaveDaForma } from './formas'

export type Ferramenta =
  | 'mover'
  | 'selecionar'
  | 'card'
  | 'texto'
  | 'forma'
  | 'ligar'
  | 'desenho'
  | 'moldura'
  | 'comentario'

/** Com o que as ferramentas criam: a pessoa escolhe na barra. */
export interface Pincel {
  forma: ChaveDaForma
  cor: string | null
  grossura: number
}

/** O que está sendo feito com o dedo ou o mouse agora, no espaço do quadro. */
export type EmCurso = { tipo: 'traco'; pontos: Ponto[] } | { tipo: 'caixa'; caixa: Caixa }

const CRIAM = new Set<Ferramenta>(['card', 'texto', 'forma', 'desenho', 'moldura', 'comentario'])
export const cria = (f: Ferramenta) => CRIAM.has(f)

/** Menos que isto é um clique, e não um arrasto (px na tela). */
const ARRASTO_MINIMO = 8
const TAMANHO = {
  card: { width: 200, height: 44 },
  texto: { width: 0, height: 34 },
  forma: { width: 160, height: 120 },
  moldura: { width: 480, height: 320 },
}

/**
 * As ferramentas que criam: clicar põe o item ali, e arrastar já escolhe o tamanho (ou faz o traço).
 * Um segundo dedo cancela, e a pinça continua dando zoom.
 */
export function useCriarNoQuadro({
  editor,
  ferramenta,
  pincel,
  aoCriar,
  aoComentar,
}: {
  editor: EditorDoQuadro
  ferramenta: Ferramenta
  pincel: Pincel
  aoCriar: () => void
  /** Tocou no quadro com a ferramenta de comentar. */
  aoComentar: (onde: Ponto) => void
}) {
  const { screenToFlowPosition, getZoom } = useReactFlow()
  const [emCurso, setEmCurso] = useState<EmCurso | null>(null)
  const parar = useRef<(() => void) | null>(null)
  useEffect(() => () => parar.current?.(), [])

  const comecar = (e: PonteiroDoReact<HTMLElement>) => {
    if (!cria(ferramenta)) return
    if (parar.current) return parar.current()
    if (e.button !== 0 || !e.isPrimary) return
    if ((e.target as Element).closest('textarea, input')) return
    // Fecha o texto aberto em outro item: o quadro não recebe o clique que faria isso.
    ;(document.activeElement as HTMLElement | null)?.blur()
    e.preventDefault()

    const onde = (ev: PointerEvent) => screenToFlowPosition({ x: ev.clientX, y: ev.clientY })
    const naTela = { x: e.clientX, y: e.clientY }
    const inicio = onde(e.nativeEvent)
    const dedo = e.pointerId
    const quadro = e.currentTarget
    let pontos = [inicio]
    let arrastou = false

    const mover = (ev: PointerEvent) => {
      if (ev.pointerId !== dedo) return
      arrastou ||= Math.hypot(ev.clientX - naTela.x, ev.clientY - naTela.y) > ARRASTO_MINIMO
      if (ferramenta === 'desenho') {
        // O navegador junta os movimentos entre dois quadros: todos contam para a curva sair lisa.
        const juntos = ev.getCoalescedEvents?.() ?? []
        pontos = [...pontos, ...(juntos.length ? juntos : [ev]).map(onde)]
        setEmCurso({ tipo: 'traco', pontos })
      } else if (arrastou && ferramenta !== 'texto' && ferramenta !== 'comentario')
        setEmCurso({ tipo: 'caixa', caixa: caixaEntre(inicio, onde(ev)) })
    }
    const soltar = (ev: PointerEvent) => {
      if (ev.pointerId !== dedo) return
      parar.current?.()
      // O clique que vem logo depois tiraria a seleção do item novo.
      const engolir = (c: MouseEvent) => c.stopPropagation()
      quadro.addEventListener('click', engolir, { capture: true, once: true })
      window.setTimeout(() => quadro.removeEventListener('click', engolir, { capture: true }), 60)

      if (ferramenta === 'comentario') {
        aoComentar(onde(ev))
        return aoCriar()
      }
      if (ferramenta === 'desenho') {
        editor.criar({
          type: 'drawing',
          ...guardarTraco(pontos, 0.8 / getZoom()),
          color: pincel.cor,
          size: pincel.grossura,
        })
        return
      }
      const padrao = TAMANHO[ferramenta as keyof typeof TAMANHO]
      const caixa =
        arrastou && ferramenta !== 'texto'
          ? caixaEntre(inicio, onde(ev))
          : { x: inicio.x - padrao.width / 2, y: inicio.y - padrao.height / 2, ...padrao }
      const width = Math.round(Math.max(48, caixa.width))
      const height = Math.round(Math.max(32, caixa.height))
      const { x, y } = caixa
      const comum = { x, y, width, height }
      if (ferramenta === 'card')
        editor.criar(
          { type: 'card', ...comum, height: arrastou ? height : null },
          { escrever: true },
        )
      else if (ferramenta === 'texto')
        editor.criar({ type: 'text', x, y, size: 1 }, { escrever: true })
      else if (ferramenta === 'forma')
        editor.criar({ type: 'shape', ...comum, shape: pincel.forma }, { escrever: true })
      else editor.criar({ type: 'frame', ...comum }, { escrever: true })
      aoCriar()
    }
    const cancelar = (ev: PointerEvent) => {
      if (ev.pointerId === dedo) parar.current?.()
    }

    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', cancelar)
    parar.current = () => {
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', cancelar)
      parar.current = null
      setEmCurso(null)
    }
  }

  return { emCurso, comecar }
}
