import { useQueryClient } from '@tanstack/react-query'
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { flushSync } from 'react-dom'
import { chaveDaGrade, reordenarCampanhas, type CardDaCampanha } from '@/lib/api/campanhas'
import { avisar } from '@/lib/avisos'

const ERRO_DA_ORDEM = 'Não foi possível salvar a nova ordem. Tente de novo.'
/** Distância da borda da tela em que a rolagem automática começa (px). */
const BORDA = 80
/** Rolagem por quadro com o ponteiro colado na borda (px). */
const PASSO_MAXIMO = 18
const DESLIZE_MS = 220

export type ItemDaGrade =
  | { tipo: 'card'; card: CardDaCampanha; arrastando: boolean }
  | { tipo: 'esqueleto'; altura: number }

/** `vaga`: onde o esqueleto entra, como índice na ordem original (null = sem esqueleto). */
interface Arrasto {
  id: string
  altura: number
  vaga: number | null
}

/** Tira o `id` de onde está e põe na posição `destino`. */
function mover(ids: string[], id: string, destino: number): string[] {
  const resto = ids.filter((i) => i !== id)
  resto.splice(Math.max(0, Math.min(destino, resto.length)), 0, id)
  return resto
}

const mesmaOrdem = (a: string[], b: string[]) => a.every((id, i) => id === b[i])

const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const chave = (el: HTMLElement) => el.dataset.campanha ?? 'esqueleto'

const filhos = (grade: HTMLElement) => Array.from(grade.children as HTMLCollectionOf<HTMLElement>)

/** O ancestral mais próximo que rola na vertical (a Viewport da AreaDeRolagem, por exemplo); null = a janela. */
function areaQueRola(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (
      /auto|scroll|overlay/.test(getComputedStyle(p).overflowY) &&
      p.scrollHeight > p.clientHeight
    )
      return p
  }
  return null
}

/**
 * Onde o esqueleto entra com o ponteiro em (x, y), pelo retângulo de layout dos cards (sem o
 * deslize do FLIP). `null` = na origem (sem esqueleto); `undefined` = fora dos cards (mantém).
 */
function vagaSob(grade: HTMLElement, x: number, y: number, id: string): number | null | undefined {
  const caixa = grade.getBoundingClientRect()
  const umaColuna = getComputedStyle(grade).gridTemplateColumns.split(' ').length === 1
  const cards = Array.from(grade.querySelectorAll<HTMLElement>('[data-campanha]'))
  const ids = cards.map(chave)
  const origem = ids.indexOf(id)
  for (const [i, el] of cards.entries()) {
    const esquerda = caixa.left + el.offsetLeft
    const topo = caixa.top + el.offsetTop
    const { offsetWidth: largura, offsetHeight: altura } = el
    if (x < esquerda || x >= esquerda + largura || y < topo || y >= topo + altura) continue
    if (i === origem) return null
    const antes = umaColuna ? y < topo + altura / 2 : x < esquerda + largura / 2
    const vaga = antes ? i : i + 1
    return vaga === origem || vaga === origem + 1 ? null : vaga
  }
  return undefined
}

/**
 * Arrastar os cards da grade pela alça (mouse, toque ou setas do teclado). Durante o arrasto o
 * card fica apagado na origem e um esqueleto mostra onde ele vai entrar; os outros deslizam para
 * abrir espaço (FLIP). Ao soltar, a ordem nova entra na hora (otimista) e vai inteira para
 * `PUT /api/campaigns/order`; se der erro, a ordem volta e aparece o aviso.
 */
