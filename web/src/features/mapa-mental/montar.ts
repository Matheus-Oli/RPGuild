import type { Edge, Node } from '@xyflow/react'
import { RAIZ, type LigacaoDoMapaMental, type NoDoMapaMental } from '@/lib/api/mapasMentais'
import { tomDaCor } from './cores'
import type { EstadoDoEditor } from './EditorDoQuadro'

export type ItemNaTela = Node<{ no: NoDoMapaMental; escrevendo: boolean; comentarios: number }>
export type LigacaoNaTela = Edge<{
  ligacao: LigacaoDoMapaMental
  escrevendo: boolean
  /** O item clicado, quando a linha sai dele ou chega nele: ela fica destacada, na cor dele. */
  aceso: { id: string; cor: string } | null
}>

/** As molduras ficam atrás das linhas (que estão no 0); o resto, na frente. */
const ATRAS = -100_000
/** Os balões de comentário ficam por cima de tudo. */
const NA_FRENTE = 100_000

const NOME_DO_TIPO = {
  card: 'Card',
  text: 'Texto',
  shape: 'Forma',
  drawing: 'Desenho',
  frame: 'Moldura',
  comment: 'Comentário',
}

const mesmos = (a: unknown[], b: unknown[]) => a.every((v, i) => v === b[i])

/** Refaz só os objetos do que mudou: o React Flow não toca nos itens que continuam iguais. */
function lembrar<T>() {
  let antes = new Map<string, { de: unknown[]; feito: T }>()
  let agora = new Map<string, { de: unknown[]; feito: T }>()
  return {
    um(id: string, de: unknown[], fazer: () => T) {
      const guardado = antes.get(id)
      const novo = guardado && mesmos(guardado.de, de) ? guardado : { de, feito: fazer() }
      agora.set(id, novo)
      return novo.feito
    },
    virar() {
      antes = agora
      agora = new Map()
    },
  }
}

/** Do estado do editor para os itens e as linhas do React Flow. */
export function criarMontador() {
  const itens = lembrar<ItemNaTela>()
  const linhas = lembrar<LigacaoNaTela>()

  const nos = (e: EstadoDoEditor, comentarios: ReadonlyMap<string, number>): ItemNaTela[] => {
    const naOrdem = [...e.conteudo.nos.values()].sort(
      (a, b) => a.order - b.order || (a.id < b.id ? -1 : 1),
    )
    const prontos = naOrdem.map((guardado, i) => {
      const { id } = guardado
      const transito = e.emTransito.get(id)
      const escrevendo = e.escrevendo === id
      const selected = e.selecionados.has(id)
      const medida = e.medidas.get(id)
      const quantos = comentarios.get(id) ?? 0
      return itens.um(id, [guardado, transito, i, escrevendo, selected, medida, quantos], () => {
        const no = transito ? { ...guardado, ...transito } : guardado
        const semFundo = no.type === 'frame' || no.type === 'drawing'
        return {
          id,
          type: no.type,
          position: { x: no.x, y: no.y },
          data: { no, escrevendo, comentarios: quantos },
          selected,
          measured: medida,
          width: no.width ?? undefined,
          // Só a moldura e o desenho têm altura fixa: nos outros, é a menor, e o texto faz crescer.
          height: semFundo ? (no.height ?? undefined) : undefined,
          initialWidth: no.width ?? 160,
          initialHeight: no.height ?? 44,
          zIndex: no.type === 'frame' ? ATRAS + i : no.type === 'comment' ? NA_FRENTE + i : i + 1,
          draggable: escrevendo ? false : undefined,
          // Dentro da moldura e em volta do traço, o toque é do que está atrás.
          style: semFundo ? { pointerEvents: 'none' as const } : undefined,
          ariaLabel: `${NOME_DO_TIPO[no.type]}${no.text ? `: ${no.text}` : ''}`,
        }
      })
    })
    itens.virar()
    return prontos
  }

  const ligacoes = (e: EstadoDoEditor): LigacaoNaTela[] => {
    // Só com um item escolhido: com vários (a seleção em caixa), o quadro inteiro piscaria.
    const [clicado] = e.selecionados.size === 1 ? e.selecionados : []
    const corDoClicado =
      tomDaCor(e.conteudo.nos.get(clicado ?? '')?.color ?? null) ??
      // Sem cor escolhida, o card com o nome do mapa é azul; os outros ficam com a cor das linhas.
      (clicado === RAIZ ? 'var(--mm-raiz)' : 'var(--mm-ligacao)')
    const prontas = [...e.conteudo.ligacoes.values()].map((ligacao) => {
      const { id } = ligacao
      const acesa = clicado !== undefined && (ligacao.from === clicado || ligacao.to === clicado)
      const corAcesa = acesa ? corDoClicado : null
      const selected = e.ligacoesSelecionadas.has(id)
      const escrevendo = e.escrevendo === id
      return linhas.um(id, [ligacao, selected, escrevendo, acesa && clicado, corAcesa], () => {
        const cor = selected
          ? 'var(--azul-escuro)'
          : (corAcesa ??
            tomDaCor(ligacao.color) ??
            (ligacao.plain ? 'var(--mm-linha)' : 'var(--mm-ligacao)'))
        const seta = { type: 'arrowclosed' as const, color: cor, width: 16, height: 16 }
        return {
          id,
          type: 'ligacao',
          source: ligacao.from,
          target: ligacao.to,
          data: {
            ligacao,
            escrevendo,
            aceso: acesa && corAcesa ? { id: clicado, cor: corAcesa } : null,
          },
          selected,
          style: { stroke: cor, strokeWidth: selected || acesa ? 3 : 2 },
          interactionWidth: 24,
          ...(!ligacao.plain && { markerEnd: seta }),
          ...(ligacao.bidirectional && { markerStart: { ...seta, orient: 'auto-start-reverse' } }),
          ariaLabel: ligacao.label ? `Ligação: ${ligacao.label}` : 'Ligação',
        }
      })
    })
    linhas.virar()
    return prontas
  }

  return { nos, ligacoes }
}