export function useOrdemDaGrade(cards: CardDaCampanha[] | undefined) {
  const queryClient = useQueryClient()
  const [arrasto, setArrasto] = useState<Arrasto | null>(null)
  const [ordem, setOrdem] = useState<string[] | null>(null)
  const refDaGrade = useRef<HTMLDivElement>(null)
  /** Onde cada item estava na tela antes da última mudança da lista mostrada. */
  const posicoes = useRef<Map<string, DOMRect> | null>(null)
  const encerrar = useRef<(() => void) | null>(null)

  const lista = useMemo(() => {
    if (!cards || !ordem) return cards
    const porId = new Map(cards.map((c) => [c.id, c]))
    return ordem.flatMap((id) => porId.get(id) ?? [])
  }, [cards, ordem])

  const itens = useMemo(() => {
    if (!lista) return lista
    const mostrados: ItemDaGrade[] = lista.map((card) => ({
      tipo: 'card',
      card,
      arrastando: card.id === arrasto?.id,
    }))
    if (arrasto && arrasto.vaga !== null)
      mostrados.splice(arrasto.vaga, 0, { tipo: 'esqueleto', altura: arrasto.altura })
    return mostrados
  }, [lista, arrasto])

  /** Chamar logo antes de mudar a lista mostrada: o próximo layout desliza a partir daqui. */
  const guardarPosicoes = () => {
    const grade = refDaGrade.current
    if (!grade || semMovimento()) return
    posicoes.current = new Map(filhos(grade).map((el) => [chave(el), el.getBoundingClientRect()]))
  }

  useLayoutEffect(() => {
    const antes = posicoes.current
    const grade = refDaGrade.current
    posicoes.current = null
    if (!antes || !grade) return
    for (const el of filhos(grade)) {
      const de = antes.get(chave(el))
      if (!de) continue
      for (const a of el.getAnimations()) if (a.id === 'deslize') a.cancel()
      const agora = el.getBoundingClientRect()
      const dx = de.left - agora.left
      const dy = de.top - agora.top
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue
      el.animate(
        { translate: [`${dx}px ${dy}px`, '0 0'] },
        { duration: DESLIZE_MS, easing: 'cubic-bezier(0.2, 0, 0, 1)', id: 'deslize' },
      )
    }
  }, [itens])

  useEffect(() => () => encerrar.current?.(), [])

  /** A ordem local some só depois que o cache já tem a nova (sem piscar a antiga). */
  const salvar = async (novaOrdem: string[]) => {
    const antes = queryClient.getQueryData<CardDaCampanha[]>(chaveDaGrade)
    const ids = antes?.map((c) => c.id) ?? []
    if (!antes || mesmaOrdem(novaOrdem, ids)) {
      setOrdem(null)
      return
    }
    await queryClient.cancelQueries({ queryKey: chaveDaGrade })
    const porId = new Map(antes.map((c) => [c.id, c]))
    queryClient.setQueryData(
      chaveDaGrade,
      novaOrdem.flatMap((id) => porId.get(id) ?? []),
    )
    setOrdem(null)
    try {
      await reordenarCampanhas(novaOrdem)
    } catch {
      guardarPosicoes()
      queryClient.setQueryData(chaveDaGrade, antes)
      avisar(ERRO_DA_ORDEM, 'erro')
      void queryClient.invalidateQueries({ queryKey: chaveDaGrade })
    }
  }

  const aplicar = (novaOrdem: string[]) => {
    guardarPosicoes()
    setArrasto(null)
    setOrdem(novaOrdem)
    void salvar(novaOrdem)
  }

  const comecar = (e: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    const grade = refDaGrade.current
    const card = e.currentTarget.closest<HTMLElement>('[data-campanha]')
    if (!grade || !card || e.button !== 0 || encerrar.current) return
    e.preventDefault()
    const ponteiro = e.pointerId
    const atual: Arrasto & { x: number; y: number } = {
      id,
      altura: card.offsetHeight,
      vaga: null,
      x: e.clientX,
      y: e.clientY,
    }
    const area = areaQueRola(grade)

    const reavaliar = () => {
      const vaga = vagaSob(grade, atual.x, atual.y, id)
      if (vaga === undefined || vaga === atual.vaga) return
      atual.vaga = vaga
      guardarPosicoes()
      // Na hora: a próxima avaliação já mede o layout com o esqueleto no lugar novo.
      flushSync(() => setArrasto({ id, altura: atual.altura, vaga }))
    }

    const aoMover = (ev: PointerEvent) => {
      if (ev.pointerId !== ponteiro) return
      atual.x = ev.clientX
      atual.y = ev.clientY
      reavaliar()
    }

    const aoSoltar = (ev: PointerEvent) => {
      if (ev.pointerId !== ponteiro) return
      fim()
      if (atual.vaga === null) {
        setArrasto(null)
        return
      }
      const ids = Array.from(grade.querySelectorAll<HTMLElement>('[data-campanha]'), chave)
      const origem = ids.indexOf(id)
      aplicar(mover(ids, id, atual.vaga > origem ? atual.vaga - 1 : atual.vaga))
    }

    const aoCancelar = (ev: PointerEvent) => {
      if (ev.pointerId !== ponteiro) return
      fim()
      guardarPosicoes()
      setArrasto(null)
    }

    /** Perto do topo ou do pé da área visível, rola sozinho (mais rápido quanto mais perto). */
    const rolar = () => {
      const caixa = area?.getBoundingClientRect()
      const topo = Math.max(caixa?.top ?? 0, 0)
      const pe = Math.min(caixa?.bottom ?? window.innerHeight, window.innerHeight)
      const velocidade = (distancia: number) =>
        Math.ceil(PASSO_MAXIMO * Math.min(1, 1 - Math.max(0, distancia) / BORDA))
      const passo =
        atual.y < topo + BORDA
          ? -velocidade(atual.y - topo)
          : atual.y > pe - BORDA
            ? velocidade(pe - atual.y)
            : 0
      if (passo) {
        const antes = area ? area.scrollTop : window.scrollY
        if (area) area.scrollBy(0, passo)
        else window.scrollBy(0, passo)
        if ((area ? area.scrollTop : window.scrollY) !== antes) reavaliar()
      }
      quadro = requestAnimationFrame(rolar)
    }
    let quadro = requestAnimationFrame(rolar)

    const fim = () => {
      cancelAnimationFrame(quadro)
      window.removeEventListener('pointermove', aoMover)
      window.removeEventListener('pointerup', aoSoltar)
      window.removeEventListener('pointercancel', aoCancelar)
      document.documentElement.classList.remove('camp-arrastando')
      encerrar.current = null
    }

    window.addEventListener('pointermove', aoMover)
    window.addEventListener('pointerup', aoSoltar)
    window.addEventListener('pointercancel', aoCancelar)
    document.documentElement.classList.add('camp-arrastando')
    encerrar.current = fim
    setArrasto({ id, altura: atual.altura, vaga: null })
  }

  const alca = (id: string) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => comecar(e, id),
    onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => {
      if (!cards) return
      const passo = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
      if (!passo) return
      e.preventDefault()
      const ids = cards.map((c) => c.id)
      aplicar(mover(ids, id, ids.indexOf(id) + passo))
    },
  })

  return { itens, refDaGrade, alca }
}
